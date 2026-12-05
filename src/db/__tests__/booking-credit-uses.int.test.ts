import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  bookingCreditUses,
  bookings,
  classSessions,
  credits,
} from "../schema";
import {
  clearTables,
  createStudents,
  createTestClass,
} from "../../test/fixtures";
import { startPostgres, type PostgresTestInstance } from "../../test/postgres";
import { nextOccurrence, todayInStudio } from "../../modules/classes/domain/occurrences";

const BACKFILL_START = "-- AVR_BACKFILL_START";
const BACKFILL_END = "-- AVR_BACKFILL_END";

function migrationBackfill(): string {
  const migration = readdirSync("drizzle")
    .filter((file) => file.endsWith(".sql"))
    .map((file) => join("drizzle", file))
    .find((file) => readFileSync(file, "utf8").includes(BACKFILL_START));
  expect(migration).toBeTruthy();

  const source = readFileSync(migration!, "utf8");
  const start = source.indexOf(BACKFILL_START) + BACKFILL_START.length;
  const end = source.indexOf(BACKFILL_END);
  expect(end).toBeGreaterThan(start);
  return source.slice(start, end).trim();
}

describe("booking credit uses", () => {
  let pg: PostgresTestInstance;

  beforeAll(async () => {
    pg = await startPostgres();
  }, 180_000);

  beforeEach(async () => {
    await clearTables(pg.db);
  });

  afterAll(async () => {
    await pg.pool.end();
    await pg.container.stop();
  });

  async function setupBooking() {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const [studentId] = await createStudents(pg.db, 1);
    const [session] = await pg.db
      .insert(classSessions)
      .values({
        classSlotId: slotId,
        sessionDate: nextOccurrence({ weekday: 3 }, todayInStudio(new Date())),
      })
      .returning();
    const [booking] = await pg.db
      .insert(bookings)
      .values({
        studentId,
        classSessionId: session.id,
        bookingType: "MAKEUP",
      })
      .returning();
    const [credit] = await pg.db
      .insert(credits)
      .values({
        studentId,
        source: "CONCESSAO_MANUAL",
        expiresAt: new Date("2027-01-31T02:59:59.999Z"),
      })
      .returning();
    return { booking, credit, studentId, sessionId: session.id };
  }

  it("applies the experimental source and immutable credit use schema", async () => {
    const sourceValues = await pg.db.execute<{ enumlabel: string }>(
      sql`select enumlabel from pg_enum
          join pg_type on pg_type.oid = pg_enum.enumtypid
          where pg_type.typname = 'origem_credito'
          order by enumsortorder`,
    );
    expect(sourceValues.rows.map((row) => row.enumlabel)).toContain(
      "CANCELAMENTO_AULA_EXPERIMENTAL",
    );

    const { booking, credit, studentId, sessionId } = await setupBooking();
    const [experimentalCredit] = await pg.db
      .insert(credits)
      .values({
        studentId,
        source: "CANCELAMENTO_AULA_EXPERIMENTAL",
        sourceBookingId: booking.id,
        sourceSessionId: sessionId,
        expiresAt: credit.expiresAt,
      })
      .returning();
    await pg.db.insert(bookingCreditUses).values({
      bookingId: booking.id,
      creditId: experimentalCredit.id,
      createdAt: booking.createdAt,
    });

    const stored = await pg.db
      .select()
      .from(bookingCreditUses)
      .where(eq(bookingCreditUses.bookingId, booking.id));
    expect(stored).toHaveLength(1);
    expect(stored[0].creditId).toBe(experimentalCredit.id);
    expect(stored[0].createdAt.toISOString()).toBe(booking.createdAt.toISOString());
  });

  it("keeps one original credit per booking and allows credit history across bookings", async () => {
    const first = await setupBooking();
    const [secondBooking] = await pg.db
      .insert(bookings)
      .values({
        studentId: first.studentId,
        classSessionId: first.sessionId,
        bookingType: "MAKEUP",
      })
      .returning();

    await pg.db.insert(bookingCreditUses).values([
      { bookingId: first.booking.id, creditId: first.credit.id },
      { bookingId: secondBooking.id, creditId: first.credit.id },
    ]);

    const duplicate = pg.db.insert(bookingCreditUses).values({
      bookingId: first.booking.id,
      creditId: first.credit.id,
    });
    await expect(duplicate).rejects.toThrow();

    const stored = await pg.db.select().from(bookingCreditUses);
    expect(stored).toHaveLength(2);
    expect(stored.map((row) => row.creditId).sort()).toEqual(
      [first.credit.id, first.credit.id].sort(),
    );
  });

  it("backfills the original credit of an existing makeup from the migration SQL", async () => {
    const { booking, credit } = await setupBooking();
    await pg.db
      .update(credits)
      .set({ usedBookingId: booking.id })
      .where(eq(credits.id, credit.id));

    const backfill = migrationBackfill();
    await pg.db.execute(sql.raw(backfill));
    await pg.db.execute(sql.raw(backfill));

    const stored = await pg.db
      .select()
      .from(bookingCreditUses)
      .where(eq(bookingCreditUses.bookingId, booking.id));
    expect(stored).toHaveLength(1);
    expect(stored[0].creditId).toBe(credit.id);
    expect(stored[0].createdAt.toISOString()).toBe(booking.createdAt.toISOString());
  });

  it("cascades usage links when a credit is deliberately deleted", async () => {
    const { booking, credit } = await setupBooking();
    await pg.db.insert(bookingCreditUses).values({
      bookingId: booking.id,
      creditId: credit.id,
    });

    await pg.db.delete(credits).where(eq(credits.id, credit.id));

    expect(await pg.db.select().from(bookingCreditUses)).toHaveLength(0);
    const [remainingBooking] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, booking.id));
    expect(remainingBooking.status).toBe("ATIVA");
  });
});
