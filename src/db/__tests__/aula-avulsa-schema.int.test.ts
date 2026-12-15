import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { bookings, classSessions } from "../schema";
import {
  clearTables,
  createStudents,
  createTestClass,
} from "../../test/fixtures";
import { startPostgres, type PostgresTestInstance } from "../../test/postgres";

function errorChain(error: unknown): string {
  const messages: string[] = [];
  let current: unknown = error;
  while (current instanceof Error) {
    messages.push(current.message);
    current = (current as { cause?: unknown }).cause;
  }
  return messages.join(" | ");
}

describe("aula avulsa schema", () => {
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

  async function bookingReferences() {
    const { slotId } = await createTestClass(pg.db, {
      weekday: 1,
      capacity: 8,
    });
    const [session] = await pg.db
      .insert(classSessions)
      .values({ classSlotId: slotId, sessionDate: "2030-01-07" })
      .returning();
    const [studentId] = await createStudents(pg.db, 1);
    return { classSessionId: session.id, studentId };
  }

  it("adds SINGLE to booking types and the three access channels", async () => {
    const bookingTypes = await pg.db.execute<{ enumlabel: string }>(
      sql`select enumlabel from pg_enum
          join pg_type on pg_type.oid = pg_enum.enumtypid
          where pg_type.typname = 'tipo_reserva'
          order by enumsortorder`,
    );
    expect(bookingTypes.rows.map((row) => row.enumlabel)).toEqual([
      "FIXED",
      "MAKEUP",
      "EXPERIMENTAL",
      "SINGLE",
    ]);

    const accessChannels = await pg.db.execute<{ enumlabel: string }>(
      sql`select enumlabel from pg_enum
          join pg_type on pg_type.oid = pg_enum.enumtypid
          where pg_type.typname = 'canal_acesso'
          order by enumsortorder`,
    );
    expect(accessChannels.rows.map((row) => row.enumlabel)).toEqual([
      "STUDIO",
      "WELLHUB",
      "TOTALPASS",
    ]);

    const channelColumn = await pg.db.execute<{
      is_nullable: string;
      udt_name: string;
    }>(
      sql`select is_nullable, udt_name from information_schema.columns
          where table_schema = 'public'
            and table_name = 'bookings'
            and column_name = 'access_channel'`,
    );
    expect(channelColumn.rows).toEqual([
      { is_nullable: "YES", udt_name: "canal_acesso" },
    ]);
  });

  it("requires a channel for SINGLE and forbids it for other types", async () => {
    const references = await bookingReferences();

    const singleWithoutChannel = await pg.db
      .insert(bookings)
      .values({ ...references, bookingType: "SINGLE" })
      .then(
        () => null,
        (reason: unknown) => reason,
      );
    expect(errorChain(singleWithoutChannel)).toContain(
      "bookings_access_channel_by_type",
    );

    const fixedWithChannel = await pg.db
      .insert(bookings)
      .values({
        ...references,
        bookingType: "FIXED",
        accessChannel: "STUDIO",
      })
      .then(
        () => null,
        (reason: unknown) => reason,
      );
    expect(errorChain(fixedWithChannel)).toContain(
      "bookings_access_channel_by_type",
    );

    const [single] = await pg.db
      .insert(bookings)
      .values({
        ...references,
        bookingType: "SINGLE",
        accessChannel: "WELLHUB",
      })
      .returning();
    expect(single.bookingType).toBe("SINGLE");
    expect(single.accessChannel).toBe("WELLHUB");
  });

  it("keeps existing bookings with a null channel", async () => {
    const references = await bookingReferences();

    const [legacy] = await pg.db
      .insert(bookings)
      .values({ ...references, bookingType: "MAKEUP" })
      .returning();

    expect(legacy.bookingType).toBe("MAKEUP");
    expect(legacy.accessChannel).toBeNull();
  });
});
