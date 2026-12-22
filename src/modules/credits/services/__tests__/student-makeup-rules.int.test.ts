import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  bookings,
  classSessions,
  creditTransactions,
  credits,
  fixedEnrollments,
} from "../../../../db/schema";
import {
  clearTables,
  createStudents,
  createTestClass,
  grantTestCredit,
} from "../../../../test/fixtures";
import { PostgresTestInstance, startPostgres } from "../../../../test/postgres";
import {
  addDays,
  nextOccurrence,
  studioDateTimeToInstant,
  todayInStudio,
  weekdayOf,
} from "../../../classes/domain/occurrences";
import { materializeSession } from "../../../bookings/services/sessions";
import { hoursUntilOccurrence } from "../../domain/credit-rules";
import {
  bookMakeupByStudent,
  cancelMakeupByStudent,
  getMakeupEligibility,
  hasActiveClassOnDate,
} from "../makeups";

// Regras de servico da reposicao do aluno: uma aula por dia, inicio futuro,
// elegibilidade, limites e cancelamento com dono/tipo (ALU-61 a ALU-79).

const HOUR_MS = 60 * 60 * 1000;
const START_TIME = "19:00:00";

describe("student makeup rules", () => {
  let pg: PostgresTestInstance;
  let today: string;
  let tuesday: string;

  beforeAll(async () => {
    pg = await startPostgres();
  }, 180_000);

  beforeEach(async () => {
    await clearTables(pg.db);
    today = todayInStudio(new Date());
    tuesday = nextOccurrence({ weekday: 3 }, today);
  });

  afterAll(async () => {
    await pg.pool.end();
    await pg.container.stop();
  });

  /** Instante seguro (dia anterior, meio-dia) para agendar uma aula futura. */
  function bookingNow(occurrenceDate: string): Date {
    return studioDateTimeToInstant(addDays(occurrenceDate, -1), "12:00:00");
  }

  function cancelInstant(occurrenceDate: string, hoursBefore: number): Date {
    const reference = new Date("2026-11-01T12:00:00Z");
    const toStart = hoursUntilOccurrence(
      occurrenceDate,
      START_TIME,
      reference,
    );
    const start = new Date(reference.getTime() + Math.round(toStart * HOUR_MS));
    return new Date(start.getTime() - hoursBefore * HOUR_MS);
  }

  async function createClass(
    weekday: number,
    options: { capacity?: number; startTime?: string; endTime?: string } = {},
  ): Promise<string> {
    const { slotId } = await createTestClass(pg.db, {
      weekday,
      capacity: options.capacity ?? 8,
      startTime: options.startTime ?? START_TIME,
      endTime: options.endTime ?? "20:00:00",
    });
    return slotId;
  }

  async function materialize(slotId: string, date: string): Promise<string> {
    const result = await materializeSession(pg.db, {
      classSlotId: slotId,
      date,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.error);
    return result.value.id;
  }

  async function enrollFixed(
    studentId: string,
    slotId: string,
    date: string,
  ): Promise<void> {
    await pg.db.insert(fixedEnrollments).values({
      studentId,
      classSlotId: slotId,
      startDate: addDays(date, -30),
      endDate: null,
      status: "ATIVA",
    });
  }

  it("refuses self-service on a date with an active fixed class or active booking", async () => {
    // Vinculo fixo ativo na terca
    const fixedSlot = await createClass(3);
    const makeupSlot = await createClass(3);
    const [withFixed] = await createStudents(pg.db, 1);
    await enrollFixed(withFixed, fixedSlot, tuesday);
    const fixedCredit = await grantTestCredit(pg.db, withFixed);

    const eligibility = await getMakeupEligibility(
      pg.db,
      { studentId: withFixed, date: tuesday },
      bookingNow(tuesday),
    );
    expect(eligibility.hasActiveClassOnDate).toBe(true);
    expect(eligibility.canBook).toBe(false);
    expect(eligibility.hasValidCredit).toBe(true);
    expect(eligibility.reason).toContain("aula");

    const blockedByFixed = await bookMakeupByStudent(
      pg.db,
      {
        studentId: withFixed,
        classSlotId: makeupSlot,
        date: tuesday,
        creditId: fixedCredit,
      },
      bookingNow(tuesday),
    );
    expect(blockedByFixed.ok).toBe(false);
    if (!blockedByFixed.ok) {
      expect(blockedByFixed.error).toContain("aula ativa");
    }
    expect(await pg.db.select().from(bookings)).toHaveLength(0);

    // Reserva ativa de qualquer tipo no dia (aqui, uma reposicao ja marcada)
    const wednesday = addDays(tuesday, 1);
    const firstSlot = await createClass(4);
    const secondSlot = await createClass(4);
    const [withBooking] = await createStudents(pg.db, 1);
    const creditsGranted = await Promise.all([
      grantTestCredit(pg.db, withBooking),
      grantTestCredit(pg.db, withBooking),
    ]);

    const first = await bookMakeupByStudent(
      pg.db,
      {
        studentId: withBooking,
        classSlotId: firstSlot,
        date: wednesday,
        creditId: creditsGranted[0],
      },
      bookingNow(wednesday),
    );
    expect(first.ok).toBe(true);

    const second = await bookMakeupByStudent(
      pg.db,
      {
        studentId: withBooking,
        classSlotId: secondSlot,
        date: wednesday,
        creditId: creditsGranted[1],
      },
      bookingNow(wednesday),
    );
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error).toContain("aula ativa");
    }

    const eligibilityWithBooking = await getMakeupEligibility(
      pg.db,
      { studentId: withBooking, date: wednesday },
      bookingNow(wednesday),
    );
    expect(eligibilityWithBooking.hasActiveClassOnDate).toBe(true);
    expect(eligibilityWithBooking.canBook).toBe(false);
    expect(eligibilityWithBooking.reason).toContain("aula");

    // So a primeira reserva existe e o segundo credito segue disponivel
    const active = await pg.db.select().from(bookings);
    expect(active).toHaveLength(1);
    const [kept] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, creditsGranted[1]));
    expect(kept.status).toBe("DISPONIVEL");
  });

  it("frees a date when the fixed class is cancelled or absent or the occurrence is cancelled or blocked", async () => {
    const cancelledSlot = await createClass(3);
    const absentSlot = await createClass(4);
    const cancelledSessionSlot = await createClass(5);
    const blockedSessionSlot = await createClass(6);
    const targetSlot = await createClass(3);

    const cancelledDate = tuesday;
    const absentDate = addDays(tuesday, 1);
    const cancelledOccurrenceDate = addDays(tuesday, 2);
    const blockedOccurrenceDate = addDays(tuesday, 3);

    const [student] = await createStudents(pg.db, 1);
    await enrollFixed(student, cancelledSlot, cancelledDate);
    await enrollFixed(student, absentSlot, absentDate);
    await enrollFixed(student, cancelledSessionSlot, cancelledOccurrenceDate);
    await enrollFixed(student, blockedSessionSlot, blockedOccurrenceDate);

    // Fixa avisada (CANCELADA) e falta (FALTA) nao contam como aula ativa
    const cancelledSessionId = await materialize(cancelledSlot, cancelledDate);
    await pg.db.insert(bookings).values({
      studentId: student,
      classSessionId: cancelledSessionId,
      bookingType: "FIXED",
      status: "CANCELADA",
      cancelledAt: bookingNow(cancelledDate),
      cancelledBy: "ALUNO",
    });
    const absentSessionId = await materialize(absentSlot, absentDate);
    await pg.db.insert(bookings).values({
      studentId: student,
      classSessionId: absentSessionId,
      bookingType: "FIXED",
      status: "FALTA",
      cancelledAt: bookingNow(absentDate),
      cancelledBy: "ALUNO",
    });

    // Ocorrencia cancelada ou bloqueada pelo estudio nao conta
    const cancelledOccurrenceSessionId = await materialize(
      cancelledSessionSlot,
      cancelledOccurrenceDate,
    );
    await pg.db
      .update(classSessions)
      .set({ status: "CANCELADA" })
      .where(eq(classSessions.id, cancelledOccurrenceSessionId));
    const blockedOccurrenceSessionId = await materialize(
      blockedSessionSlot,
      blockedOccurrenceDate,
    );
    await pg.db
      .update(classSessions)
      .set({ status: "BLOQUEADA" })
      .where(eq(classSessions.id, blockedOccurrenceSessionId));

    for (const date of [
      cancelledDate,
      absentDate,
      cancelledOccurrenceDate,
      blockedOccurrenceDate,
    ]) {
      expect(await hasActiveClassOnDate(pg.db, student, date)).toBe(false);
    }

    // O dia liberado aceita a reposicao
    const creditId = await grantTestCredit(pg.db, student);
    const booked = await bookMakeupByStudent(
      pg.db,
      {
        studentId: student,
        classSlotId: targetSlot,
        date: cancelledDate,
        creditId,
      },
      bookingNow(cancelledDate),
    );
    expect(booked.ok).toBe(true);
    if (booked.ok) {
      expect(booked.value.bookingType).toBe("MAKEUP");
      expect(booked.value.status).toBe("ATIVA");
    }
  });

  it("confirms at most one booking for the last spot or same-day duplicate", async () => {
    // Disputa pela ultima vaga
    const lastSpotSlot = await createClass(3, { capacity: 1 });
    const [studentA, studentB] = await createStudents(pg.db, 2);
    const creditA = await grantTestCredit(pg.db, studentA);
    const creditB = await grantTestCredit(pg.db, studentB);

    const raceForSpot = await Promise.allSettled([
      bookMakeupByStudent(
        pg.db,
        {
          studentId: studentA,
          classSlotId: lastSpotSlot,
          date: tuesday,
          creditId: creditA,
        },
        bookingNow(tuesday),
      ),
      bookMakeupByStudent(
        pg.db,
        {
          studentId: studentB,
          classSlotId: lastSpotSlot,
          date: tuesday,
          creditId: creditB,
        },
        bookingNow(tuesday),
      ),
    ]);

    const spotResults = raceForSpot.map((attempt) =>
      attempt.status === "fulfilled"
        ? attempt.value
        : { ok: false as const, error: String(attempt.reason) },
    );
    expect(spotResults.filter((result) => result.ok)).toHaveLength(1);
    expect(await pg.db.select().from(bookings)).toHaveLength(1);
    const reservedCredits = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.status, "RESERVADO"));
    expect(reservedCredits).toHaveLength(1);

    // Duas reposicoes do mesmo aluno no mesmo dia
    await clearTables(pg.db);
    const firstSlot = await createClass(3);
    const secondSlot = await createClass(3);
    const [student] = await createStudents(pg.db, 1);
    const firstCredit = await grantTestCredit(pg.db, student);
    const secondCredit = await grantTestCredit(pg.db, student);

    const raceForDay = await Promise.allSettled([
      bookMakeupByStudent(
        pg.db,
        {
          studentId: student,
          classSlotId: firstSlot,
          date: tuesday,
          creditId: firstCredit,
        },
        bookingNow(tuesday),
      ),
      bookMakeupByStudent(
        pg.db,
        {
          studentId: student,
          classSlotId: secondSlot,
          date: tuesday,
          creditId: secondCredit,
        },
        bookingNow(tuesday),
      ),
    ]);
    const dayResults = raceForDay.map((attempt) =>
      attempt.status === "fulfilled"
        ? attempt.value
        : { ok: false as const, error: String(attempt.reason) },
    );
    expect(dayResults.filter((result) => result.ok)).toHaveLength(1);
    expect(await pg.db.select().from(bookings)).toHaveLength(1);
    const storedCredits = await pg.db.select().from(credits);
    expect(storedCredits.filter((credit) => credit.status === "RESERVADO"))
      .toHaveLength(1);
    expect(storedCredits.filter((credit) => credit.status === "DISPONIVEL"))
      .toHaveLength(1);
  });

  it("applies at most one effect to two concurrent makeup cancellations", async () => {
    const slotId = await createClass(3);
    const [student] = await createStudents(pg.db, 1);
    const creditId = await grantTestCredit(pg.db, student);
    const booked = await bookMakeupByStudent(
      pg.db,
      {
        studentId: student,
        classSlotId: slotId,
        date: tuesday,
        creditId,
      },
      bookingNow(tuesday),
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    const attempts = await Promise.allSettled([
      cancelMakeupByStudent(
        pg.db,
        { studentId: student, bookingId: booked.value.id },
        cancelInstant(tuesday, 24),
      ),
      cancelMakeupByStudent(
        pg.db,
        { studentId: student, bookingId: booked.value.id },
        cancelInstant(tuesday, 24),
      ),
    ]);
    const results = attempts.map((attempt) =>
      attempt.status === "fulfilled"
        ? attempt.value
        : { ok: false as const, error: String(attempt.reason) },
    );
    expect(results.filter((result) => result.ok)).toHaveLength(1);

    const storedBooking = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, booked.value.id));
    expect(storedBooking[0].status).toBe("CANCELADA");
    const storedCredit = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, creditId));
    expect(storedCredit[0].status).toBe("DISPONIVEL");
    const returns = await pg.db
      .select()
      .from(creditTransactions)
      .where(
        and(
          eq(creditTransactions.creditId, creditId),
          eq(creditTransactions.action, "DEVOLUCAO"),
        ),
      );
    expect(returns).toHaveLength(1);
  });

  it("enforces weekly limit and eligibility reasons for student makeups", async () => {
    const tuesdaySlot = await createClass(3);
    const wednesdaySlot = await createClass(4);
    const thursdaySlot = await createClass(5);
    const thursday = addDays(tuesday, 2);
    const [student] = await createStudents(pg.db, 1);
    const creditsGranted = await Promise.all([
      grantTestCredit(pg.db, student),
      grantTestCredit(pg.db, student),
      grantTestCredit(pg.db, student),
    ]);

    const first = await bookMakeupByStudent(
      pg.db,
      {
        studentId: student,
        classSlotId: tuesdaySlot,
        date: tuesday,
        creditId: creditsGranted[0],
      },
      bookingNow(tuesday),
    );
    expect(first.ok).toBe(true);
    const second = await bookMakeupByStudent(
      pg.db,
      {
        studentId: student,
        classSlotId: wednesdaySlot,
        date: addDays(tuesday, 1),
        creditId: creditsGranted[1],
      },
      bookingNow(addDays(tuesday, 1)),
    );
    expect(second.ok).toBe(true);

    const third = await bookMakeupByStudent(
      pg.db,
      {
        studentId: student,
        classSlotId: thursdaySlot,
        date: thursday,
        creditId: creditsGranted[2],
      },
      bookingNow(thursday),
    );
    expect(third.ok).toBe(false);
    if (!third.ok) {
      expect(third.error).toContain("limite");
    }

    const eligibility = await getMakeupEligibility(
      pg.db,
      { studentId: student, date: thursday },
      bookingNow(thursday),
    );
    expect(eligibility.weeklyMakeups).toBe(2);
    expect(eligibility.weeklyLimit).toBe(2);
    expect(eligibility.hasValidCredit).toBe(true);
    expect(eligibility.hasActiveClassOnDate).toBe(false);
    expect(eligibility.canBook).toBe(false);
    expect(eligibility.reason).toContain("limite");

    // Sem credito valido o motivo muda e nao ha confirmacao
    const [withoutCredit] = await createStudents(pg.db, 1);
    const noCredit = await getMakeupEligibility(
      pg.db,
      { studentId: withoutCredit, date: tuesday },
      bookingNow(tuesday),
    );
    expect(noCredit.hasValidCredit).toBe(false);
    expect(noCredit.canBook).toBe(false);
    expect(noCredit.reason).toContain("nao tem credito");
  });

  it("refuses a started occurrence without changes", async () => {
    const slotId = await createClass(weekdayOf(today), {
      startTime: "08:00:00",
      endTime: "09:00:00",
    });
    const [student] = await createStudents(pg.db, 1);
    const creditId = await grantTestCredit(pg.db, student);
    const now = studioDateTimeToInstant(today, "12:00:00");

    const started = await bookMakeupByStudent(
      pg.db,
      {
        studentId: student,
        classSlotId: slotId,
        date: today,
        creditId,
      },
      now,
    );
    expect(started.ok).toBe(false);
    if (!started.ok) {
      expect(started.error).toContain("iniciada");
    }

    expect(await pg.db.select().from(bookings)).toHaveLength(0);
    expect(await pg.db.select().from(classSessions)).toHaveLength(0);
    const [credit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, creditId));
    expect(credit.status).toBe("DISPONIVEL");
    expect(credit.usedBookingId).toBeNull();
  });

  it("cancels student makeups at 24 hours or under 24 hours with the same credit", async () => {
    const slotId = await createClass(3);
    const [student] = await createStudents(pg.db, 1);
    const creditId = await grantTestCredit(pg.db, student);
    const [originalCredit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, creditId));
    const originalExpiry = originalCredit.expiresAt.toISOString();
    const booked = await bookMakeupByStudent(
      pg.db,
      {
        studentId: student,
        classSlotId: slotId,
        date: tuesday,
        creditId,
      },
      bookingNow(tuesday),
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    // Exatamente 24h antes: reserva CANCELADA e credito devolvido
    const exact = await cancelMakeupByStudent(
      pg.db,
      { studentId: student, bookingId: booked.value.id },
      cancelInstant(tuesday, 24),
    );
    expect(exact.ok).toBe(true);
    if (exact.ok) {
      expect(exact.value.booking.status).toBe("CANCELADA");
      expect(exact.value.creditStatus).toBe("DISPONIVEL");
      expect(exact.value.credit?.id).toBe(creditId);
      expect(exact.value.credit?.expiresAt.toISOString()).toBe(originalExpiry);
    }
    const afterExact = await pg.db.select().from(credits);
    expect(afterExact).toHaveLength(1);
    expect(afterExact[0].status).toBe("DISPONIVEL");
    expect(afterExact[0].expiresAt.toISOString()).toBe(originalExpiry);

    // 23h59 antes: reserva FALTA e o mesmo credito e cancelado sem credito novo
    const [otherStudent] = await createStudents(pg.db, 1);
    const otherCreditId = await grantTestCredit(pg.db, otherStudent);
    const [otherOriginal] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, otherCreditId));
    const otherExpiry = otherOriginal.expiresAt.toISOString();
    const otherSlot = await createClass(3);
    const otherBooking = await bookMakeupByStudent(
      pg.db,
      {
        studentId: otherStudent,
        classSlotId: otherSlot,
        date: tuesday,
        creditId: otherCreditId,
      },
      bookingNow(tuesday),
    );
    expect(otherBooking.ok).toBe(true);
    if (!otherBooking.ok) return;

    const late = await cancelMakeupByStudent(
      pg.db,
      { studentId: otherStudent, bookingId: otherBooking.value.id },
      new Date(cancelInstant(tuesday, 24).getTime() + 60_000),
    );
    expect(late.ok).toBe(true);
    if (late.ok) {
      expect(late.value.booking.status).toBe("FALTA");
      expect(late.value.creditStatus).toBe("CANCELADO");
      expect(late.value.credit?.id).toBe(otherCreditId);
      expect(late.value.credit?.expiresAt.toISOString()).toBe(otherExpiry);
    }
    const allCredits = await pg.db.select().from(credits);
    expect(allCredits).toHaveLength(2);
    const storedOther = allCredits.find((credit) => credit.id === otherCreditId);
    expect(storedOther?.status).toBe("CANCELADO");
    expect(storedOther?.expiresAt.toISOString()).toBe(otherExpiry);
  });

  it("refuses foreign fixed inactive and started cancellations without changes", async () => {
    const slotId = await createClass(3);
    const [student, otherStudent] = await createStudents(pg.db, 2);
    const creditId = await grantTestCredit(pg.db, student);
    const booked = await bookMakeupByStudent(
      pg.db,
      {
        studentId: student,
        classSlotId: slotId,
        date: tuesday,
        creditId,
      },
      bookingNow(tuesday),
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    // Dono diferente
    const foreign = await cancelMakeupByStudent(
      pg.db,
      { studentId: otherStudent, bookingId: booked.value.id },
      cancelInstant(tuesday, 24),
    );
    expect(foreign.ok).toBe(false);
    if (!foreign.ok) {
      expect(foreign.error).toContain("aluno");
    }
    let stored = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, booked.value.id));
    expect(stored[0].status).toBe("ATIVA");
    let [storedCredit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, creditId));
    expect(storedCredit.status).toBe("RESERVADO");

    // Tipo diferente (FIXED)
    const fixedSessionId = await materialize(slotId, addDays(tuesday, 7));
    const [fixedBooking] = await pg.db
      .insert(bookings)
      .values({
        studentId: student,
        classSessionId: fixedSessionId,
        bookingType: "FIXED",
        status: "ATIVA",
      })
      .returning();
    const notMakeup = await cancelMakeupByStudent(
      pg.db,
      { studentId: student, bookingId: fixedBooking.id },
      cancelInstant(addDays(tuesday, 7), 24),
    );
    expect(notMakeup.ok).toBe(false);
    if (!notMakeup.ok) {
      expect(notMakeup.error).toContain("nao e reposicao");
    }
    const fixedAfter = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, fixedBooking.id));
    expect(fixedAfter[0].status).toBe("ATIVA");

    // Aula ja iniciada
    const started = await cancelMakeupByStudent(
      pg.db,
      { studentId: student, bookingId: booked.value.id },
      cancelInstant(tuesday, 0),
    );
    expect(started.ok).toBe(false);
    if (!started.ok) {
      expect(started.error).toContain("comecou");
    }
    stored = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, booked.value.id));
    expect(stored[0].status).toBe("ATIVA");
    [storedCredit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, creditId));
    expect(storedCredit.status).toBe("RESERVADO");

    // Reserva inativa: depois do cancelamento valido, uma segunda tentativa
    // nao altera credito nem gera outra transacao
    const cancelled = await cancelMakeupByStudent(
      pg.db,
      { studentId: student, bookingId: booked.value.id },
      cancelInstant(tuesday, 24),
    );
    expect(cancelled.ok).toBe(true);
    const inactive = await cancelMakeupByStudent(
      pg.db,
      { studentId: student, bookingId: booked.value.id },
      cancelInstant(tuesday, 24),
    );
    expect(inactive.ok).toBe(false);
    if (!inactive.ok) {
      expect(inactive.error).toContain("nao esta ativa");
    }
    stored = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, booked.value.id));
    expect(stored[0].status).toBe("CANCELADA");
    [storedCredit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, creditId));
    expect(storedCredit.status).toBe("DISPONIVEL");
    const returns = await pg.db
      .select()
      .from(creditTransactions)
      .where(
        and(
          eq(creditTransactions.creditId, creditId),
          eq(creditTransactions.action, "DEVOLUCAO"),
        ),
      );
    expect(returns).toHaveLength(1);
  });
});
