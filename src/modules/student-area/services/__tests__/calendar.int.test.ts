import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  classSessions,
  classTypes,
} from "../../../../db/schema";
import {
  clearTables,
  createStudents,
  createTestClass,
} from "../../../../test/fixtures";
import {
  PostgresTestInstance,
  startPostgres,
} from "../../../../test/postgres";
import { createBooking } from "../../../bookings/services/bookings";
import { createEnrollment, endEnrollment } from "../../../students/services/enrollments";
import {
  addDays,
  studioDateTimeToInstant,
  weekdayOf,
} from "../../../classes/domain/occurrences";
import { grantCredit } from "../../../credits/services/credits";
import { getStudentCalendar } from "../calendar";
import { bookMakeupAsStudent, cancelMakeupAsStudent } from "../makeups";
import { notifyFixedAbsence } from "../notice";

// ALU-81 a ALU-86: leitura do calendario do aluno.

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const ANCHOR = "2026-12-16";

describe("student calendar", () => {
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

  function at(day: string, time: string): Date {
    return studioDateTimeToInstant(day, time);
  }

  function endOfDay(day: string): Date {
    return new Date(at(day, "23:59:59").getTime() + 999);
  }

  async function createClass(
    weekday: number,
    startTime = "19:00:00",
    endTime = "20:00:00",
  ) {
    const created = await createTestClass(pg.db, {
      weekday,
      capacity: 8,
      startTime,
      endTime,
    });
    const [classType] = await pg.db
      .select({ name: classTypes.name })
      .from(classTypes)
      .where(eq(classTypes.id, created.classTypeId));
    return { ...created, classTypeName: classType.name };
  }

  async function grantCreditUntil(studentId: string, expiresAt: Date) {
    const generatedAt = new Date(expiresAt.getTime() - 10 * DAY_MS);
    const granted = await grantCredit(
      pg.db,
      {
        studentId,
        source: "CONCESSAO_MANUAL",
        reason: "Credito de teste",
        adminLabel: "testes",
        generatedAt,
        expiresAt,
      },
      generatedAt,
    );
    expect(granted.ok).toBe(true);
    if (!granted.ok) throw new Error(granted.error);
    return granted.value.credit;
  }

  it("lists only the student's classes with labels and chronological order", async () => {
    const now = at(ANCHOR, "12:00:00");
    const [studentId, otherStudentId] = await createStudents(pg.db, 2);

    // Fixa virtual: vinculo ativo sem reserva/aviso
    const fixedDate = addDays(ANCHOR, 2);
    const fixedSlot = await createClass(weekdayOf(fixedDate), "18:00:00", "19:00:00");
    const enrollment = await createEnrollment(
      pg.db,
      { studentId, classSlotId: fixedSlot.slotId, startDate: fixedDate },
      now,
    );
    expect(enrollment.ok).toBe(true);
    if (!enrollment.ok) return;
    const ended = await endEnrollment(
      pg.db,
      enrollment.value.id,
      { date: addDays(fixedDate, 1) },
      now,
    );
    expect(ended.ok).toBe(true);

    // Reposicao
    const makeupDate = addDays(ANCHOR, 4);
    const makeupSlot = await createClass(weekdayOf(makeupDate));
    const credit = await grantCreditUntil(studentId, endOfDay(addDays(makeupDate, 2)));
    const makeup = await bookMakeupAsStudent(
      pg.db,
      {
        studentId,
        classSlotId: makeupSlot.slotId,
        date: makeupDate,
        creditId: credit.id,
      },
      now,
    );
    expect(makeup.ok).toBe(true);

    // Avulsa
    const singleDate = addDays(ANCHOR, 3);
    const singleSlot = await createClass(weekdayOf(singleDate));
    const single = await createBooking(
      pg.db,
      {
        studentId,
        classSlotId: singleSlot.slotId,
        date: singleDate,
        type: "SINGLE",
        accessChannel: "STUDIO",
      },
      now,
    );
    expect(single.ok).toBe(true);

    // Experimental
    const experimentalDate = addDays(ANCHOR, 5);
    const experimentalSlot = await createClass(weekdayOf(experimentalDate));
    const experimental = await createBooking(
      pg.db,
      {
        studentId,
        classSlotId: experimentalSlot.slotId,
        date: experimentalDate,
        type: "EXPERIMENTAL",
      },
      now,
    );
    expect(experimental.ok).toBe(true);

    // Aula de outro aluno no mesmo periodo nao aparece
    const foreignDate = addDays(ANCHOR, 1);
    const foreignSlot = await createClass(weekdayOf(foreignDate));
    const foreign = await createBooking(
      pg.db,
      {
        studentId: otherStudentId,
        classSlotId: foreignSlot.slotId,
        date: foreignDate,
        type: "SINGLE",
        accessChannel: "STUDIO",
      },
      now,
    );
    expect(foreign.ok).toBe(true);

    const calendar = await getStudentCalendar(pg.db, studentId, now);

    expect(calendar.history).toEqual([]);
    expect(calendar.upcoming.map((entry) => entry.date)).toEqual([
      fixedDate,
      singleDate,
      makeupDate,
      experimentalDate,
    ]);
    expect(calendar.upcoming.map((entry) => entry.typeLabel)).toEqual([
      "Fixa",
      "Avulsa",
      "Reposição",
      "Experimental",
    ]);
    expect(calendar.upcoming.map((entry) => entry.statusLabel)).toEqual([
      "Agendada",
      "Agendada",
      "Agendada",
      "Agendada",
    ]);

    const [fixedEntry, singleEntry, makeupEntry, experimentalEntry] =
      calendar.upcoming;
    expect(fixedEntry).toMatchObject({
      bookingId: null,
      bookingType: "FIXED",
      date: fixedDate,
      startTime: "18:00:00",
      endTime: "19:00:00",
      classTypeName: fixedSlot.classTypeName,
      status: "AGENDADA",
    });
    expect(singleEntry).toMatchObject({
      bookingId: single.ok ? single.value.id : "",
      bookingType: "SINGLE",
      date: singleDate,
      startTime: "19:00:00",
      endTime: "20:00:00",
      classTypeName: singleSlot.classTypeName,
    });
    expect(makeupEntry).toMatchObject({
      bookingId: makeup.ok ? makeup.value.bookingId : "",
      bookingType: "MAKEUP",
      date: makeupDate,
      classTypeName: makeupSlot.classTypeName,
    });
    expect(experimentalEntry.bookingId).toBe(
      experimental.ok ? experimental.value.id : "",
    );
    expect(experimentalEntry.bookingType).toBe("EXPERIMENTAL");

    const foreignId = foreign.ok ? foreign.value.id : "";
    expect(
      calendar.upcoming.some((entry) => entry.bookingId === foreignId),
    ).toBe(false);
    expect(calendar.upcoming.every((entry) => entry.date !== foreignDate)).toBe(
      true,
    );
  });

  it("reflects notice booking and cancellation statuses on next render", async () => {
    const fixedDate = addDays(ANCHOR, 4);
    const readNow = at(addDays(fixedDate, -2), "20:00:00");
    const [studentId] = await createStudents(pg.db, 1);

    const fixedSlot = await createClass(weekdayOf(fixedDate));
    const enrollment = await createEnrollment(
      pg.db,
      { studentId, classSlotId: fixedSlot.slotId, startDate: fixedDate },
      readNow,
    );
    expect(enrollment.ok).toBe(true);

    const notice = await notifyFixedAbsence(
      pg.db,
      { studentId, classSlotId: fixedSlot.slotId, date: fixedDate },
      new Date(at(fixedDate, "19:00:00").getTime() - 48 * HOUR_MS),
    );
    expect(notice.ok).toBe(true);
    if (!notice.ok) return;
    expect(notice.value.status).toBe("CANCELADA");

    const afterNotice = await getStudentCalendar(pg.db, studentId, readNow);
    const fixedEntries = afterNotice.upcoming.filter(
      (entry) => entry.date === fixedDate,
    );
    expect(fixedEntries).toHaveLength(1);
    expect(fixedEntries[0]).toMatchObject({
      bookingId: notice.value.bookingId,
      bookingType: "FIXED",
      typeLabel: "Fixa",
      status: "CANCELADA",
      statusLabel: "Cancelada",
    });

    // Reposicao nova aparece agendada
    const makeupDate = addDays(ANCHOR, 5);
    const makeupSlot = await createClass(weekdayOf(makeupDate));
    const credit = await grantCreditUntil(studentId, endOfDay(addDays(makeupDate, 2)));
    const booked = await bookMakeupAsStudent(
      pg.db,
      {
        studentId,
        classSlotId: makeupSlot.slotId,
        date: makeupDate,
        creditId: credit.id,
      },
      readNow,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    const afterBook = await getStudentCalendar(pg.db, studentId, readNow);
    const bookedEntry = afterBook.upcoming.find(
      (entry) => entry.bookingId === booked.value.bookingId,
    );
    expect(bookedEntry).toMatchObject({
      bookingType: "MAKEUP",
      typeLabel: "Reposição",
      status: "AGENDADA",
      statusLabel: "Agendada",
    });

    // Cancelamento com >=24h atualiza o status na leitura seguinte
    const cancelNow = new Date(
      at(makeupDate, "19:00:00").getTime() - 48 * HOUR_MS,
    );
    const cancelled = await cancelMakeupAsStudent(
      pg.db,
      { studentId, bookingId: booked.value.bookingId },
      cancelNow,
    );
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) return;

    const afterCancel = await getStudentCalendar(pg.db, studentId, cancelNow);
    const cancelledEntry = afterCancel.upcoming.find(
      (entry) => entry.bookingId === booked.value.bookingId,
    );
    expect(cancelledEntry).toMatchObject({
      bookingType: "MAKEUP",
      typeLabel: "Reposição",
      status: "CANCELADA",
      statusLabel: "Cancelada",
    });
    // O aviso registrado continua visivel na mesma leitura
    expect(
      afterCancel.upcoming.find(
        (entry) => entry.bookingId === notice.value.bookingId,
      )?.status,
    ).toBe("CANCELADA");
  });

  it("shows past classes without absence or cancellation as presence", async () => {
    const now = at(ANCHOR, "12:00:00");
    const [studentId] = await createStudents(pg.db, 1);
    const slot = await createClass(weekdayOf(ANCHOR));

    const enrollment = await createEnrollment(
      pg.db,
      {
        studentId,
        classSlotId: slot.slotId,
        startDate: addDays(ANCHOR, -28),
      },
      now,
    );
    expect(enrollment.ok).toBe(true);

    const calendar = await getStudentCalendar(pg.db, studentId, now);

    expect(calendar.upcoming.map((entry) => entry.date)).toContain(ANCHOR);
    expect(calendar.history.map((entry) => entry.date)).toEqual([
      addDays(ANCHOR, -7),
      addDays(ANCHOR, -14),
      addDays(ANCHOR, -21),
      addDays(ANCHOR, -28),
    ]);
    for (const entry of calendar.history) {
      expect(entry).toMatchObject({
        bookingId: null,
        bookingType: "FIXED",
        typeLabel: "Fixa",
        status: "PRESENCA",
        statusLabel: "Presença",
        startTime: "19:00:00",
        endTime: "20:00:00",
        classTypeName: slot.classTypeName,
      });
    }
  });

  it("shows studio-cancelled classes as cancelled", async () => {
    const now = at(ANCHOR, "12:00:00");
    const [studentId] = await createStudents(pg.db, 1);

    // Ocorrencia de vinculo fixo cancelada pelo estudio (sem reserva)
    const fixedDate = addDays(ANCHOR, 3);
    const fixedSlot = await createClass(weekdayOf(fixedDate));
    const enrollment = await createEnrollment(
      pg.db,
      { studentId, classSlotId: fixedSlot.slotId, startDate: fixedDate },
      now,
    );
    expect(enrollment.ok).toBe(true);
    await pg.db
      .update(classSessions)
      .set({ status: "CANCELADA", updatedAt: now })
      .where(
        and(
          eq(classSessions.classSlotId, fixedSlot.slotId),
          eq(classSessions.sessionDate, fixedDate),
        ),
      );

    // Reserva ativa numa ocorrencia que o estudio cancelou depois
    const bookedDate = addDays(ANCHOR, 4);
    const bookedSlot = await createClass(weekdayOf(bookedDate));
    const booking = await createBooking(
      pg.db,
      {
        studentId,
        classSlotId: bookedSlot.slotId,
        date: bookedDate,
        type: "SINGLE",
        accessChannel: "STUDIO",
      },
      now,
    );
    expect(booking.ok).toBe(true);
    await pg.db
      .update(classSessions)
      .set({ status: "CANCELADA", updatedAt: now })
      .where(
        and(
          eq(classSessions.classSlotId, bookedSlot.slotId),
          eq(classSessions.sessionDate, bookedDate),
        ),
      );

    const calendar = await getStudentCalendar(pg.db, studentId, now);
    const fixedEntry = calendar.upcoming.find(
      (entry) => entry.date === fixedDate,
    );
    const bookedEntry = calendar.upcoming.find(
      (entry) => entry.bookingId === (booking.ok ? booking.value.id : ""),
    );

    expect(fixedEntry).toMatchObject({
      bookingId: null,
      bookingType: "FIXED",
      status: "CANCELADA",
      statusLabel: "Cancelada",
    });
    expect(bookedEntry).toMatchObject({
      bookingType: "SINGLE",
      typeLabel: "Avulsa",
      status: "CANCELADA",
      statusLabel: "Cancelada",
    });
  });

  it("returns at most 20 past classes newest first", async () => {
    const now = at(ANCHOR, "12:00:00");
    const [studentId] = await createStudents(pg.db, 1);
    const slot = await createClass(weekdayOf(ANCHOR));

    // 25 semanas de vinculo geram 25 ocorrencias passadas; so as 20 ultimas
    const enrollment = await createEnrollment(
      pg.db,
      {
        studentId,
        classSlotId: slot.slotId,
        startDate: addDays(ANCHOR, -25 * 7),
      },
      now,
    );
    expect(enrollment.ok).toBe(true);

    const calendar = await getStudentCalendar(pg.db, studentId, now);

    const expectedHistory = Array.from({ length: 20 }, (_, index) =>
      addDays(ANCHOR, -7 * (index + 1)),
    );
    expect(calendar.history).toHaveLength(20);
    expect(calendar.history.map((entry) => entry.date)).toEqual(
      expectedHistory,
    );
    expect(calendar.history.map((entry) => entry.status)).toEqual(
      Array(20).fill("PRESENCA"),
    );
    expect(
      calendar.history.some((entry) => entry.date === addDays(ANCHOR, -21 * 7)),
    ).toBe(false);

    // Janela futura: so os proximos 60 dias sao materializados
    expect(calendar.upcoming.map((entry) => entry.date)).toEqual(
      Array.from({ length: 9 }, (_, index) => addDays(ANCHOR, 7 * index)),
    );
    const storedSessions = await pg.db.select().from(classSessions);
    expect(storedSessions).toHaveLength(9);
    expect(
      storedSessions.every((session) => session.sessionDate <= addDays(ANCHOR, 60)),
    ).toBe(true);
  });

  it("returns empty lists when the student has no classes", async () => {
    const now = at(ANCHOR, "12:00:00");
    const [studentId] = await createStudents(pg.db, 1);

    const calendar = await getStudentCalendar(pg.db, studentId, now);
    expect(calendar).toEqual({ upcoming: [], history: [] });
  });
});
