import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  bookings,
  classSessions,
  classSlots,
  credits,
  experimentals,
  experimentalReschedules,
  holidays,
  studioClosures,
} from "../../../../db/schema";
import {
  createExperimental,
  createStudents,
  createTestClass,
  clearTables,
  grantTestCredit,
} from "../../../../test/fixtures";
import {
  PostgresTestInstance,
  startPostgres,
} from "../../../../test/postgres";
import { todayInStudio, nextOccurrence } from "../../../classes/domain/occurrences";
import { createEnrollment, endEnrollment } from "../../../students/services/enrollments";
import { updateSlot } from "../../../classes/services/classes";
import { createBooking } from "../bookings";
import { materializeSession } from "../sessions";

describe("sessions", () => {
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

  it("creates on the first query and re-queries without duplicating", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const date = nextOccurrence({ weekday: 3 }, today);

    const first = await materializeSession(pg.db, { classSlotId: slotId, date });
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.value.status).toBe("AGENDADA");
      expect(first.value.sessionDate).toBe(date);
      expect(first.value.classSlotId).toBe(slotId);
    }

    const second = await materializeSession(pg.db, { classSlotId: slotId, date });
    expect(second.ok).toBe(true);
    if (second.ok && first.ok) {
      expect(second.value.id).toBe(first.value.id);
    }

    const created = await pg.db
      .select()
      .from(classSessions)
      .where(eq(classSessions.classSlotId, slotId));
    expect(created).toHaveLength(1);
  });

  it("a holiday blocks the occurrence", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const date = nextOccurrence({ weekday: 3 }, today);
    await pg.db.insert(holidays).values({ date, name: "Feriado Teste" });

    const result = await materializeSession(pg.db, { classSlotId: slotId, date });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.status).toBe("BLOQUEADA");
    }

    const [row] = await pg.db.select().from(classSessions);
    expect(row?.status).toBe("BLOQUEADA");
  });

  it("a closure blocks the occurrence within the inclusive range", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const date = nextOccurrence({ weekday: 3 }, today);
    await pg.db.insert(studioClosures).values({
      startDate: date, // extremo inicial incluso
      endDate: daysAfter(date, 8),
      reason: "Recesso Teste",
    });

    const result = await materializeSession(pg.db, { classSlotId: slotId, date });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.status).toBe("BLOQUEADA");
    }
  });

  it("rejects materializing a past date", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });

    const result = await materializeSession(pg.db, {
      classSlotId: slotId,
      date: "2024-01-02", // terca no passado
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("data passada");
      expect(result.field).toBe("date");
    }

    const created = await pg.db.select().from(classSessions);
    expect(created).toHaveLength(0);
  });

  it("an inactive class does not generate new occurrences", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const date = nextOccurrence({ weekday: 3 }, today);
    await pg.db
      .update(classSlots)
      .set({ status: "INATIVA" })
      .where(eq(classSlots.id, slotId));

    const result = await materializeSession(pg.db, { classSlotId: slotId, date });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("inativa");
    }
    const created = await pg.db.select().from(classSessions);
    expect(created).toHaveLength(0);
  });

  it("refuses materializing a date outside the class weekday", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const date = nextOccurrence({ weekday: 4 }, today); // quarta numa turma de terca

    const result = await materializeSession(pg.db, { classSlotId: slotId, date });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("dia da semana");
      expect(result.field).toBe("date");
    }
    const created = await pg.db.select().from(classSessions);
    expect(created).toHaveLength(0);
  });

  it("grants one credit per fixed student per cancelled future occurrence on a schedule edit", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const students = await createStudents(pg.db, 4);

    // Oito ocorrencias futuras da grade antiga
    const dates: string[] = [];
    let current = nextOccurrence({ weekday: 3 }, today);
    for (let i = 0; i < 8; i++) {
      dates.push(current);
      const materialized = await materializeSession(pg.db, {
        classSlotId: slotId,
        date: current,
      });
      expect(materialized.ok).toBe(true);
      current = daysAfter(current, 7);
    }

    // Quatro alunos fixos da turma
    for (const studentId of students) {
      const enrollment = await createEnrollment(pg.db, {
        studentId,
        classSlotId: slotId,
        startDate: dates[0],
      });
      expect(enrollment.ok).toBe(true);
    }

    // Uma reserva ativa na primeira ocorrencia futura
    const [visitor] = await createStudents(pg.db, 1);
    const booking = await createBooking(pg.db, {
      studentId: visitor,
      classSlotId: slotId,
      date: dates[0],
      type: "MAKEUP",
      creditId: await grantTestCredit(pg.db, visitor),
    });
    expect(booking.ok).toBe(true);

    // Editar o dia da turma cancela as ocorrencias futuras antigas
    const edited = await updateSlot(pg.db, slotId, {
      weekday: 4,
      startTime: "07:00:00",
      endTime: "08:00:00",
    });
    expect(edited.ok).toBe(true);

    // Nenhuma ocorrencia futura antiga sobrevive
    const oldSessions = await pg.db
      .select()
      .from(classSessions)
      .where(eq(classSessions.classSlotId, slotId));
    expect(oldSessions).toHaveLength(8);
    expect(oldSessions.every((row) => row.status === "CANCELADA")).toBe(true);

    // Oito ocorrencias x quatro fixos = 32 creditos do estudio
    const stored = await pg.db.select().from(credits);
    const studioCredits = stored.filter(
      (row) => row.source === "CANCELAMENTO_ESTUDIO",
    );
    expect(studioCredits).toHaveLength(32);
    expect(studioCredits.every((row) => row.status === "DISPONIVEL")).toBe(true);

    for (const studentId of students) {
      const own = studioCredits.filter((row) => row.studentId === studentId);
      expect(own).toHaveLength(8);
      // Um credito por ocorrencia cancelada
      expect(new Set(own.map((row) => row.sourceSessionId)).size).toBe(8);
    }

    // A reserva ativa da ocorrencia cancelada tambem e cancelada e o credito
    // da reposicao volta a DISPONIVEL (AD-013, AD-020)
    const storedBookings = await pg.db.select().from(bookings);
    expect(storedBookings).toHaveLength(1);
    expect(storedBookings[0].status).toBe("CANCELADA");
    expect(storedBookings[0].cancelledBy).toBe("ESTUDIO");

    const makeupCredit = stored.find(
      (row) => row.source !== "CANCELAMENTO_ESTUDIO",
    );
    expect(makeupCredit?.status).toBe("DISPONIVEL");
  });

  it("schedule edit deletes the empty future occurrence of the old schedule", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const day = nextOccurrence({ weekday: 3 }, today);
    const nextDay = daysAfter(day, 7);
    for (const date of [day, nextDay]) {
      const materialized = await materializeSession(pg.db, {
        classSlotId: slotId,
        date,
      });
      expect(materialized.ok).toBe(true);
    }

    const edited = await updateSlot(pg.db, slotId, { weekday: 4 });
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;

    // Sem nenhum vinculo, a ocorrencia cancelada nao vira residuo: e apagada
    const rows = await pg.db
      .select()
      .from(classSessions)
      .where(eq(classSessions.classSlotId, slotId));
    expect(rows).toHaveLength(0);
    expect(edited.value.scheduleEdit?.removedOccurrences).toBe(2);
    expect(edited.value.scheduleEdit?.cancelledOccurrences).toBe(0);
  });

  it("schedule edit keeps the old occurrence that has a booking", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const [student] = await createStudents(pg.db, 1);
    const day = nextOccurrence({ weekday: 3 }, today);
    const materialized = await materializeSession(pg.db, {
      classSlotId: slotId,
      date: day,
    });
    expect(materialized.ok).toBe(true);
    if (!materialized.ok) return;
    const booking = await createBooking(pg.db, {
      studentId: student,
      classSlotId: slotId,
      date: day,
      type: "MAKEUP",
      creditId: await grantTestCredit(pg.db, student),
    });
    expect(booking.ok).toBe(true);

    const edited = await updateSlot(pg.db, slotId, { weekday: 4 });
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;

    // A ocorrencia com reserva e historico: continua CANCELADA, nao e apagada
    const [session] = await pg.db
      .select()
      .from(classSessions)
      .where(eq(classSessions.classSlotId, slotId));
    expect(session.id).toBe(materialized.value.id);
    expect(session.status).toBe("CANCELADA");
    const [storedBooking] = await pg.db.select().from(bookings);
    expect(storedBooking.status).toBe("CANCELADA");
    expect(edited.value.scheduleEdit?.removedOccurrences).toBe(0);
    expect(edited.value.scheduleEdit?.cancelledOccurrences).toBe(1);
  });

  it("schedule edit keeps the old occurrence that has a studio credit", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const students = await createStudents(pg.db, 2);
    const day = nextOccurrence({ weekday: 3 }, today);
    for (const student of students) {
      const fixed = await createEnrollment(pg.db, {
        studentId: student,
        classSlotId: slotId,
        startDate: day,
      });
      expect(fixed.ok).toBe(true);
    }
    const materialized = await materializeSession(pg.db, {
      classSlotId: slotId,
      date: day,
    });
    expect(materialized.ok).toBe(true);

    const edited = await updateSlot(pg.db, slotId, { weekday: 4 });
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;

    // O credito do estudio preso a ocorrencia e historico: a sessao fica
    const [session] = await pg.db
      .select()
      .from(classSessions)
      .where(eq(classSessions.classSlotId, slotId));
    expect(session.status).toBe("CANCELADA");
    const studioCredits = (await pg.db.select().from(credits)).filter(
      (row) => row.source === "CANCELAMENTO_ESTUDIO",
    );
    expect(studioCredits).toHaveLength(2);
    expect(studioCredits.every((row) => row.sourceSessionId === session.id)).toBe(
      true,
    );
    expect(edited.value.scheduleEdit?.removedOccurrences).toBe(0);
    expect(edited.value.scheduleEdit?.cancelledOccurrences).toBe(1);
  });

  it("schedule edit keeps the old occurrence of an approved experimental", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const day = nextOccurrence({ weekday: 3 }, today);
    const materialized = await materializeSession(pg.db, {
      classSlotId: slotId,
      date: day,
    });
    expect(materialized.ok).toBe(true);
    if (!materialized.ok) return;
    const experimental = await createExperimental(pg.db, {
      classSessionId: materialized.value.id,
      status: "APROVADA",
      approvedAt: new Date(),
    });

    const edited = await updateSlot(pg.db, slotId, { weekday: 4 });
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;

    const [session] = await pg.db
      .select()
      .from(classSessions)
      .where(eq(classSessions.classSlotId, slotId));
    expect(session.status).toBe("CANCELADA");
    const [stored] = await pg.db.select().from(experimentals);
    expect(stored.id).toBe(experimental.id);
    expect(stored.classSessionId).toBe(session.id);
    expect(edited.value.scheduleEdit?.removedOccurrences).toBe(0);
  });

  it("schedule edit keeps the old occurrence referenced by a reschedule", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const day = nextOccurrence({ weekday: 3 }, today);
    const nextDay = daysAfter(day, 7);
    const from = await materializeSession(pg.db, { classSlotId: slotId, date: day });
    const to = await materializeSession(pg.db, {
      classSlotId: slotId,
      date: nextDay,
    });
    expect(from.ok).toBe(true);
    expect(to.ok).toBe(true);
    if (!from.ok || !to.ok) return;
    const experimental = await createExperimental(pg.db, {
      classSessionId: to.value.id,
      status: "APROVADA",
      approvedAt: new Date(),
    });
    await pg.db.insert(experimentalReschedules).values({
      experimentalId: experimental.id,
      fromSessionId: from.value.id,
      toSessionId: to.value.id,
      reason: "teste",
    });

    const edited = await updateSlot(pg.db, slotId, { weekday: 4 });
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;

    // As duas sessoes citadas pelo reagendamento continuam no banco
    const rows = await pg.db
      .select()
      .from(classSessions)
      .where(eq(classSessions.classSlotId, slotId));
    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.status === "CANCELADA")).toBe(true);
    expect(await pg.db.select().from(experimentalReschedules)).toHaveLength(1);
    expect(edited.value.scheduleEdit?.removedOccurrences).toBe(0);
  });

  it("schedule edit cleaning never deletes bookings, credits, experimentals or reschedules", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const [student] = await createStudents(pg.db, 1);
    const fixedStudents = await createStudents(pg.db, 1);
    const day = nextOccurrence({ weekday: 3 }, today);
    const withBooking = day;
    const withCredit = daysAfter(day, 7);
    const withExperimental = daysAfter(day, 14);
    const withReschedule = daysAfter(day, 21);
    const empty = daysAfter(day, 28);
    const dates = [withBooking, withCredit, withExperimental, withReschedule, empty];
    for (const date of dates) {
      const materialized = await materializeSession(pg.db, {
        classSlotId: slotId,
        date,
      });
      expect(materialized.ok).toBe(true);
    }
    const booking = await createBooking(pg.db, {
      studentId: student,
      classSlotId: slotId,
      date: withBooking,
      type: "MAKEUP",
      creditId: await grantTestCredit(pg.db, student),
    });
    expect(booking.ok).toBe(true);
    const enrollment = await createEnrollment(pg.db, {
      studentId: fixedStudents[0],
      classSlotId: slotId,
      startDate: withCredit,
    });
    expect(enrollment.ok).toBe(true);
    expect(
      (await endEnrollment(pg.db, enrollment.value.id, {
        date: withExperimental,
      })).ok,
    ).toBe(true);
    const experimentalSessions = await pg.db
      .select()
      .from(classSessions)
      .where(eq(classSessions.classSlotId, slotId));
    const experimentalSession = experimentalSessions.find(
      (row) => row.sessionDate === withExperimental,
    );
    const rescheduleFrom = experimentalSessions.find(
      (row) => row.sessionDate === withReschedule,
    );
    if (!experimentalSession || !rescheduleFrom) {
      throw new Error("ocorrencias do cenario nao materializadas");
    }
    const experimental = await createExperimental(pg.db, {
      classSessionId: experimentalSession.id,
      status: "APROVADA",
      approvedAt: new Date(),
    });
    await pg.db.insert(experimentalReschedules).values({
      experimentalId: experimental.id,
      fromSessionId: rescheduleFrom.id,
      toSessionId: experimentalSession.id,
      reason: "teste",
    });

    const edited = await updateSlot(pg.db, slotId, { weekday: 4 });
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;

    expect(await pg.db.select().from(bookings)).toHaveLength(1);
    expect(await pg.db.select().from(experimentals)).toHaveLength(1);
    expect(await pg.db.select().from(experimentalReschedules)).toHaveLength(1);
    expect(
      (await pg.db.select().from(credits)).filter(
        (row) => row.source === "CANCELAMENTO_ESTUDIO",
      ),
    ).toHaveLength(1);
    const remaining = await pg.db
      .select()
      .from(classSessions)
      .where(eq(classSessions.classSlotId, slotId));
    expect(
      remaining.map((row) => row.sessionDate).sort(),
    ).toEqual(
      [withBooking, withCredit, withExperimental, withReschedule].sort(),
    );
    expect(edited.value.scheduleEdit?.removedOccurrences).toBe(1);
  });

  it("schedule edit never deletes a past occurrence of the old schedule", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const pastCancelled = daysAfter(today, -7);
    const pastScheduled = daysAfter(today, -14);
    await pg.db.insert(classSessions).values([
      {
        classSlotId: slotId,
        sessionDate: pastCancelled,
        status: "CANCELADA",
      },
      {
        classSlotId: slotId,
        sessionDate: pastScheduled,
        status: "AGENDADA",
      },
    ]);

    const edited = await updateSlot(pg.db, slotId, { weekday: 4 });
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;

    const rows = await pg.db
      .select()
      .from(classSessions)
      .where(eq(classSessions.classSlotId, slotId));
    expect(rows.map((row) => row.sessionDate).sort()).toEqual(
      [pastCancelled, pastScheduled].sort(),
    );
    expect(edited.value.scheduleEdit?.removedOccurrences).toBe(0);
    expect(edited.value.scheduleEdit?.cancelledOccurrences).toBe(0);
  });

  it("schedule edit deletes the empty blocked occurrence without studio credits", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const day = nextOccurrence({ weekday: 3 }, today);
    await pg.db.insert(holidays).values({ date: day, name: "Feriado Teste" });
    const materialized = await materializeSession(pg.db, {
      classSlotId: slotId,
      date: day,
    });
    expect(materialized.ok).toBe(true);
    if (materialized.ok) expect(materialized.value.status).toBe("BLOQUEADA");

    const edited = await updateSlot(pg.db, slotId, { weekday: 4 });
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;

    const rows = await pg.db
      .select()
      .from(classSessions)
      .where(eq(classSessions.classSlotId, slotId));
    expect(rows).toHaveLength(0);
    expect(await pg.db.select().from(credits)).toHaveLength(0);
    expect(edited.value.scheduleEdit?.removedOccurrences).toBe(1);
    expect(edited.value.scheduleEdit?.grantedCredits).toBe(0);
  });

  it("schedule edit keeps a cancelled occurrence from a previous edit", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const day = nextOccurrence({ weekday: 3 }, today);
    const previous = await materializeSession(pg.db, {
      classSlotId: slotId,
      date: day,
    });
    expect(previous.ok).toBe(true);
    if (!previous.ok) return;
    await pg.db
      .update(classSessions)
      .set({ status: "CANCELADA" })
      .where(eq(classSessions.id, previous.value.id));

    const edited = await updateSlot(pg.db, slotId, { weekday: 4 });
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;

    // O residuo de uma edicao anterior nao entra na limpeza desta edicao
    const [session] = await pg.db
      .select()
      .from(classSessions)
      .where(eq(classSessions.classSlotId, slotId));
    expect(session.id).toBe(previous.value.id);
    expect(session.status).toBe("CANCELADA");
    expect(edited.value.scheduleEdit?.removedOccurrences).toBe(0);
  });
});

/** Soma dias de calendario sobre uma data "YYYY-MM-DD" (meio-dia UTC). */
function daysAfter(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
