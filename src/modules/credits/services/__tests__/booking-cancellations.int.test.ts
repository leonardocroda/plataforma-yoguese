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
import {
  registerBookingNonAttendance,
  withdrawBookingNonAttendance,
} from "../booking-cancellations";
import { returnCredit } from "../credits";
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

  async function setupMakeup(capacity = 8) {
    const { slotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity,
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

  async function setupExperimental(capacity = 8) {
    const { slotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity,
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

  async function setupSingle(capacity = 8) {
    const { slotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity,
      startTime: START_TIME,
      endTime: "20:00:00",
    });
    const [studentId] = await createStudents(pg.db, 1);
    await pg.db
      .update(students)
      .set({ status: "AVULSO", birthDate: null, planId: null })
      .where(eq(students.id, studentId));
    const materialized = await materializeSession(pg.db, { classSlotId: slotId, date });
    expect(materialized.ok).toBe(true);
    if (!materialized.ok) throw new Error(materialized.error);
    const booked = await createBooking(pg.db, {
      studentId,
      classSlotId: slotId,
      date,
      type: "SINGLE",
      accessChannel: "WELLHUB",
    });
    expect(booked.ok).toBe(true);
    if (!booked.ok) throw new Error(booked.error);
    return { booking: booked.value, slotId, sessionId: materialized.value.id, studentId };
  }

  async function composition(slotId: string, sessionId: string, capacity = 8) {
    return getOccurrenceComposition(pg.db, {
      classSlotId: slotId,
      sessionId,
      date,
      capacity,
    });
  }

  async function occurrenceSnapshot(
    setup: { slotId: string; sessionId: string },
    capacity = 8,
  ) {
    const [session] = await pg.db
      .select()
      .from(classSessions)
      .where(eq(classSessions.id, setup.sessionId));
    return {
      session,
      bookings: await pg.db
        .select()
        .from(bookings)
        .where(eq(bookings.classSessionId, setup.sessionId))
        .orderBy(asc(bookings.id)),
      composition: await composition(setup.slotId, setup.sessionId, capacity),
      credits: await pg.db.select().from(credits),
      creditTransactions: await pg.db.select().from(creditTransactions),
      bookingCreditUses: await pg.db
        .select()
        .from(bookingCreditUses)
        .orderBy(asc(bookingCreditUses.bookingId)),
    };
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

  it("refuses cancellation when the booking belongs to another student", async () => {
    const setup = await setupMakeup();
    const [otherStudent] = await createStudents(pg.db, 1);
    const before = await occurrenceSnapshot(setup);

    const result = await registerBookingNonAttendance(
      pg.db,
      {
        bookingId: setup.booking.id,
        expectedStudentId: otherStudent,
        expectedBookingType: "MAKEUP",
      },
      noticeInstant(24),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.field).toBe("bookingId");
      expect(result.error).toContain("aluno");
    }
    expect(await occurrenceSnapshot(setup)).toEqual(before);
  });

  it("refuses cancellation when the booking is not a makeup", async () => {
    const setup = await setupExperimental();
    const before = await occurrenceSnapshot(setup);

    const result = await registerBookingNonAttendance(
      pg.db,
      {
        bookingId: setup.booking.id,
        expectedStudentId: setup.studentId,
        expectedBookingType: "MAKEUP",
      },
      noticeInstant(24),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.field).toBe("bookingId");
      expect(result.error).toContain("nao e reposicao");
    }
    expect(await occurrenceSnapshot(setup)).toEqual(before);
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

  it("restores early and late makeup notices with the original credit reservation", async () => {
    const early = await setupMakeup();
    const earlyNotice = await registerBookingNonAttendance(
      pg.db,
      { bookingId: early.booking.id, adminLabel: "Admin" },
      noticeInstant(48),
    );
    expect(earlyNotice.ok).toBe(true);

    const earlyWithdrawal = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: early.booking.id, adminLabel: "Admin Yogue-se" },
      noticeInstant(47),
    );
    expect(earlyWithdrawal.ok).toBe(true);
    if (!earlyWithdrawal.ok) return;
    expect(earlyWithdrawal.value.booking.status).toBe("ATIVA");
    expect(earlyWithdrawal.value.booking.cancelledAt).toBeNull();
    expect(earlyWithdrawal.value.booking.cancelledBy).toBeNull();
    expect(earlyWithdrawal.value.credit?.status).toBe("RESERVADO");
    expect(earlyWithdrawal.value.credit?.usedBookingId).toBe(early.booking.id);
    expect(earlyWithdrawal.value.credit?.expiresAt.toISOString()).toBe(
      early.credit.expiresAt.toISOString(),
    );

    const earlyTransactions = await pg.db
      .select()
      .from(creditTransactions)
      .where(eq(creditTransactions.creditId, early.credit.id));
    const restored = earlyTransactions.find((row) => row.action === "RETIRADA_AVISO");
    expect(restored).toMatchObject({
      previousStatus: "DISPONIVEL",
      newStatus: "RESERVADO",
      adminLabel: "Admin Yogue-se",
    });
    expect((await composition(early.slotId, early.sessionId)).makeupCount).toBe(1);

    const late = await setupMakeup();
    const lateNotice = await registerBookingNonAttendance(
      pg.db,
      { bookingId: late.booking.id, adminLabel: "Admin" },
      noticeInstant(2),
    );
    expect(lateNotice.ok).toBe(true);
    const lateWithdrawal = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: late.booking.id, adminLabel: "Admin Yogue-se" },
      noticeInstant(1),
    );
    expect(lateWithdrawal.ok).toBe(true);
    if (!lateWithdrawal.ok) return;
    expect(lateWithdrawal.value.booking.status).toBe("ATIVA");
    expect(lateWithdrawal.value.credit?.status).toBe("RESERVADO");
    expect(lateWithdrawal.value.credit?.expiresAt.toISOString()).toBe(
      late.credit.expiresAt.toISOString(),
    );
    const lateTransactions = await pg.db
      .select()
      .from(creditTransactions)
      .where(eq(creditTransactions.creditId, late.credit.id));
    const lateRestore = lateTransactions.find((row) => row.action === "RETIRADA_AVISO");
    expect(lateRestore?.previousStatus).toBe("CANCELADO");
    expect(lateRestore?.newStatus).toBe("RESERVADO");
  });

  it("allows a makeup withdrawal after an earlier credit cycle", async () => {
    const earlier = await setupMakeup();
    const returned = await returnCredit(pg.db, {
      creditId: earlier.credit.id,
      reason: "Encerrar ciclo anterior",
      adminLabel: "Admin",
    });
    expect(returned.ok).toBe(true);

    const otherClass = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
      startTime: START_TIME,
      endTime: "20:00:00",
    });
    const current = await bookMakeupByAdmin(pg.db, {
      studentId: earlier.studentId,
      classSlotId: otherClass.slotId,
      date,
      creditId: earlier.credit.id,
    });
    expect(current.ok).toBe(true);
    if (!current.ok) return;
    const noticed = await registerBookingNonAttendance(
      pg.db,
      { bookingId: current.value.id, adminLabel: "Admin" },
      noticeInstant(48),
    );
    expect(noticed.ok).toBe(true);

    const withdrawn = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: current.value.id, adminLabel: "Admin" },
      noticeInstant(47),
    );
    expect(withdrawn.ok).toBe(true);
    if (!withdrawn.ok) return;
    expect(withdrawn.value.booking.status).toBe("ATIVA");
    expect(withdrawn.value.credit?.id).toBe(earlier.credit.id);
    expect(withdrawn.value.credit?.status).toBe("RESERVADO");
  });

  it("refuses a makeup withdrawal after the credit is reused", async () => {
    const setup = await setupMakeup();
    const noticed = await registerBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      noticeInstant(48),
    );
    expect(noticed.ok).toBe(true);

    const otherClass = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
      startTime: START_TIME,
      endTime: "20:00:00",
    });
    const reused = await bookMakeupByAdmin(pg.db, {
      studentId: setup.studentId,
      classSlotId: otherClass.slotId,
      date,
      creditId: setup.credit.id,
    });
    expect(reused.ok).toBe(true);
    if (!reused.ok) return;
    // Devolver de novo nao apaga o uso posterior do historico.
    const returnedAgain = await returnCredit(pg.db, {
      creditId: setup.credit.id,
      reason: "Devolver o segundo ciclo",
      adminLabel: "Admin",
    });
    expect(returnedAgain.ok).toBe(true);

    const withdrawn = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      noticeInstant(47),
    );
    expect(withdrawn.ok).toBe(false);
    if (!withdrawn.ok) expect(withdrawn.error).toContain("outra reposicao");

    const [original] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, setup.booking.id));
    expect(original.status).toBe("CANCELADA");
    const [credit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, setup.credit.id));
    expect(credit.status).toBe("DISPONIVEL");
    expect(credit.usedBookingId).toBeNull();
  });

  it("refuses makeup withdrawals after start and for studio or invalid notices", async () => {
    const started = await setupMakeup();
    await registerBookingNonAttendance(
      pg.db,
      { bookingId: started.booking.id, adminLabel: "Admin" },
      noticeInstant(2),
    );
    const afterStart = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: started.booking.id, adminLabel: "Admin" },
      noticeInstant(0),
    );
    expect(afterStart.ok).toBe(false);
    const [late] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, started.booking.id));
    expect(late.status).toBe("FALTA");

    const cancelledSession = await setupMakeup();
    await registerBookingNonAttendance(
      pg.db,
      { bookingId: cancelledSession.booking.id, adminLabel: "Admin" },
      noticeInstant(48),
    );
    await pg.db
      .update(classSessions)
      .set({ status: "CANCELADA" })
      .where(eq(classSessions.id, cancelledSession.sessionId));
    const cancelled = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: cancelledSession.booking.id, adminLabel: "Admin" },
      noticeInstant(47),
    );
    expect(cancelled.ok).toBe(false);

    const studio = await setupMakeup();
    await registerBookingNonAttendance(
      pg.db,
      { bookingId: studio.booking.id, adminLabel: "Admin" },
      noticeInstant(48),
    );
    await pg.db
      .update(bookings)
      .set({ cancelledBy: "ESTUDIO" })
      .where(eq(bookings.id, studio.booking.id));
    const studioResult = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: studio.booking.id, adminLabel: "Admin" },
      noticeInstant(47),
    );
    expect(studioResult.ok).toBe(false);

    const active = await setupMakeup();
    const notNotice = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: active.booking.id, adminLabel: "Admin" },
      noticeInstant(48),
    );
    expect(notNotice.ok).toBe(false);
    const [activeStored] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, active.booking.id));
    expect(activeStored.status).toBe("ATIVA");
  });

  it("serializes a makeup withdrawal with the last spot", async () => {
    const setup = await setupMakeup(1);
    const noticed = await registerBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      noticeInstant(48),
    );
    expect(noticed.ok).toBe(true);
    const [otherStudent] = await createStudents(pg.db, 1);
    const now = noticeInstant(47);

    const attempts = await Promise.all([
      withdrawBookingNonAttendance(
        pg.db,
        { bookingId: setup.booking.id, adminLabel: "Admin" },
        now,
      ),
      createBooking(
        pg.db,
        {
          studentId: otherStudent,
          classSlotId: setup.slotId,
          date,
          type: "EXPERIMENTAL",
        },
        now,
      ),
    ]);

    expect(attempts.filter((attempt) => attempt.ok)).toHaveLength(1);
    expect(attempts.filter((attempt) => !attempt.ok)).toHaveLength(1);
    const after = await composition(setup.slotId, setup.sessionId, 1);
    expect(after.total).toBe(1);
    expect(after.availableSpots).toBe(0);
    const active = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.status, "ATIVA"));
    expect(active).toHaveLength(1);
  });

  it("accepts only one concurrent makeup withdrawal", async () => {
    const setup = await setupMakeup();
    const noticed = await registerBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      noticeInstant(48),
    );
    expect(noticed.ok).toBe(true);
    const now = noticeInstant(47);

    const attempts = await Promise.all([
      withdrawBookingNonAttendance(
        pg.db,
        { bookingId: setup.booking.id, adminLabel: "Admin" },
        now,
      ),
      withdrawBookingNonAttendance(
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
    expect(booking.status).toBe("ATIVA");
    const restored = await pg.db
      .select()
      .from(creditTransactions)
      .where(eq(creditTransactions.action, "RETIRADA_AVISO"));
    expect(restored).toHaveLength(1);
  });

  it("restores an experimental and deletes only its generated credit", async () => {
    const setup = await setupExperimental();
    const manualCreditId = await grantTestCredit(pg.db, setup.studentId);
    const noticed = await registerBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      noticeInstant(48),
    );
    expect(noticed.ok).toBe(true);
    if (!noticed.ok) return;
    const generatedCreditId = noticed.value.credit.id;

    const withdrawn = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      noticeInstant(47),
    );
    expect(withdrawn.ok).toBe(true);
    if (!withdrawn.ok) return;
    expect(withdrawn.value.booking.status).toBe("ATIVA");
    expect(withdrawn.value.booking.cancelledAt).toBeNull();
    expect(withdrawn.value.booking.cancelledBy).toBeNull();
    expect(withdrawn.value.credit).toBeNull();

    const remainingCredits = await pg.db.select().from(credits);
    expect(remainingCredits).toHaveLength(1);
    expect(remainingCredits[0].id).toBe(manualCreditId);
    const generatedTransactions = await pg.db
      .select()
      .from(creditTransactions)
      .where(eq(creditTransactions.creditId, generatedCreditId));
    expect(generatedTransactions).toHaveLength(0);
    const manualTransactions = await pg.db
      .select()
      .from(creditTransactions)
      .where(eq(creditTransactions.creditId, manualCreditId));
    expect(manualTransactions).toHaveLength(1);
    expect((await composition(setup.slotId, setup.sessionId)).experimentalCount).toBe(1);
  });

  it("refuses an experimental withdrawal when its credit is reserved or used", async () => {
    for (const status of ["RESERVADO", "UTILIZADO"] as const) {
      const setup = await setupExperimental();
      const noticed = await registerBookingNonAttendance(
        pg.db,
        { bookingId: setup.booking.id, adminLabel: "Admin" },
        noticeInstant(48),
      );
      expect(noticed.ok).toBe(true);
      if (!noticed.ok) return;
      await pg.db
        .update(credits)
        .set({ status })
        .where(eq(credits.id, noticed.value.credit.id));

      const withdrawn = await withdrawBookingNonAttendance(
        pg.db,
        { bookingId: setup.booking.id, adminLabel: "Admin" },
        noticeInstant(47),
      );
      expect(withdrawn.ok).toBe(false);
      const [booking] = await pg.db
        .select()
        .from(bookings)
        .where(eq(bookings.id, setup.booking.id));
      expect(booking.status).toBe("CANCELADA");
      const [credit] = await pg.db
        .select()
        .from(credits)
        .where(eq(credits.id, noticed.value.credit.id));
      expect(credit.status).toBe(status);
      const transactions = await pg.db
        .select()
        .from(creditTransactions)
        .where(eq(creditTransactions.creditId, credit.id));
      expect(transactions).toHaveLength(1);
    }
  });

  it("refuses both withdrawals when the released spot was taken", async () => {
    for (const kind of ["MAKEUP", "EXPERIMENTAL"] as const) {
      const setup = kind === "MAKEUP"
        ? await setupMakeup(1)
        : await setupExperimental(1);
      const noticed = await registerBookingNonAttendance(
        pg.db,
        { bookingId: setup.booking.id, adminLabel: "Admin" },
        noticeInstant(48),
      );
      expect(noticed.ok).toBe(true);

      const [otherStudent] = await createStudents(pg.db, 1);
      const filled = await createBooking(pg.db, {
        studentId: otherStudent,
        classSlotId: setup.slotId,
        date,
        type: "EXPERIMENTAL",
      });
      expect(filled.ok).toBe(true);

      const withdrawn = await withdrawBookingNonAttendance(
        pg.db,
        { bookingId: setup.booking.id, adminLabel: "Admin" },
        noticeInstant(47),
      );
      expect(withdrawn.ok).toBe(false);
      if (!withdrawn.ok) expect(withdrawn.error).toContain("vaga");
      const [original] = await pg.db
        .select()
        .from(bookings)
        .where(eq(bookings.id, setup.booking.id));
      expect(original.status).toBe("CANCELADA");
      expect((await composition(setup.slotId, setup.sessionId, 1)).total).toBe(1);
    }
  });

  it("refuses experimental withdrawals after start and for studio or invalid notices", async () => {
    const started = await setupExperimental();
    await registerBookingNonAttendance(
      pg.db,
      { bookingId: started.booking.id, adminLabel: "Admin" },
      noticeInstant(2),
    );
    const afterStart = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: started.booking.id, adminLabel: "Admin" },
      noticeInstant(0),
    );
    expect(afterStart.ok).toBe(false);

    const cancelledSession = await setupExperimental();
    await registerBookingNonAttendance(
      pg.db,
      { bookingId: cancelledSession.booking.id, adminLabel: "Admin" },
      noticeInstant(48),
    );
    await pg.db
      .update(classSessions)
      .set({ status: "CANCELADA" })
      .where(eq(classSessions.id, cancelledSession.sessionId));
    const cancelled = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: cancelledSession.booking.id, adminLabel: "Admin" },
      noticeInstant(47),
    );
    expect(cancelled.ok).toBe(false);

    const studio = await setupExperimental();
    await registerBookingNonAttendance(
      pg.db,
      { bookingId: studio.booking.id, adminLabel: "Admin" },
      noticeInstant(48),
    );
    await pg.db
      .update(bookings)
      .set({ cancelledBy: "ESTUDIO" })
      .where(eq(bookings.id, studio.booking.id));
    const studioResult = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: studio.booking.id, adminLabel: "Admin" },
      noticeInstant(47),
    );
    expect(studioResult.ok).toBe(false);

    const active = await setupExperimental();
    const notNotice = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: active.booking.id, adminLabel: "Admin" },
      noticeInstant(48),
    );
    expect(notNotice.ok).toBe(false);
    const [activeStored] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, active.booking.id));
    expect(activeStored.status).toBe("ATIVA");
    expect(await pg.db.select().from(credits)).toHaveLength(3);
  });

  it("accepts only one concurrent experimental withdrawal", async () => {
    const setup = await setupExperimental();
    const noticed = await registerBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      noticeInstant(48),
    );
    expect(noticed.ok).toBe(true);
    const now = noticeInstant(47);

    const attempts = await Promise.all([
      withdrawBookingNonAttendance(
        pg.db,
        { bookingId: setup.booking.id, adminLabel: "Admin" },
        now,
      ),
      withdrawBookingNonAttendance(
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
    expect(booking.status).toBe("ATIVA");
    expect(await pg.db.select().from(credits)).toHaveLength(0);
    expect(await pg.db.select().from(creditTransactions)).toHaveLength(0);
  });

  it("cancels an avulsa at 24 hours with no credit and releases the spot", async () => {
    const setup = await setupSingle();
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
    expect(result.value.credit).toBeNull();
    expect(result.value.creditEffect).toBe("NONE");
    expect(result.value.noticeHours).toBe(24);

    const after = await composition(setup.slotId, setup.sessionId);
    expect(after.singleCount).toBe(0);
    expect(after.availableSpots).toBe(8);
    expect(await pg.db.select().from(credits)).toHaveLength(0);
    expect(await pg.db.select().from(creditTransactions)).toHaveLength(0);
  });

  it("records an avulsa absence at 23 hours 59 minutes with no credit", async () => {
    const setup = await setupSingle();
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
    expect(result.value.booking.cancelledBy).toBe("ALUNO");
    expect(result.value.credit).toBeNull();
    expect(result.value.creditEffect).toBe("NONE");

    const after = await composition(setup.slotId, setup.sessionId);
    expect(after.singleCount).toBe(0);
    expect(after.availableSpots).toBe(8);
    expect(await pg.db.select().from(credits)).toHaveLength(0);
    expect(await pg.db.select().from(creditTransactions)).toHaveLength(0);
  });

  it("refuses invalid or started avulsa notices without changes", async () => {
    const missingSetup = await setupSingle();
    const beforeMissing = await occurrenceSnapshot(missingSetup);
    const missing = await registerBookingNonAttendance(
      pg.db,
      { bookingId: EMPTY_UUID, adminLabel: "Admin" },
      noticeInstant(24),
    );
    expect(missing.ok).toBe(false);
    expect(await occurrenceSnapshot(missingSetup)).toEqual(beforeMissing);

    const wrongTypeSetup = await setupSingle();
    const [fixedStudent] = await createStudents(pg.db, 1);
    const [fixedBooking] = await pg.db
      .insert(bookings)
      .values({
        studentId: fixedStudent,
        classSessionId: wrongTypeSetup.sessionId,
        bookingType: "FIXED",
        status: "ATIVA",
      })
      .returning();
    const beforeWrongType = await occurrenceSnapshot(wrongTypeSetup);
    const wrongType = await registerBookingNonAttendance(
      pg.db,
      { bookingId: fixedBooking.id, adminLabel: "Admin" },
      noticeInstant(24),
    );
    expect(wrongType.ok).toBe(false);
    expect(await occurrenceSnapshot(wrongTypeSetup)).toEqual(beforeWrongType);

    const inactiveSetup = await setupSingle();
    await pg.db
      .update(bookings)
      .set({
        status: "FALTA",
        cancelledAt: noticeInstant(24),
        cancelledBy: "ALUNO",
      })
      .where(eq(bookings.id, inactiveSetup.booking.id));
    const beforeInactive = await occurrenceSnapshot(inactiveSetup);
    const inactive = await registerBookingNonAttendance(
      pg.db,
      { bookingId: inactiveSetup.booking.id, adminLabel: "Admin" },
      noticeInstant(24),
    );
    expect(inactive.ok).toBe(false);
    if (!inactive.ok) expect(inactive.error).toContain("ativa");
    expect(await occurrenceSnapshot(inactiveSetup)).toEqual(beforeInactive);

    for (const status of ["CANCELADA", "BLOQUEADA"] as const) {
      const sessionSetup = await setupSingle();
      await pg.db
        .update(classSessions)
        .set({ status })
        .where(eq(classSessions.id, sessionSetup.sessionId));
      const beforeSession = await occurrenceSnapshot(sessionSetup);
      const onSession = await registerBookingNonAttendance(
        pg.db,
        { bookingId: sessionSetup.booking.id, adminLabel: "Admin" },
        noticeInstant(24),
      );
      expect(onSession.ok).toBe(false);
      if (!onSession.ok) expect(onSession.error).toContain("ocorrencia");
      expect(await occurrenceSnapshot(sessionSetup)).toEqual(beforeSession);
    }

    const startedSetup = await setupSingle();
    const beforeStarted = await occurrenceSnapshot(startedSetup);
    const started = await registerBookingNonAttendance(
      pg.db,
      { bookingId: startedSetup.booking.id, adminLabel: "Admin" },
      noticeInstant(0),
    );
    expect(started.ok).toBe(false);
    if (!started.ok) expect(started.error).toContain("comecou");
    expect(await occurrenceSnapshot(startedSetup)).toEqual(beforeStarted);
  });

  it("accepts only one concurrent avulsa notice", async () => {
    const setup = await setupSingle();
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
    const after = await composition(setup.slotId, setup.sessionId);
    expect(after.singleCount).toBe(0);
    expect(after.availableSpots).toBe(8);
    expect(await pg.db.select().from(credits)).toHaveLength(0);
  });

  it("withdraws an avulsa notice and restores the active booking", async () => {
    const setup = await setupSingle();
    const noticed = await registerBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      noticeInstant(24),
    );
    expect(noticed.ok).toBe(true);
    const released = await composition(setup.slotId, setup.sessionId);
    expect(released.singleCount).toBe(0);

    const result = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      noticeInstant(23),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.booking.status).toBe("ATIVA");
    expect(result.value.booking.cancelledAt).toBeNull();
    expect(result.value.booking.cancelledBy).toBeNull();
    expect(result.value.credit).toBeNull();
    expect(result.value.classSessionId).toBe(setup.sessionId);

    const after = await composition(setup.slotId, setup.sessionId);
    expect(after.singleCount).toBe(1);
    expect(after.availableSpots).toBe(7);
    expect(await pg.db.select().from(credits)).toHaveLength(0);
    expect(await pg.db.select().from(creditTransactions)).toHaveLength(0);
  });

  it("refuses avulsa withdrawals when the spot is taken, started, cancelled or not a student notice", async () => {
    const takenSetup = await setupSingle(1);
    await registerBookingNonAttendance(
      pg.db,
      { bookingId: takenSetup.booking.id, adminLabel: "Admin" },
      noticeInstant(24),
    );
    const [otherStudent] = await createStudents(pg.db, 1);
    const otherBooking = await createBooking(pg.db, {
      studentId: otherStudent,
      classSlotId: takenSetup.slotId,
      date,
      type: "SINGLE",
      accessChannel: "STUDIO",
    });
    expect(otherBooking.ok).toBe(true);
    const beforeTaken = await occurrenceSnapshot(takenSetup, 1);
    const taken = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: takenSetup.booking.id, adminLabel: "Admin" },
      noticeInstant(23),
    );
    expect(taken.ok).toBe(false);
    if (!taken.ok) expect(taken.error).toContain("vaga");
    expect(await occurrenceSnapshot(takenSetup, 1)).toEqual(beforeTaken);

    const startedSetup = await setupSingle();
    await registerBookingNonAttendance(
      pg.db,
      { bookingId: startedSetup.booking.id, adminLabel: "Admin" },
      noticeInstant(24),
    );
    const beforeStarted = await occurrenceSnapshot(startedSetup);
    const started = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: startedSetup.booking.id, adminLabel: "Admin" },
      noticeInstant(0),
    );
    expect(started.ok).toBe(false);
    if (!started.ok) expect(started.error).toContain("comecou");
    expect(await occurrenceSnapshot(startedSetup)).toEqual(beforeStarted);

    const cancelledSetup = await setupSingle();
    await registerBookingNonAttendance(
      pg.db,
      { bookingId: cancelledSetup.booking.id, adminLabel: "Admin" },
      noticeInstant(24),
    );
    await pg.db
      .update(classSessions)
      .set({ status: "CANCELADA" })
      .where(eq(classSessions.id, cancelledSetup.sessionId));
    const beforeCancelled = await occurrenceSnapshot(cancelledSetup);
    const cancelled = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: cancelledSetup.booking.id, adminLabel: "Admin" },
      noticeInstant(23),
    );
    expect(cancelled.ok).toBe(false);
    if (!cancelled.ok) expect(cancelled.error).toContain("cancelada");
    expect(await occurrenceSnapshot(cancelledSetup)).toEqual(beforeCancelled);

    const studioSetup = await setupSingle();
    await pg.db
      .update(bookings)
      .set({ status: "CANCELADA", cancelledBy: "ESTUDIO", cancelledAt: new Date() })
      .where(eq(bookings.id, studioSetup.booking.id));
    const beforeStudio = await occurrenceSnapshot(studioSetup);
    const studioNotice = await withdrawBookingNonAttendance(
      pg.db,
      { bookingId: studioSetup.booking.id, adminLabel: "Admin" },
      noticeInstant(23),
    );
    expect(studioNotice.ok).toBe(false);
    if (!studioNotice.ok) expect(studioNotice.error).toContain("aviso");
    expect(await occurrenceSnapshot(studioSetup)).toEqual(beforeStudio);
  });

  it("accepts only one concurrent avulsa withdrawal", async () => {
    const setup = await setupSingle();
    await registerBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      noticeInstant(48),
    );
    const now = noticeInstant(47);
    const attempts = await Promise.all([
      withdrawBookingNonAttendance(
        pg.db,
        { bookingId: setup.booking.id, adminLabel: "Admin" },
        now,
      ),
      withdrawBookingNonAttendance(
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
    expect(stored.status).toBe("ATIVA");
    const after = await composition(setup.slotId, setup.sessionId);
    expect(after.singleCount).toBe(1);
    expect(await pg.db.select().from(credits)).toHaveLength(0);
  });

  it("serializes an avulsa withdrawal with the last spot", async () => {
    const setup = await setupSingle(1);
    await registerBookingNonAttendance(
      pg.db,
      { bookingId: setup.booking.id, adminLabel: "Admin" },
      noticeInstant(48),
    );
    const [otherStudent] = await createStudents(pg.db, 1);
    const now = noticeInstant(47);

    const [withdrawal, otherBooking] = await Promise.all([
      withdrawBookingNonAttendance(
        pg.db,
        { bookingId: setup.booking.id, adminLabel: "Admin" },
        now,
      ),
      createBooking(pg.db, {
        studentId: otherStudent,
        classSlotId: setup.slotId,
        date,
        type: "SINGLE",
        accessChannel: "STUDIO",
      }),
    ]);

    expect([withdrawal.ok, otherBooking.ok].filter(Boolean)).toHaveLength(1);
    const after = await composition(setup.slotId, setup.sessionId, 1);
    expect(after.singleCount).toBe(1);
    expect(after.availableSpots).toBe(0);
    expect(await pg.db.select().from(credits)).toHaveLength(0);
  });
});
