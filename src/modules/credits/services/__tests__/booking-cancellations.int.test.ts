import { and, asc, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  bookingCreditUses,
  bookings,
  classSessions,
  creditTransactions,
  credits,
  students,
} from "../../../../db/schema";
import {
  clearTables,
  createStudents,
  createTestClass,
  grantTestCredit,
} from "../../../../test/fixtures";
import { startPostgres, type PostgresTestInstance } from "../../../../test/postgres";
import { createBooking } from "../../../bookings/services/bookings";
import { getOccurrenceComposition } from "../../../bookings/services/composition";
import { materializeSession } from "../../../bookings/services/sessions";
import {
  nextOccurrence,
  todayInStudio,
} from "../../../classes/domain/occurrences";
import {
  absenceCreditExpiresAt,
  hoursUntilOccurrence,
} from "../../domain/credit-rules";
import { registerBookingNonAttendance } from "../booking-cancellations";
import { bookMakeupByAdmin } from "../makeups";

const HOUR_MS = 60 * 60 * 1000;
const START_TIME = "19:00:00";
const EMPTY_UUID = "00000000-0000-0000-0000-000000000000";

describe("booking cancellations", () => {
  let pg: PostgresTestInstance;
  let today: string;
  let date: string;

  beforeAll(async () => {
    pg = await startPostgres();
  }, 180_000);

  beforeEach(async () => {
    await clearTables(pg.db);
    today = todayInStudio(new Date());
    date = nextOccurrence({ weekday: 3 }, today);
  });

  afterAll(async () => {
    await pg.pool.end();
    await pg.container.stop();
  });

  function noticeInstant(hoursBefore: number): Date {
    const reference = new Date("2026-11-01T12:00:00Z");
    const toStart = hoursUntilOccurrence(date, START_TIME, reference);
    const start = new Date(reference.getTime() + Math.round(toStart * HOUR_MS));
    return new Date(start.getTime() - hoursBefore * HOUR_MS);
  }

  async function setupMakeup() {
    const { slotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
      startTime: START_TIME,
      endTime: "20:00:00",
    });
    const [studentId] = await createStudents(pg.db, 1);
    const materialized = await materializeSession(pg.db, { classSlotId: slotId, date });
    expect(materialized.ok).toBe(true);
    if (!materialized.ok) throw new Error(materialized.error);
    const creditId = await grantTestCredit(pg.db, studentId);
    const booked = await bookMakeupByAdmin(pg.db, {
      studentId,
      classSlotId: slotId,
      date,
      creditId,
    });
    expect(booked.ok).toBe(true);
    if (!booked.ok) throw new Error(booked.error);
    const [credit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, creditId));
    return {
      booking: booked.value,
      credit,
      slotId,
      sessionId: materialized.value.id,
      studentId,
    };
  }

  async function setupExperimental() {
    const { slotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
      startTime: START_TIME,
      endTime: "20:00:00",
    });
    const [studentId] = await createStudents(pg.db, 1);
    await pg.db
      .update(students)
      .set({ status: "EXPERIMENTAL" })
      .where(eq(students.id, studentId));
    const materialized = await materializeSession(pg.db, { classSlotId: slotId, date });
    expect(materialized.ok).toBe(true);
    if (!materialized.ok) throw new Error(materialized.error);
    const booked = await createBooking(pg.db, {
      studentId,
      classSlotId: slotId,
      date,
      type: "EXPERIMENTAL",
    });
    expect(booked.ok).toBe(true);
    if (!booked.ok) throw new Error(booked.error);
    return { booking: booked.value, slotId, sessionId: materialized.value.id, studentId };
  }

  async function composition(slotId: string, sessionId: string) {
    return getOccurrenceComposition(pg.db, {
      classSlotId: slotId,
      sessionId,
      date,
      capacity: 8,
    });
  }

  it("cancels a makeup at 24 hours and releases the spot", async () => {
    const setup = await setupMakeup();
    const result = await registerBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      noticeInstant(24),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.status).toBe("CANCELADA");
    expect(result.value.booking.status).toBe("CANCELADA");
    expect(result.value.booking.cancelledBy).toBe("ALUNO");
    expect(result.value.creditEffect).toBe("RETURNED");
    expect(result.value.noticeHours).toBe(24);

    const after = await composition(setup.slotId, setup.sessionId);
    expect(after.makeupCount).toBe(0);
    expect(after.availableSpots).toBe(8);
  });

  it("returns the same makeup credit with its original expiry at 24 hours", async () => {
    const setup = await setupMakeup();
    const result = await registerBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      noticeInstant(24),
    );
    expect(result.ok).toBe(true);

    const storedCredits = await pg.db.select().from(credits);
    expect(storedCredits).toHaveLength(1);
    expect(storedCredits[0].id).toBe(setup.credit.id);
    expect(storedCredits[0].status).toBe("DISPONIVEL");
    expect(storedCredits[0].usedBookingId).toBeNull();
    expect(storedCredits[0].expiresAt.toISOString()).toBe(
      setup.credit.expiresAt.toISOString(),
    );
  });

  it("records a makeup absence at 23 hours 59 minutes and releases the spot", async () => {
    const setup = await setupMakeup();
    const at2359 = new Date(noticeInstant(24).getTime() + 60_000);
    const result = await registerBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      at2359,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.status).toBe("FALTA");
    expect(result.value.booking.status).toBe("FALTA");
    expect(result.value.creditEffect).toBe("CANCELLED");

    const after = await composition(setup.slotId, setup.sessionId);
    expect(after.makeupCount).toBe(0);
    expect(after.availableSpots).toBe(8);
  });

  it("cancels only the original makeup credit under 24 hours", async () => {
    const setup = await setupMakeup();
    const result = await registerBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      noticeInstant(2),
    );
    expect(result.ok).toBe(true);

    const storedCredits = await pg.db.select().from(credits);
    expect(storedCredits).toHaveLength(1);
    expect(storedCredits[0].id).toBe(setup.credit.id);
    expect(storedCredits[0].source).toBe("CONCESSAO_MANUAL");
    expect(storedCredits[0].status).toBe("CANCELADO");
    expect(storedCredits[0].expiresAt.toISOString()).toBe(
      setup.credit.expiresAt.toISOString(),
    );
  });

  it("refuses invalid makeups and missing original credit without changes", async () => {
    const missing = await registerBookingNonAttendance(pg.db, {
      bookingId: EMPTY_UUID,
      adminLabel: "Admin",
    });
    expect(missing.ok).toBe(false);

    const experimental = await setupMakeup();
    await pg.db
      .update(bookings)
      .set({ bookingType: "FIXED" })
      .where(eq(bookings.id, experimental.booking.id));
    const wrongType = await registerBookingNonAttendance(
      pg.db,
      { bookingId: experimental.booking.id, adminLabel: "Admin" },
      noticeInstant(24),
    );
    expect(wrongType.ok).toBe(false);
    const [wrongTypeStored] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, experimental.booking.id));
    expect(wrongTypeStored.status).toBe("ATIVA");

    const withoutLink = await setupMakeup();
    // Simula uma reserva antiga cujo vinculo nao pode ser recuperado.
    await pg.db
      .delete(bookingCreditUses)
      .where(eq(bookingCreditUses.bookingId, withoutLink.booking.id));
    const noCredit = await registerBookingNonAttendance(
      pg.db,
      { bookingId: withoutLink.booking.id, adminLabel: "Admin" },
      noticeInstant(24),
    );
    expect(noCredit.ok).toBe(false);
    if (!noCredit.ok) expect(noCredit.error).toContain("credito original");

    const [active] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, withoutLink.booking.id));
    expect(active.status).toBe("ATIVA");
    const [reserved] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, withoutLink.credit.id));
    expect(reserved.status).toBe("RESERVADO");
  });

  it("refuses unavailable or started makeup occurrences without changes", async () => {
    for (const sessionStatus of ["CANCELADA", "BLOQUEADA"] as const) {
      const setup = await setupMakeup();
      await pg.db
        .update(classSessions)
        .set({ status: sessionStatus })
        .where(eq(classSessions.id, setup.sessionId));
      const result = await registerBookingNonAttendance(
        pg.db,
        { bookingId: setup.booking.id, adminLabel: "Admin" },
        noticeInstant(24),
      );
      expect(result.ok).toBe(false);
      const [booking] = await pg.db
        .select()
        .from(bookings)
        .where(eq(bookings.id, setup.booking.id));
      expect(booking.status).toBe("ATIVA");
    }

    const started = await setupMakeup();
    const result = await registerBookingNonAttendance(
      pg.db,
      { bookingId: started.booking.id, adminLabel: "Admin" },
      noticeInstant(0),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("comecou");
    const [active] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, started.booking.id));
    expect(active.status).toBe("ATIVA");
    const [reserved] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, started.credit.id));
    expect(reserved.status).toBe("RESERVADO");
  });

  it("audits makeup credit movements with the admin label", async () => {
    const early = await setupMakeup();
    const earlyNow = noticeInstant(48);
    const earlyResult = await registerBookingNonAttendance(
      pg.db,
      { bookingId: early.booking.id, adminLabel: "Admin Yogue-se" },
      earlyNow,
    );
    expect(earlyResult.ok).toBe(true);

    const earlyRows = await pg.db
      .select()
      .from(creditTransactions)
      .where(eq(creditTransactions.creditId, early.credit.id))
      .orderBy(asc(creditTransactions.createdAt));
    const returned = earlyRows.find((row) => row.action === "DEVOLUCAO");
    expect(returned).toMatchObject({
      previousStatus: "RESERVADO",
      newStatus: "DISPONIVEL",
      adminLabel: "Admin Yogue-se",
    });
    expect(returned?.reason.trim()).not.toBe("");
    expect(returned?.createdAt.toISOString()).toBe(earlyNow.toISOString());

    const late = await setupMakeup();
    const lateNow = noticeInstant(2);
    const lateResult = await registerBookingNonAttendance(
      pg.db,
      { bookingId: late.booking.id, adminLabel: "Admin Yogue-se" },
      lateNow,
    );
    expect(lateResult.ok).toBe(true);
    const lateRows = await pg.db
      .select()
      .from(creditTransactions)
      .where(eq(creditTransactions.creditId, late.credit.id));
    const cancelled = lateRows.find((row) => row.action === "CANCELAMENTO");
    expect(cancelled).toMatchObject({
      previousStatus: "RESERVADO",
      newStatus: "CANCELADO",
      adminLabel: "Admin Yogue-se",
    });
    expect(cancelled?.createdAt.toISOString()).toBe(lateNow.toISOString());
  });

  it("accepts only one concurrent makeup notice", async () => {
    const setup = await setupMakeup();
    const now = noticeInstant(24);
    const attempts = await Promise.all([
      registerBookingNonAttendance(
        pg.db,
        { bookingId: setup.booking.id, adminLabel: "Admin" },
        now,
      ),
      registerBookingNonAttendance(
        pg.db,
        { bookingId: setup.booking.id, adminLabel: "Admin" },
        now,
      ),
    ]);

    expect(attempts.filter((attempt) => attempt.ok)).toHaveLength(1);
    expect(attempts.filter((attempt) => !attempt.ok)).toHaveLength(1);
    const [stored] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, setup.booking.id));
    expect(stored.status).toBe("CANCELADA");
    const movements = await pg.db
      .select()
      .from(creditTransactions)
      .where(
        and(
          eq(creditTransactions.creditId, setup.credit.id),
          eq(creditTransactions.action, "DEVOLUCAO"),
        ),
      );
    expect(movements).toHaveLength(1);
    const [credit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, setup.credit.id));
    expect(credit.status).toBe("DISPONIVEL");
  });

  it("cancels experimentals at 24 hours and 23 hours 59 minutes", async () => {
    const at2359 = new Date(noticeInstant(24).getTime() + 60_000);
    for (const now of [noticeInstant(24), at2359]) {
      const setup = await setupExperimental();
      const result = await registerBookingNonAttendance(
        pg.db,
        { bookingId: setup.booking.id, adminLabel: "Admin" },
        now,
      );
      expect(result.ok).toBe(true);
      if (!result.ok) continue;
      expect(result.value.status).toBe("CANCELADA");
      expect(result.value.booking.status).toBe("CANCELADA");
      expect(result.value.creditEffect).toBe("GRANTED");

      const after = await composition(setup.slotId, setup.sessionId);
      expect(after.experimentalCount).toBe(0);
      expect(after.availableSpots).toBe(8);
    }
  });

  it("grants one experimental credit with its own source", async () => {
    const setup = await setupExperimental();
    const result = await registerBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      noticeInstant(2),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.credit.studentId).toBe(setup.studentId);
    expect(result.value.credit.source).toBe("CANCELAMENTO_AULA_EXPERIMENTAL");
    expect(result.value.credit.status).toBe("DISPONIVEL");
    expect(result.value.credit.sourceBookingId).toBe(setup.booking.id);
    expect(result.value.credit.sourceSessionId).toBe(setup.sessionId);
    expect(await pg.db.select().from(credits)).toHaveLength(1);
  });

  it("expires the experimental credit 30 days after the missed class", async () => {
    const setup = await setupExperimental();
    const now = noticeInstant(48);
    const result = await registerBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      now,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.credit.generatedAt.toISOString()).toBe(now.toISOString());
    expect(result.value.credit.expiresAt.toISOString()).toBe(
      absenceCreditExpiresAt(date).toISOString(),
    );
  });

  it("books another modality with the experimental credit", async () => {
    const setup = await setupExperimental();
    const now = noticeInstant(48);
    const notice = await registerBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      now,
    );
    expect(notice.ok).toBe(true);
    if (!notice.ok) return;

    const otherModality = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
      startTime: START_TIME,
      endTime: "20:00:00",
    });
    const booked = await bookMakeupByAdmin(
      pg.db,
      {
        studentId: setup.studentId,
        classSlotId: otherModality.slotId,
        date,
        creditId: notice.value.credit.id,
      },
      now,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    expect(booked.value.bookingType).toBe("MAKEUP");

    const [credit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, notice.value.credit.id));
    expect(credit.status).toBe("RESERVADO");
    expect(credit.usedBookingId).toBe(booked.value.id);
    const [use] = await pg.db
      .select()
      .from(bookingCreditUses)
      .where(eq(bookingCreditUses.bookingId, booked.value.id));
    expect(use.creditId).toBe(credit.id);
  });

  it("accepts only one concurrent experimental notice", async () => {
    const setup = await setupExperimental();
    const now = noticeInstant(24);
    const attempts = await Promise.all([
      registerBookingNonAttendance(
        pg.db,
        { bookingId: setup.booking.id, adminLabel: "Admin" },
        now,
      ),
      registerBookingNonAttendance(
        pg.db,
        { bookingId: setup.booking.id, adminLabel: "Admin" },
        now,
      ),
    ]);

    expect(attempts.filter((attempt) => attempt.ok)).toHaveLength(1);
    expect(attempts.filter((attempt) => !attempt.ok)).toHaveLength(1);
    const [booking] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, setup.booking.id));
    expect(booking.status).toBe("CANCELADA");
    expect(await pg.db.select().from(credits)).toHaveLength(1);
    const grants = await pg.db
      .select()
      .from(creditTransactions)
      .where(eq(creditTransactions.action, "CONCESSAO"));
    expect(grants).toHaveLength(1);
  });

  it("refuses invalid or started experimental notices without changes", async () => {
    for (const sessionStatus of ["CANCELADA", "BLOQUEADA"] as const) {
      const setup = await setupExperimental();
      await pg.db
        .update(classSessions)
        .set({ status: sessionStatus })
        .where(eq(classSessions.id, setup.sessionId));
      const result = await registerBookingNonAttendance(
        pg.db,
        { bookingId: setup.booking.id, adminLabel: "Admin" },
        noticeInstant(24),
      );
      expect(result.ok).toBe(false);
      const [active] = await pg.db
        .select()
        .from(bookings)
        .where(eq(bookings.id, setup.booking.id));
      expect(active.status).toBe("ATIVA");
    }

    const started = await setupExperimental();
    const result = await registerBookingNonAttendance(
      pg.db,
      { bookingId: started.booking.id, adminLabel: "Admin" },
      noticeInstant(0),
    );
    expect(result.ok).toBe(false);
    const [active] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, started.booking.id));
    expect(active.status).toBe("ATIVA");
    expect(await pg.db.select().from(credits)).toHaveLength(0);
  });

  it("links the experimental grant to its booking and audit transaction", async () => {
    const setup = await setupExperimental();
    const now = noticeInstant(24);
    const result = await registerBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin Yogue-se" },
      now,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const [transaction] = await pg.db
      .select()
      .from(creditTransactions)
      .where(eq(creditTransactions.creditId, result.value.credit.id));
    expect(transaction.action).toBe("CONCESSAO");
    expect(transaction.previousStatus).toBeNull();
    expect(transaction.newStatus).toBe("DISPONIVEL");
    expect(transaction.adminLabel).toBe("Admin Yogue-se");
    expect(transaction.reason.trim()).not.toBe("");
    expect(transaction.createdAt.toISOString()).toBe(now.toISOString());
  });
});
