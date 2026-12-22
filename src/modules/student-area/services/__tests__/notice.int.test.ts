import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  bookings,
  classDateBlocks,
  classSessions,
  classSlots,
  creditTransactions,
  credits,
  fixedEnrollments,
} from "../../../../db/schema";
import { clearTables, createStudents, createTestClass } from "../../../../test/fixtures";
import {
  PostgresTestInstance,
  startPostgres,
} from "../../../../test/postgres";
import { getOccurrenceComposition } from "../../../bookings/services/composition";
import { materializeSession } from "../../../bookings/services/sessions";
import {
  nextOccurrence,
  todayInStudio,
} from "../../../classes/domain/occurrences";
import {
  absenceCreditExpiresAt,
  hoursUntilOccurrence,
} from "../../../credits/domain/credit-rules";
import { createEnrollment } from "../../../students/services/enrollments";
import {
  notifyFixedAbsence,
  STUDENT_NOTICE_ERROR_MESSAGES,
} from "../notice";

// ALU-42 a ALU-54: aviso de nao comparecimento do aluno na area do aluno.

const HOUR_MS = 60 * 60 * 1000;
const START_TIME = "19:00:00";

describe("student notice", () => {
  let pg: PostgresTestInstance;
  let today: string;

  beforeAll(async () => {
    pg = await startPostgres();
  }, 180_000);

  beforeEach(async () => {
    await clearTables(pg.db);
    today = todayInStudio(new Date());
  });

  afterAll(async () => {
    await pg.pool.end();
    await pg.container.stop();
  });

  async function setupClass(options: { enroll?: boolean } = {}) {
    const { slotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
      startTime: START_TIME,
      endTime: "20:00:00",
    });
    const date = nextOccurrence({ weekday: 3 }, today);
    const [studentId] = await createStudents(pg.db, 1);
    const materialized = await materializeSession(pg.db, {
      classSlotId: slotId,
      date,
    });
    expect(materialized.ok).toBe(true);
    const sessionId = materialized.ok ? materialized.value.id : "";

    if (options.enroll !== false) {
      const enrollment = await createEnrollment(pg.db, {
        studentId,
        classSlotId: slotId,
        startDate: date,
      });
      expect(enrollment.ok).toBe(true);
    }

    return { slotId, sessionId, date, studentId };
  }

  function noticeInstant(date: string, hoursBefore: number): Date {
    const reference = new Date("2026-11-01T12:00:00Z");
    const toStart = hoursUntilOccurrence(date, START_TIME, reference);
    const start = new Date(reference.getTime() + Math.round(toStart * HOUR_MS));
    return new Date(start.getTime() - hoursBefore * HOUR_MS);
  }

  async function counts() {
    const [storedBookings, storedCredits, storedTransactions] =
      await Promise.all([
        pg.db.select().from(bookings),
        pg.db.select().from(credits),
        pg.db.select().from(creditTransactions),
      ]);
    return {
      bookings: storedBookings.length,
      credits: storedCredits.length,
      transactions: storedTransactions.length,
    };
  }

  it("records a notice at 24 hours or more as CANCELADA and releases the spot", async () => {
    const { slotId, sessionId, date, studentId } = await setupClass();

    const before = await getOccurrenceComposition(pg.db, {
      classSlotId: slotId,
      sessionId,
      date,
      capacity: 8,
    });
    expect(before.fixedCount).toBe(1);
    expect(before.availableSpots).toBe(7);

    const now = noticeInstant(date, 48);
    const result = await notifyFixedAbsence(
      pg.db,
      { studentId, classSlotId: slotId, date },
      now,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.status).toBe("CANCELADA");
    expect(result.value.noticeHours).toBe(48);

    const stored = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.classSessionId, sessionId));
    expect(stored).toHaveLength(1);
    expect(stored[0].bookingType).toBe("FIXED");
    expect(stored[0].status).toBe("CANCELADA");
    expect(stored[0].cancelledBy).toBe("ALUNO");
    expect(stored[0].cancelledAt?.toISOString()).toBe(now.toISOString());

    const after = await getOccurrenceComposition(pg.db, {
      classSlotId: slotId,
      sessionId,
      date,
      capacity: 8,
    });
    expect(after.fixedCount).toBe(0);
    expect(after.availableSpots).toBe(8);
  });

  it("grants one CANCELAMENTO_AULA_FIXA credit expiring at the end of the 30th day", async () => {
    const { slotId, sessionId, date, studentId } = await setupClass();

    const now = noticeInstant(date, 48);
    const result = await notifyFixedAbsence(
      pg.db,
      { studentId, classSlotId: slotId, date },
      now,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.creditId).not.toBeNull();
    const expectedExpiry = absenceCreditExpiresAt(date);
    expect(result.value.creditExpiresAt?.toISOString()).toBe(
      expectedExpiry.toISOString(),
    );

    const stored = await pg.db.select().from(credits);
    expect(stored).toHaveLength(1);
    const credit = stored[0];
    expect(credit.id).toBe(result.value.creditId);
    expect(credit.studentId).toBe(studentId);
    expect(credit.source).toBe("CANCELAMENTO_AULA_FIXA");
    expect(credit.status).toBe("DISPONIVEL");
    expect(credit.sourceBookingId).toBe(result.value.bookingId);
    expect(credit.sourceSessionId).toBe(sessionId);
    expect(credit.expiresAt.toISOString()).toBe(expectedExpiry.toISOString());
  });

  it("records a notice under 24 hours as FALTA and releases the spot", async () => {
    const { slotId, sessionId, date, studentId } = await setupClass();

    // 23h59 antes do inicio: abaixo de 24h
    const now = new Date(noticeInstant(date, 24).getTime() + 60 * 1000);
    const result = await notifyFixedAbsence(
      pg.db,
      { studentId, classSlotId: slotId, date },
      now,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.status).toBe("FALTA");
    expect(result.value.noticeHours).toBeLessThan(24);
    expect(result.value.noticeHours).toBeGreaterThan(0);

    const stored = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.classSessionId, sessionId));
    expect(stored).toHaveLength(1);
    expect(stored[0].bookingType).toBe("FIXED");
    expect(stored[0].status).toBe("FALTA");
    expect(stored[0].cancelledBy).toBe("ALUNO");

    const after = await getOccurrenceComposition(pg.db, {
      classSlotId: slotId,
      sessionId,
      date,
      capacity: 8,
    });
    expect(after.fixedCount).toBe(0);
    expect(after.availableSpots).toBe(8);
  });

  it("generates no credit for a notice under 24 hours", async () => {
    const { slotId, date, studentId } = await setupClass();

    const now = new Date(noticeInstant(date, 24).getTime() + 60 * 1000);
    const result = await notifyFixedAbsence(
      pg.db,
      { studentId, classSlotId: slotId, date },
      now,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.status).toBe("FALTA");
    expect(result.value.creditId).toBeNull();
    expect(result.value.creditExpiresAt).toBeNull();

    expect(await counts()).toEqual({
      bookings: 1,
      credits: 0,
      transactions: 0,
    });
  });

  it("treats a notice at exactly 24 hours as CANCELADA with a credit", async () => {
    const { slotId, date, studentId } = await setupClass();

    const now = noticeInstant(date, 24);
    const result = await notifyFixedAbsence(
      pg.db,
      { studentId, classSlotId: slotId, date },
      now,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.status).toBe("CANCELADA");
    expect(result.value.noticeHours).toBe(24);
    expect(result.value.creditId).not.toBeNull();
    expect(result.value.creditExpiresAt?.toISOString()).toBe(
      absenceCreditExpiresAt(date).toISOString(),
    );

    const stored = await pg.db.select().from(credits);
    expect(stored).toHaveLength(1);
    expect(stored[0].source).toBe("CANCELAMENTO_AULA_FIXA");
    expect(stored[0].status).toBe("DISPONIVEL");
  });

  it("refuses started cancelled blocked unlinked and duplicate notices without changes", async () => {
    // Aula ja iniciada
    const started = await setupClass();
    const startedResult = await notifyFixedAbsence(
      pg.db,
      {
        studentId: started.studentId,
        classSlotId: started.slotId,
        date: started.date,
      },
      noticeInstant(started.date, -1),
    );
    expect(startedResult.ok).toBe(false);
    if (!startedResult.ok) {
      expect(startedResult.error).toBe(STUDENT_NOTICE_ERROR_MESSAGES.started);
    }
    expect(await counts()).toEqual({
      bookings: 0,
      credits: 0,
      transactions: 0,
    });

    // Aula cancelada pelo estudio
    await clearTables(pg.db);
    const cancelled = await setupClass();
    await pg.db
      .update(classSessions)
      .set({ status: "CANCELADA", updatedAt: new Date() })
      .where(eq(classSessions.id, cancelled.sessionId));
    const cancelledResult = await notifyFixedAbsence(
      pg.db,
      {
        studentId: cancelled.studentId,
        classSlotId: cancelled.slotId,
        date: cancelled.date,
      },
      noticeInstant(cancelled.date, 48),
    );
    expect(cancelledResult.ok).toBe(false);
    if (!cancelledResult.ok) {
      expect(cancelledResult.error).toBe(
        STUDENT_NOTICE_ERROR_MESSAGES.cancelled,
      );
    }
    expect(await counts()).toEqual({
      bookings: 0,
      credits: 0,
      transactions: 0,
    });

    // Data bloqueada por feriado/recesso ou bloqueio da turma
    await clearTables(pg.db);
    const blocked = await setupClass();
    await pg.db.insert(classDateBlocks).values({
      classSlotId: blocked.slotId,
      sessionDate: blocked.date,
      reason: "Feriado de teste",
    });
    const blockedResult = await notifyFixedAbsence(
      pg.db,
      {
        studentId: blocked.studentId,
        classSlotId: blocked.slotId,
        date: blocked.date,
      },
      noticeInstant(blocked.date, 48),
    );
    expect(blockedResult.ok).toBe(false);
    if (!blockedResult.ok) {
      expect(blockedResult.error).toBe(
        STUDENT_NOTICE_ERROR_MESSAGES.cancelled,
      );
    }
    expect(await counts()).toEqual({
      bookings: 0,
      credits: 0,
      transactions: 0,
    });
    const [blockedSession] = await pg.db
      .select()
      .from(classSessions)
      .where(eq(classSessions.id, blocked.sessionId));
    expect(blockedSession.status).toBe("AGENDADA");

    // Sem vinculo fixo ativo cobrindo a ocorrencia
    await clearTables(pg.db);
    const unlinked = await setupClass({ enroll: false });
    const unlinkedResult = await notifyFixedAbsence(
      pg.db,
      {
        studentId: unlinked.studentId,
        classSlotId: unlinked.slotId,
        date: unlinked.date,
      },
      noticeInstant(unlinked.date, 48),
    );
    expect(unlinkedResult.ok).toBe(false);
    if (!unlinkedResult.ok) {
      expect(unlinkedResult.error).toBe(
        STUDENT_NOTICE_ERROR_MESSAGES.notEnrolled,
      );
    }
    expect(await counts()).toEqual({
      bookings: 0,
      credits: 0,
      transactions: 0,
    });

    // Vinculo fixo inativo tambem nao cobre a ocorrencia
    await clearTables(pg.db);
    const inactive = await setupClass();
    await pg.db
      .update(fixedEnrollments)
      .set({ status: "INATIVA" })
      .where(eq(fixedEnrollments.studentId, inactive.studentId));
    const inactiveResult = await notifyFixedAbsence(
      pg.db,
      {
        studentId: inactive.studentId,
        classSlotId: inactive.slotId,
        date: inactive.date,
      },
      noticeInstant(inactive.date, 48),
    );
    expect(inactiveResult.ok).toBe(false);
    if (!inactiveResult.ok) {
      expect(inactiveResult.error).toBe(
        STUDENT_NOTICE_ERROR_MESSAGES.notEnrolled,
      );
    }
    expect(await counts()).toEqual({
      bookings: 0,
      credits: 0,
      transactions: 0,
    });

    // Aviso ja registrado
    await clearTables(pg.db);
    const duplicate = await setupClass();
    const first = await notifyFixedAbsence(
      pg.db,
      {
        studentId: duplicate.studentId,
        classSlotId: duplicate.slotId,
        date: duplicate.date,
      },
      noticeInstant(duplicate.date, 48),
    );
    expect(first.ok).toBe(true);
    const second = await notifyFixedAbsence(
      pg.db,
      {
        studentId: duplicate.studentId,
        classSlotId: duplicate.slotId,
        date: duplicate.date,
      },
      noticeInstant(duplicate.date, 48),
    );
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error).toBe(STUDENT_NOTICE_ERROR_MESSAGES.duplicate);
    }
    expect(await counts()).toEqual({
      bookings: 1,
      credits: 1,
      transactions: 1,
    });
  });

  it("accepts at most one of two concurrent notices with one credit", async () => {
    const { slotId, date, studentId } = await setupClass();
    const now = noticeInstant(date, 48);

    const results = await Promise.all([
      notifyFixedAbsence(
        pg.db,
        { studentId, classSlotId: slotId, date },
        now,
      ),
      notifyFixedAbsence(
        pg.db,
        { studentId, classSlotId: slotId, date },
        now,
      ),
    ]);

    const accepted = results.filter((result) => result.ok);
    const refused = results.filter((result) => !result.ok);
    expect(accepted).toHaveLength(1);
    expect(refused).toHaveLength(1);
    if (!refused[0].ok) {
      expect(refused[0].error).toBe(STUDENT_NOTICE_ERROR_MESSAGES.duplicate);
    }

    expect(await counts()).toEqual({
      bookings: 1,
      credits: 1,
      transactions: 1,
    });
    const storedBookings = await pg.db.select().from(bookings);
    expect(storedBookings[0].status).toBe("CANCELADA");
    const storedCredits = await pg.db.select().from(credits);
    expect(storedCredits[0].source).toBe("CANCELAMENTO_AULA_FIXA");
  });

  it("records adminLabel aluno on the booking and credit transactions", async () => {
    const { slotId, date, studentId } = await setupClass();

    const result = await notifyFixedAbsence(
      pg.db,
      { studentId, classSlotId: slotId, date },
      noticeInstant(date, 48),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const [booking] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, result.value.bookingId));
    expect(booking.cancelledBy).toBe("ALUNO");

    const [credit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, result.value.creditId ?? ""));
    expect(credit.adminLabel).toBe("aluno");
    expect(credit.sourceBookingId).toBe(booking.id);

    const transactions = await pg.db
      .select()
      .from(creditTransactions)
      .where(eq(creditTransactions.creditId, credit.id));
    expect(transactions.length).toBeGreaterThan(0);
    for (const transaction of transactions) {
      expect(transaction.adminLabel).toBe("aluno");
    }
  });

  it("refuses malformed input without changes", async () => {
    const { slotId, date, studentId } = await setupClass();

    const badSlot = await notifyFixedAbsence(
      pg.db,
      { studentId, classSlotId: "nao-e-uuid", date },
      noticeInstant(date, 48),
    );
    expect(badSlot.ok).toBe(false);
    if (!badSlot.ok) {
      expect(badSlot.field).toBe("classSlotId");
      expect(badSlot.error).toBe(STUDENT_NOTICE_ERROR_MESSAGES.invalidInput);
    }

    const badDate = await notifyFixedAbsence(
      pg.db,
      { studentId, classSlotId: slotId, date: "2026-02-31" },
      noticeInstant(date, 48),
    );
    expect(badDate.ok).toBe(false);
    if (!badDate.ok) {
      expect(badDate.field).toBe("date");
      expect(badDate.error).toBe(STUDENT_NOTICE_ERROR_MESSAGES.invalidInput);
    }

    const pastDate = await notifyFixedAbsence(
      pg.db,
      { studentId, classSlotId: slotId, date: "2020-01-01" },
      new Date("2026-11-01T12:00:00Z"),
    );
    expect(pastDate.ok).toBe(false);
    if (!pastDate.ok) {
      expect(pastDate.error).toBe(STUDENT_NOTICE_ERROR_MESSAGES.started);
    }

    expect(await counts()).toEqual({
      bookings: 0,
      credits: 0,
      transactions: 0,
    });
    const [slot] = await pg.db
      .select()
      .from(classSlots)
      .where(eq(classSlots.id, slotId));
    expect(slot.status).toBe("ATIVA");
  });
});
