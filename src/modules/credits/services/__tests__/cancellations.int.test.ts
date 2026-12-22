import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  bookings,
  classSessions,
  creditTransactions,
  credits,
  fixedEnrollments,
} from "../../../../db/schema";
import {
  createStudents,
  createTestClass,
  clearTables,
} from "../../../../test/fixtures";
import { PostgresTestInstance, startPostgres } from "../../../../test/postgres";
import {
  addDays,
  nextOccurrence,
  todayInStudio,
} from "../../../classes/domain/occurrences";
import {
  absenceCreditExpiresAt,
  hoursUntilOccurrence,
} from "../../domain/credit-rules";
import { listStudentCredits } from "../credits";
import { createEnrollment } from "../../../students/services/enrollments";
import { getOccurrenceComposition } from "../../../bookings/services/composition";
import { materializeSession } from "../../../bookings/services/sessions";
import { bookMakeupByAdmin } from "../makeups";
import {
  listStudentAttendanceHistory,
  registerNonAttendance,
  withdrawNonAttendance,
} from "../cancellations";

// Aviso de nao comparecimento do aluno fixo (CRD-01 a CRD-08, CRD-10).

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const START_TIME = "19:00:00";

describe("non attendance", () => {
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

  /** Ocorrecia de uma turma de terca, na proxima data do calendario. */
  async function setupOccurrence(): Promise<{
    slotId: string;
    sessionId: string;
    date: string;
    studentId: string;
    enrollmentId: string;
  }> {
    const { slotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
      startTime: START_TIME,
      endTime: "20:00:00",
    });
    const date = nextOccurrence({ weekday: 3 }, today);
    const materialized = await materializeSession(pg.db, {
      classSlotId: slotId,
      date,
    });
    expect(materialized.ok).toBe(true);
    const [student] = await createStudents(pg.db, 1);
    // O aviso e do aluno fixo da turma (CRD-01, CRD-45)
    const enrollment = await createEnrollment(pg.db, {
      studentId: student,
      classSlotId: slotId,
      startDate: date,
    });
    expect(enrollment.ok).toBe(true);
    return {
      slotId,
      sessionId: materialized.ok ? materialized.value.id : "",
      date,
      studentId: student,
      enrollmentId: enrollment.ok ? enrollment.value.id : "",
    };
  }

  /** Instante do aviso: `hoursBefore` horas antes do inicio da aula. */
  function noticeInstant(date: string, hoursBefore: number): Date {
    const reference = new Date("2026-11-01T12:00:00Z");
    const toStart = hoursUntilOccurrence(date, START_TIME, reference);
    const start = new Date(
      reference.getTime() + Math.round(toStart * HOUR_MS),
    );
    return new Date(start.getTime() - hoursBefore * HOUR_MS);
  }

  it("creates the occurrence record and releases the spot", async () => {
    const { slotId, sessionId, date, studentId } = await setupOccurrence();

    // O aluno tinha uma reserva fixa ativa na ocorrencia
    await pg.db.insert(bookings).values({
      studentId,
      classSessionId: sessionId,
      bookingType: "FIXED",
      status: "ATIVA",
    });

    const before = await getOccurrenceComposition(pg.db, {
      classSlotId: slotId,
      sessionId,
      date,
      capacity: 8,
    });
    expect(before.fixedCount).toBe(1);
    expect(before.availableSpots).toBe(7);

    const now = noticeInstant(date, 48);
    const result = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      now,
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.booking.bookingType).toBe("FIXED");
      expect(result.value.booking.status).toBe("CANCELADA");
      expect(result.value.booking.cancelledBy).toBe("ALUNO");
      expect(result.value.booking.cancelledAt?.toISOString()).toBe(
        now.toISOString(),
      );
    }

    // A vaga do aluno voltou
    const after = await getOccurrenceComposition(pg.db, {
      classSlotId: slotId,
      sessionId,
      date,
      capacity: 8,
    });
    expect(after.fixedCount).toBe(0);
    expect(after.total).toBe(0);
    expect(after.availableSpots).toBe(8);
  });

  it("records the cancellation when the notice is 24 hours or more", async () => {
    const { sessionId, date, studentId } = await setupOccurrence();

    const result = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      noticeInstant(date, 48),
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.status).toBe("CANCELADA");
      expect(result.value.noticeHours).toBe(48);
    }

    const stored = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.classSessionId, sessionId));
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe("CANCELADA");
    expect(stored[0].bookingType).toBe("FIXED");
  });

  it("records the absence when the notice is under 24 hours", async () => {
    const { sessionId, date, studentId } = await setupOccurrence();

    const result = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      noticeInstant(date, 5),
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.status).toBe("FALTA");
    }

    const stored = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.classSessionId, sessionId));
    expect(stored).toHaveLength(1);
    expect(stored[0].status).toBe("FALTA");
  });

  it("grants a credit when the notice is 24 hours or more", async () => {
    const { sessionId, date, studentId } = await setupOccurrence();

    const now = noticeInstant(date, 48);
    const result = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      now,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const credit = result.value.credit;
    expect(credit).not.toBeNull();
    if (!credit) return;

    expect(credit.studentId).toBe(studentId);
    expect(credit.source).toBe("CANCELAMENTO_AULA_FIXA");
    expect(credit.status).toBe("DISPONIVEL");
    expect(credit.sourceBookingId).toBe(result.value.booking.id);
    expect(credit.sourceSessionId).toBe(sessionId);
    expect(credit.generatedAt.toISOString()).toBe(now.toISOString());
    // O vencimento ancora na aula perdida, nao no aviso (AD-047)
    expect(credit.expiresAt.toISOString()).toBe(
      absenceCreditExpiresAt(date).toISOString(),
    );

    const stored = await pg.db.select().from(credits);
    expect(stored).toHaveLength(1);
  });

  it("anchors the absence credit to the missed class date", async () => {
    const { sessionId, date, studentId } = await setupOccurrence();

    // Aviso dado 40 dias antes da aula
    const now = noticeInstant(date, 40 * 24);
    const result = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      now,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const credit = result.value.credit;
    expect(credit).not.toBeNull();
    if (!credit) return;

    // O vencimento e o fim do 30o dia apos a aula, e nao 30 dias apos o aviso
    expect(credit.expiresAt.toISOString()).toBe(
      absenceCreditExpiresAt(date).toISOString(),
    );
    expect(credit.expiresAt.getTime()).toBeGreaterThan(
      credit.generatedAt.getTime() + 30 * DAY_MS,
    );
  });

  it("keeps the expiry of an existing absence credit", async () => {
    const { sessionId, date, studentId } = await setupOccurrence();

    // Um credito de aviso gravado antes desta correcao, com o vencimento dele
    const originalExpiry = new Date("2026-01-31T02:59:59.999Z");
    const [old] = await pg.db
      .insert(credits)
      .values({
        studentId,
        source: "CANCELAMENTO_AULA_FIXA",
        generatedAt: new Date("2026-01-01T12:00:00Z"),
        expiresAt: originalExpiry,
        status: "DISPONIVEL",
        adminLabel: "teste",
      })
      .returning();

    const result = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      noticeInstant(date, 48),
    );
    expect(result.ok).toBe(true);

    // O aviso novo nao recalcula o vencimento do credito antigo (AVC-06)
    const [storedOld] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, old.id));
    expect(storedOld.expiresAt.toISOString()).toBe(
      originalExpiry.toISOString(),
    );

    // A leitura que a grade e a elegibilidade usam tambem devolve o vencimento
    // original: a regra nova nao e recalculada na saida do banco.
    const listed = await listStudentCredits(pg.db, studentId);
    const listedOld = listed.find((item) => item.id === old.id);
    expect(listedOld?.expiresAt.toISOString()).toBe(
      originalExpiry.toISOString(),
    );
  });

  it("keeps the absence credit available before the class", async () => {
    const { sessionId, date, studentId } = await setupOccurrence();

    const now = noticeInstant(date, 40 * 24);
    const result = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      now,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const credit = result.value.credit;
    expect(credit).not.toBeNull();
    if (!credit) return;

    // Uma leitura 24h antes da aula ainda ve o credito DISPONIVEL
    const listed = await listStudentCredits(
      pg.db,
      studentId,
      noticeInstant(date, 24),
    );
    const found = listed.find((item) => item.id === credit.id);
    expect(found?.status).toBe("DISPONIVEL");
    expect(found?.expiresAt.toISOString()).toBe(
      absenceCreditExpiresAt(date).toISOString(),
    );
  });

  it("grants a credit at exactly 24 hours", async () => {
    const { sessionId, date, studentId } = await setupOccurrence();

    const now = noticeInstant(date, 24);
    const result = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      now,
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.noticeHours).toBe(24);
      expect(result.value.status).toBe("CANCELADA");
      expect(result.value.credit).not.toBeNull();
      expect(result.value.credit?.source).toBe("CANCELAMENTO_AULA_FIXA");
    }
  });

  it("grants no credit at 23 hours 59 minutes", async () => {
    const { sessionId, date, studentId } = await setupOccurrence();

    // 23h59 antes do inicio: um minuto a menos de antecedencia
    const now = new Date(noticeInstant(date, 24).getTime() + 60 * 1000);
    const result = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      now,
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.status).toBe("FALTA");
      expect(result.value.credit).toBeNull();
      expect(result.value.noticeHours).toBeLessThan(24);
    }

    const stored = await pg.db.select().from(credits);
    expect(stored).toHaveLength(0);
  });

  it("refuses a second notice for the same occurrence", async () => {
    const { sessionId, date, studentId } = await setupOccurrence();

    const first = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      noticeInstant(date, 48),
    );
    expect(first.ok).toBe(true);

    const second = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      noticeInstant(date, 48),
    );
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error).toContain("ja existe registro");
    }

    // Sem credito novo e sem historico duplicado
    const storedCredits = await pg.db.select().from(credits);
    expect(storedCredits).toHaveLength(1);
    const storedBookings = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.classSessionId, sessionId));
    expect(storedBookings).toHaveLength(1);
    const history = await listStudentAttendanceHistory(pg.db, studentId);
    expect(history).toHaveLength(1);
  });

  it("keeps the fixed enrollment active for the next occurrences", async () => {
    const { slotId, sessionId, date, studentId, enrollmentId } =
      await setupOccurrence();

    const result = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      noticeInstant(date, 48),
    );
    expect(result.ok).toBe(true);

    // O vinculo fixo continua ativo
    const [stored] = await pg.db
      .select()
      .from(fixedEnrollments)
      .where(eq(fixedEnrollments.id, enrollmentId));
    expect(stored.status).toBe("ATIVA");
    expect(stored.startDate).toBe(date);
    expect(stored.endDate).toBeNull();

    // Na proxima ocorrencia o aluno segue contando como fixo (CRD-08)
    const nextDate = nextOccurrence({ weekday: 3 }, addDays(date, 1));
    const nextSession = await materializeSession(pg.db, {
      classSlotId: slotId,
      date: nextDate,
    });
    expect(nextSession.ok).toBe(true);

    const composition = await getOccurrenceComposition(pg.db, {
      classSlotId: slotId,
      sessionId: nextSession.ok ? nextSession.value.id : "",
      date: nextDate,
      capacity: 8,
    });
    expect(composition.fixedCount).toBe(1);
    expect(composition.availableSpots).toBe(7);
  });

  it("records the notice in the student history", async () => {
    const { sessionId, date, studentId } = await setupOccurrence();

    const now = noticeInstant(date, 48);
    const result = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      now,
    );
    expect(result.ok).toBe(true);

    const history = await listStudentAttendanceHistory(pg.db, studentId);
    expect(history).toHaveLength(1);
    const entry = history[0];
    expect(entry.classSessionId).toBe(sessionId);
    expect(entry.sessionDate).toBe(date);
    expect(entry.startTime).toBe(START_TIME);
    expect(entry.status).toBe("CANCELADA");
    expect(entry.noticeHours).toBe(48);
    expect(entry.cancelledBy).toBe("ALUNO");
    expect(entry.cancelledAt?.toISOString()).toBe(now.toISOString());
    expect(entry.createdAt.toISOString()).toBe(now.toISOString());
  });

  it("refuses the notice when the student is not a fixed student", async () => {
    const { sessionId, date } = await setupOccurrence();
    // Um aluno sem vinculo fixo na turma nao tem aula fixa a cancelar
    const [outsider] = await createStudents(pg.db, 1);

    const result = await registerNonAttendance(
      pg.db,
      { studentId: outsider, classSessionId: sessionId },
      noticeInstant(date, 48),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.field).toBe("studentId");
      expect(result.error).toContain("nao e horario fixo");
    }

    // Nada foi gravado: sem reserva de aviso e sem credito
    const storedBookings = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.classSessionId, sessionId));
    expect(storedBookings).toHaveLength(0);
    const storedCredits = await pg.db.select().from(credits);
    expect(storedCredits).toHaveLength(0);
  });

  it("refuses the notice when the occurrence was cancelled by the studio", async () => {
    const { sessionId, date, studentId } = await setupOccurrence();

    // O estudio cancelou a ocorrencia antes do aviso do aluno
    await pg.db
      .update(classSessions)
      .set({ status: "CANCELADA", updatedAt: new Date() })
      .where(eq(classSessions.id, sessionId));

    const result = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      noticeInstant(date, 48),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("ocorrencia cancelada");
    }

    const storedCredits = await pg.db.select().from(credits);
    expect(storedCredits).toHaveLength(0);
  });

  it("refuses the notice when the occurrence is in the past", async () => {
    const { slotId, date } = await setupOccurrence();
    const pastDate = addDays(date, -7);

    // A ocorrencia passada existe no banco (aula que ja aconteceu)
    const [session] = await pg.db
      .insert(classSessions)
      .values({
        classSlotId: slotId,
        sessionDate: pastDate,
        status: "AGENDADA",
      })
      .returning();
    const [student] = await createStudents(pg.db, 1);
    const enrollment = await createEnrollment(pg.db, {
      studentId: student,
      classSlotId: slotId,
      startDate: pastDate,
    });
    expect(enrollment.ok).toBe(true);

    const result = await registerNonAttendance(
      pg.db,
      { studentId: student, classSessionId: session.id },
      new Date(),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("passado");
    }

    const storedCredits = await pg.db.select().from(credits);
    expect(storedCredits).toHaveLength(0);
  });

  it("withdraws a notice with an available credit", async () => {
    const { slotId, sessionId, date, studentId } = await setupOccurrence();
    const now = noticeInstant(date, 48);
    const registered = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      now,
    );
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;
    expect(registered.value.credit).not.toBeNull();

    const withdrawn = await withdrawNonAttendance(
      pg.db,
      { bookingId: registered.value.booking.id },
      now,
    );

    expect(withdrawn.ok).toBe(true);
    if (withdrawn.ok) {
      expect(withdrawn.value.studentId).toBe(studentId);
      expect(withdrawn.value.classSessionId).toBe(sessionId);
      expect(withdrawn.value.removedCredit).toBe(true);
    }

    // O aviso, o credito e as transacoes sairam
    expect(await pg.db.select().from(bookings)).toHaveLength(0);
    expect(await pg.db.select().from(credits)).toHaveLength(0);
    expect(await pg.db.select().from(creditTransactions)).toHaveLength(0);

    // O aluno volta a ocupar a vaga pelo vinculo fixo (AD-008)
    const composition = await getOccurrenceComposition(pg.db, {
      classSlotId: slotId,
      sessionId,
      date,
      capacity: 8,
    });
    expect(composition.fixedCount).toBe(1);
    expect(composition.availableSpots).toBe(7);

    // Um credito cancelado manualmente tambem sai junto com o aviso (AVC-07)
    const second = await setupOccurrence();
    const secondNow = noticeInstant(second.date, 48);
    const secondRegistered = await registerNonAttendance(
      pg.db,
      { studentId: second.studentId, classSessionId: second.sessionId },
      secondNow,
    );
    expect(secondRegistered.ok).toBe(true);
    if (!secondRegistered.ok) return;
    const cancelledCredit = secondRegistered.value.credit;
    expect(cancelledCredit).not.toBeNull();
    if (!cancelledCredit) return;
    await pg.db
      .update(credits)
      .set({ status: "CANCELADO" })
      .where(eq(credits.id, cancelledCredit.id));

    const cancelled = await withdrawNonAttendance(
      pg.db,
      { bookingId: secondRegistered.value.booking.id },
      secondNow,
    );
    expect(cancelled.ok).toBe(true);
    if (cancelled.ok) expect(cancelled.value.removedCredit).toBe(true);

    const [goneCredit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, cancelledCredit.id));
    expect(goneCredit).toBeUndefined();
    expect(await pg.db.select().from(bookings)).toHaveLength(0);
    expect(await pg.db.select().from(creditTransactions)).toHaveLength(0);

    const secondComposition = await getOccurrenceComposition(pg.db, {
      classSlotId: second.slotId,
      sessionId: second.sessionId,
      date: second.date,
      capacity: 8,
    });
    expect(secondComposition.fixedCount).toBe(1);
    expect(secondComposition.availableSpots).toBe(7);
  });

  it("withdraws an absence without a credit", async () => {
    const { slotId, sessionId, date, studentId } = await setupOccurrence();
    const now = noticeInstant(date, 5);
    const registered = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      now,
    );
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;
    expect(registered.value.status).toBe("FALTA");
    expect(registered.value.credit).toBeNull();

    const withdrawn = await withdrawNonAttendance(
      pg.db,
      { bookingId: registered.value.booking.id },
      now,
    );

    expect(withdrawn.ok).toBe(true);
    if (withdrawn.ok) expect(withdrawn.value.removedCredit).toBe(false);
    expect(await pg.db.select().from(bookings)).toHaveLength(0);
    expect(await pg.db.select().from(credits)).toHaveLength(0);

    const composition = await getOccurrenceComposition(pg.db, {
      classSlotId: slotId,
      sessionId,
      date,
      capacity: 8,
    });
    expect(composition.fixedCount).toBe(1);
    expect(composition.availableSpots).toBe(7);

    // Sem vinculo que cubra mais a data, o aviso sai mas o aluno nao volta (AVC-08)
    const second = await setupOccurrence();
    const secondNow = noticeInstant(second.date, 5);
    const secondRegistered = await registerNonAttendance(
      pg.db,
      { studentId: second.studentId, classSessionId: second.sessionId },
      secondNow,
    );
    expect(secondRegistered.ok).toBe(true);
    if (!secondRegistered.ok) return;
    expect(secondRegistered.value.credit).toBeNull();

    // O vinculo termina na propria data da aula: nao cobre mais a ocorrencia
    await pg.db
      .update(fixedEnrollments)
      .set({ endDate: second.date })
      .where(eq(fixedEnrollments.id, second.enrollmentId));

    const secondWithdrawn = await withdrawNonAttendance(
      pg.db,
      { bookingId: secondRegistered.value.booking.id },
      secondNow,
    );
    expect(secondWithdrawn.ok).toBe(true);

    const secondComposition = await getOccurrenceComposition(pg.db, {
      classSlotId: second.slotId,
      sessionId: second.sessionId,
      date: second.date,
      capacity: 8,
    });
    expect(secondComposition.fixedCount).toBe(0);
    expect(secondComposition.availableSpots).toBe(8);
  });

  it("refuses to withdraw a reserved or used credit", async () => {
    const { date, studentId, sessionId } = await setupOccurrence();
    const now = noticeInstant(date, 48);
    const registered = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      now,
    );
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;
    const credit = registered.value.credit;
    expect(credit).not.toBeNull();
    if (!credit) return;

    // Uma reposicao reserva o credito
    const { slotId: targetSlotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
      startTime: START_TIME,
      endTime: "20:00:00",
    });
    const booked = await bookMakeupByAdmin(
      pg.db,
      { studentId, classSlotId: targetSlotId, date, creditId: credit.id },
      now,
    );
    expect(booked.ok).toBe(true);

    const reserved = await withdrawNonAttendance(
      pg.db,
      { bookingId: registered.value.booking.id },
      noticeInstant(date, 47),
    );
    expect(reserved.ok).toBe(false);
    if (!reserved.ok) {
      expect(reserved.field).toBe("creditId");
      expect(reserved.error).toContain("reservado");
    }

    // Nada mudou: aviso, credito e reposicao intactos
    const [notice] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, registered.value.booking.id));
    expect(notice.status).toBe("CANCELADA");
    const [storedCredit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, credit.id));
    expect(storedCredit.status).toBe("RESERVADO");
    expect(storedCredit.usedBookingId).toBe(booked.ok ? booked.value.id : null);

    // O status UTILIZADO tambem recusa a retirada
    await pg.db
      .update(credits)
      .set({ status: "UTILIZADO" })
      .where(eq(credits.id, credit.id));
    const used = await withdrawNonAttendance(
      pg.db,
      { bookingId: registered.value.booking.id },
      noticeInstant(date, 47),
    );
    expect(used.ok).toBe(false);
    if (!used.ok) expect(used.error).toContain("utilizado");
  });

  it("refuses to withdraw after the class starts", async () => {
    const { sessionId, date, studentId } = await setupOccurrence();
    const registered = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      noticeInstant(date, 48),
    );
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;

    // No exato instante do inicio da aula a retirada ja e recusada
    const started = await withdrawNonAttendance(
      pg.db,
      { bookingId: registered.value.booking.id },
      noticeInstant(date, 0),
    );
    expect(started.ok).toBe(false);
    if (!started.ok) {
      expect(started.field).toBe("classSessionId");
      expect(started.error).toContain("comecou");
    }

    expect(await pg.db.select().from(bookings)).toHaveLength(1);
    expect(await pg.db.select().from(credits)).toHaveLength(1);
  });

  it("refuses to withdraw a studio cancellation or a non-notice", async () => {
    const { sessionId, date, studentId } = await setupOccurrence();
    const registered = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      noticeInstant(date, 48),
    );
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;

    // O estudio cancelou a ocorrencia depois do aviso
    await pg.db
      .update(classSessions)
      .set({ status: "CANCELADA", updatedAt: new Date() })
      .where(eq(classSessions.id, sessionId));
    const studio = await withdrawNonAttendance(
      pg.db,
      { bookingId: registered.value.booking.id },
      noticeInstant(date, 48),
    );
    expect(studio.ok).toBe(false);
    if (!studio.ok) {
      expect(studio.field).toBe("classSessionId");
      expect(studio.error).toContain("cancelada");
    }
    expect(await pg.db.select().from(bookings)).toHaveLength(1);
    expect(await pg.db.select().from(credits)).toHaveLength(1);

    // Um registro que nao e aviso do aluno tambem e recusado
    const second = await setupOccurrence();
    const [active] = await pg.db
      .insert(bookings)
      .values({
        studentId: second.studentId,
        classSessionId: second.sessionId,
        bookingType: "FIXED",
        status: "ATIVA",
      })
      .returning();
    const nonNotice = await withdrawNonAttendance(
      pg.db,
      { bookingId: active.id },
      noticeInstant(second.date, 48),
    );
    expect(nonNotice.ok).toBe(false);
    if (!nonNotice.ok) {
      expect(nonNotice.field).toBe("bookingId");
      expect(nonNotice.error).toContain("nao e um aviso");
    }
    const [stored] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, active.id));
    expect(stored.status).toBe("ATIVA");
  });

  it("keeps the notice and credit intact when the withdrawal is refused", async () => {
    const { sessionId, date, studentId } = await setupOccurrence();
    const registered = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      noticeInstant(date, 48),
    );
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;

    const transactionsBefore = await pg.db.select().from(creditTransactions);
    const refused = await withdrawNonAttendance(
      pg.db,
      { bookingId: registered.value.booking.id },
      noticeInstant(date, 0),
    );
    expect(refused.ok).toBe(false);

    // A recusa nao apaga nem altera nada (AVC-14)
    const transactionsAfter = await pg.db.select().from(creditTransactions);
    expect(transactionsAfter.map((row) => row.id)).toEqual(
      transactionsBefore.map((row) => row.id),
    );
    const [notice] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, registered.value.booking.id));
    expect(notice.status).toBe("CANCELADA");
    const [credit] = await pg.db.select().from(credits);
    expect(credit.status).toBe("DISPONIVEL");

    // Duas retiradas simultaneas: o FOR UPDATE dentro da transacao deixa
    // exatamente uma concluir e a outra recusar por nao achar o registro
    // (AVC-14); o perdedor nao recria nem deixa sobras.
    const second = await setupOccurrence();
    const secondNow = noticeInstant(second.date, 48);
    const secondRegistered = await registerNonAttendance(
      pg.db,
      { studentId: second.studentId, classSessionId: second.sessionId },
      secondNow,
    );
    expect(secondRegistered.ok).toBe(true);
    if (!secondRegistered.ok) return;
    const secondCreditId = secondRegistered.value.credit?.id;
    expect(secondCreditId).toBeTruthy();

    const attempts = await Promise.all([
      withdrawNonAttendance(
        pg.db,
        { bookingId: secondRegistered.value.booking.id },
        secondNow,
      ),
      withdrawNonAttendance(
        pg.db,
        { bookingId: secondRegistered.value.booking.id },
        secondNow,
      ),
    ]);
    expect(attempts.filter((attempt) => attempt.ok)).toHaveLength(1);
    const failures = attempts.filter((attempt) => !attempt.ok);
    expect(failures).toHaveLength(1);
    const failure = failures[0];
    if (!failure.ok) expect(failure.error).toContain("nao encontrado");

    expect(
      await pg.db
        .select()
        .from(bookings)
        .where(eq(bookings.studentId, second.studentId)),
    ).toHaveLength(0);
    expect(
      await pg.db
        .select()
        .from(credits)
        .where(eq(credits.studentId, second.studentId)),
    ).toHaveLength(0);
    expect(
      await pg.db
        .select()
        .from(creditTransactions)
        .where(eq(creditTransactions.creditId, secondCreditId ?? "")),
    ).toHaveLength(0);
  });

  it("grants a new credit when the notice is registered again after a withdrawal", async () => {
    const { sessionId, date, studentId } = await setupOccurrence();
    const now = noticeInstant(date, 48);
    const first = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      now,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const firstCreditId = first.value.credit?.id;
    expect(firstCreditId).toBeTruthy();

    const withdrawn = await withdrawNonAttendance(
      pg.db,
      { bookingId: first.value.booking.id },
      now,
    );
    expect(withdrawn.ok).toBe(true);

    // O novo aviso gera um novo credito, porque o anterior foi apagado
    const again = await registerNonAttendance(
      pg.db,
      { studentId, classSessionId: sessionId },
      now,
    );
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.value.credit).not.toBeNull();
    expect(again.value.credit?.id).not.toBe(firstCreditId);
    expect(again.value.credit?.status).toBe("DISPONIVEL");

    expect(await pg.db.select().from(credits)).toHaveLength(1);
    expect(await pg.db.select().from(bookings)).toHaveLength(1);
  });

  it("accepts only one concurrent fixed notice with one credit", async () => {
    const { slotId, sessionId, date, studentId } = await setupOccurrence();
    const now = noticeInstant(date, 48);

    const attempts = await Promise.all([
      registerNonAttendance(
        pg.db,
        { studentId, classSessionId: sessionId },
        now,
      ),
      registerNonAttendance(
        pg.db,
        { studentId, classSessionId: sessionId },
        now,
      ),
    ]);

    // O lock da ocorrencia serializa os avisos: somente um confirma o aviso
    // e o segundo e recusado como duplicidade, sem segundo credito (ALU-52)
    expect(attempts.filter((attempt) => attempt.ok)).toHaveLength(1);
    const failures = attempts.filter((attempt) => !attempt.ok);
    expect(failures).toHaveLength(1);
    const failure = failures[0];
    if (!failure.ok) expect(failure.error).toContain("ja existe registro");

    const storedBookings = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.classSessionId, sessionId));
    expect(storedBookings).toHaveLength(1);
    expect(storedBookings[0].status).toBe("CANCELADA");
    expect(storedBookings[0].bookingType).toBe("FIXED");

    const storedCredits = await pg.db.select().from(credits);
    expect(storedCredits).toHaveLength(1);
    expect(storedCredits[0].status).toBe("DISPONIVEL");
    expect(storedCredits[0].source).toBe("CANCELAMENTO_AULA_FIXA");
    const storedTransactions = await pg.db
      .select()
      .from(creditTransactions);
    expect(storedTransactions).toHaveLength(1);

    // A vaga foi liberada uma unica vez
    const composition = await getOccurrenceComposition(pg.db, {
      classSlotId: slotId,
      sessionId,
      date,
      capacity: 8,
    });
    expect(composition.fixedCount).toBe(0);
    expect(composition.availableSpots).toBe(8);
  });
});
