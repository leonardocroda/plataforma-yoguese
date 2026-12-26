import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { classTypes, students } from "../../../../db/schema";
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
import { cancelFutureSessions } from "../../../bookings/services/sessions";
import {
  addDays,
  occurrenceDates,
  studioDateTimeToInstant,
  todayInStudio,
  weekdayOf,
} from "../../../classes/domain/occurrences";
import { blockClassSlotDate } from "../../../classes/services/blocks";
import { grantCredit } from "../../../credits/services/credits";
import {
  createEnrollment,
  endEnrollment,
} from "../../../students/services/enrollments";
import {
  getStudentCalendarAgenda,
  type DbClient,
} from "../calendar";
import {
  bookMakeupAsStudent,
  cancelMakeupAsStudent,
} from "../makeups";
import { notifyFixedAbsence } from "../notice";
import {
  noticeRegisteredMessage,
  occupancyDuckProps,
  resolveStudentCalendarParams,
} from "../../domain/calendar";

// ALUV-17 a ALUV-28 e ALUV-59 a ALUV-75: leitura completa da agenda do aluno.

const DAY_MS = 24 * 60 * 60 * 1000;
const ANCHOR = "2026-12-16";

describe("student calendar agenda", () => {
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
    capacity = 8,
  ) {
    const created = await createTestClass(pg.db, {
      weekday,
      capacity,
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

  function windowOf(view: "dia" | "semana" | "mes", date: string, from: string, to: string) {
    return { view, date, from, to };
  }

  it("merges studio occurrences and every own booking and fixed enrollment by slot and date without duplicates", async () => {
    const weekFrom = "2026-12-14";
    const weekTo = "2026-12-20";
    const now = at(weekFrom, "06:00:00");
    const [studentId, otherStudentId] = await createStudents(pg.db, 2);
    const [ownRow] = await pg.db
      .select({ name: students.name })
      .from(students)
      .where(eq(students.id, studentId));
    const [otherRow] = await pg.db
      .select({ name: students.name })
      .from(students)
      .where(eq(students.id, otherStudentId));

    // Fixa virtual por vinculo ativo.
    const fixedDate = "2026-12-16";
    const fixedSlot = await createClass(weekdayOf(fixedDate), "08:00:00", "09:00:00");
    expect(
      (
        await createEnrollment(
          pg.db,
          { studentId, classSlotId: fixedSlot.slotId, startDate: fixedDate },
          now,
        )
      ).ok,
    ).toBe(true);

    // Mesa com vinculo fixo E reserva ativa no mesmo slot/data: um unico card
    // proprio, com precedencia da reserva ativa nao fixa.
    const makeupDate = "2026-12-17";
    const makeupSlot = await createClass(weekdayOf(makeupDate), "10:00:00", "11:00:00");
    const credit = await grantCreditUntil(studentId, endOfDay("2026-12-21"));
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
    expect(
      (
        await createEnrollment(
          pg.db,
          { studentId, classSlotId: makeupSlot.slotId, startDate: makeupDate },
          now,
        )
      ).ok,
    ).toBe(true);

    const singleDate = "2026-12-18";
    const singleSlot = await createClass(weekdayOf(singleDate), "11:00:00", "12:00:00");
    expect(
      (
        await createBooking(
          pg.db,
          {
            studentId,
            classSlotId: singleSlot.slotId,
            date: singleDate,
            type: "SINGLE",
            accessChannel: "STUDIO",
          },
          now,
        )
      ).ok,
    ).toBe(true);

    const experimentalDate = "2026-12-19";
    const experimentalSlot = await createClass(
      weekdayOf(experimentalDate),
      "12:00:00",
      "13:00:00",
    );
    expect(
      (
        await createBooking(
          pg.db,
          {
            studentId,
            classSlotId: experimentalSlot.slotId,
            date: experimentalDate,
            type: "EXPERIMENTAL",
          },
          now,
        )
      ).ok,
    ).toBe(true);

    const fixedBookingDate = "2026-12-20";
    const fixedBookingSlot = await createClass(
      weekdayOf(fixedBookingDate),
      "16:00:00",
      "17:00:00",
    );
    expect(
      (
        await createBooking(
          pg.db,
          {
            studentId,
            classSlotId: fixedBookingSlot.slotId,
            date: fixedBookingDate,
            type: "FIXED",
          },
          now,
        )
      ).ok,
    ).toBe(true);

    const foreignSlot = await createClass(
      weekdayOf(fixedBookingDate),
      "16:30:00",
      "17:30:00",
    );
    expect(
      (
        await createBooking(
          pg.db,
          {
            studentId: otherStudentId,
            classSlotId: foreignSlot.slotId,
            date: fixedBookingDate,
            type: "SINGLE",
            accessChannel: "STUDIO",
          },
          now,
        )
      ).ok,
    ).toBe(true);

    const emptyStudioSlot = await createClass(
      weekdayOf(fixedDate),
      "18:00:00",
      "19:00:00",
    );

    const agenda = await getStudentCalendarAgenda(
      pg.db,
      studentId,
      windowOf("semana", ANCHOR, weekFrom, weekTo),
      now,
    );
    expect(agenda.window).toEqual(windowOf("semana", ANCHOR, weekFrom, weekTo));
    expect(agenda.days.map((day) => day.date)).toEqual([
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
      "2026-12-20",
    ]);

    const flat = agenda.days.flatMap((day) => day.occurrences);
    expect(flat).toHaveLength(7);
    expect(new Set(flat.map((occurrence) => occurrence.key)).size).toBe(7);
    expect(
      new Set(flat.map((occurrence) => `${occurrence.classSlotId}|${occurrence.date}`))
        .size,
    ).toBe(7);

    const sortedKeys = [...flat]
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) ||
          a.startTime.localeCompare(b.startTime) ||
          a.key.localeCompare(b.key),
      )
      .map((occurrence) => occurrence.key);
    expect(flat.map((occurrence) => occurrence.key)).toEqual(sortedKeys);

    const bySlot = new Map(flat.map((occurrence) => [occurrence.classSlotId, occurrence]));
    expect(bySlot.get(fixedSlot.slotId)).toMatchObject({
      own: true,
      ownTypeLabel: "Fixa",
      status: "AGENDADA",
      statusLabel: "Agendada",
    });
    const mergedMakeup = flat.filter(
      (occurrence) =>
        occurrence.classSlotId === makeupSlot.slotId &&
        occurrence.date === makeupDate,
    );
    expect(mergedMakeup).toHaveLength(1);
    expect(mergedMakeup[0]).toMatchObject({
      own: true,
      ownTypeLabel: "Reposição",
      status: "AGENDADA",
      statusLabel: "Agendada",
    });
    expect(bySlot.get(singleSlot.slotId)).toMatchObject({
      own: true,
      ownTypeLabel: "Avulsa",
    });
    expect(bySlot.get(experimentalSlot.slotId)).toMatchObject({
      own: true,
      ownTypeLabel: "Experimental",
    });
    expect(bySlot.get(fixedBookingSlot.slotId)).toMatchObject({
      own: true,
      ownTypeLabel: "Fixa",
    });

    const foreign = bySlot.get(foreignSlot.slotId);
    expect(foreign).toMatchObject({
      own: false,
      ownTypeLabel: null,
      status: "AGENDADA",
      statusLabel: null,
      occupancy: {
        fixedCount: 0,
        makeupCount: 0,
        experimentalCount: 0,
        singleCount: 1,
        availableSpots: 7,
        capacity: 8,
        ownType: null,
      },
    });
    expect(bySlot.get(emptyStudioSlot.slotId)).toMatchObject({
      own: false,
      status: "AGENDADA",
      statusLabel: null,
    });

    // A propria ocupacao nao e contada duas vezes: o agregado tem 1 fixo e o
    // aluno e retirado do balde para virar o patinho destacado.
    const mergedProps = occupancyDuckProps(mergedMakeup[0].occupancy);
    expect(mergedProps.own).toBe(true);
    expect(mergedProps.fixed).toBe(0);
    expect(mergedProps.label).toBe("7 vagas livres de 8");

    const serialized = JSON.stringify(agenda);
    expect(serialized).not.toContain(ownRow.name);
    expect(serialized).not.toContain(otherRow.name);
    expect(serialized).not.toMatch(
      /"(participants|fixedStudents|activeBookings|notices|studentId|studentName)"/,
    );
  });

  it("reaches far windows without a twenty-class cutoff and ends enrollments cleanly", async () => {
    const studentId = (await createStudents(pg.db, 1))[0];
    const createNow = at("2026-01-01", "06:00:00");

    const activeStart = "2026-01-05";
    const activeSlot = await createClass(
      weekdayOf(activeStart),
      "19:00:00",
      "20:00:00",
    );
    const activeEnrollment = await createEnrollment(
      pg.db,
      { studentId, classSlotId: activeSlot.slotId, startDate: activeStart },
      createNow,
    );
    expect(activeEnrollment.ok).toBe(true);

    const endedStart = "2026-01-06";
    const endedSlot = await createClass(
      weekdayOf(endedStart),
      "18:00:00",
      "19:00:00",
    );
    const endedEnrollment = await createEnrollment(
      pg.db,
      { studentId, classSlotId: endedSlot.slotId, startDate: endedStart },
      createNow,
    );
    expect(endedEnrollment.ok).toBe(true);
    if (!endedEnrollment.ok) return;
    expect(
      (
        await endEnrollment(
          pg.db,
          endedEnrollment.value.id,
          { date: "2026-01-20" },
          at("2026-01-10", "10:00:00"),
        )
      ).ok,
    ).toBe(true);

    const readNow = at(ANCHOR, "06:00:00");
    const wideWindow = windowOf(
      "mes",
      "2026-07-01",
      "2026-01-01",
      "2026-07-31",
    );
    const wide = await getStudentCalendarAgenda(
      pg.db,
      studentId,
      wideWindow,
      readNow,
    );
    const wideOccurrences = wide.days.flatMap((day) => day.occurrences);
    const activeDates = wideOccurrences
      .filter((occurrence) => occurrence.classSlotId === activeSlot.slotId)
      .map((occurrence) => occurrence.date);
    const expectedActiveDates = occurrenceDates(
      { weekday: weekdayOf(activeStart) },
      "2026-01-01",
      "2026-07-31",
    );
    expect(expectedActiveDates.length).toBeGreaterThan(20);
    expect(activeDates).toEqual(expectedActiveDates);
    expect(
      wideOccurrences
        .filter((occurrence) => occurrence.classSlotId === activeSlot.slotId)
        .every(
          (occurrence) =>
            occurrence.own &&
            occurrence.ownTypeLabel === "Fixa" &&
            occurrence.status === "PRESENCA" &&
            occurrence.statusLabel === "Presença",
        ),
    ).toBe(true);

    const endedDates = wideOccurrences
      .filter((occurrence) => occurrence.classSlotId === endedSlot.slotId)
      .map((occurrence) => occurrence.date);
    expect(endedDates).toEqual(["2026-01-06", "2026-01-13"]);

    const futureWindow = windowOf(
      "mes",
      "2027-01-15",
      "2027-01-01",
      "2027-01-31",
    );
    const future = await getStudentCalendarAgenda(
      pg.db,
      studentId,
      futureWindow,
      readNow,
    );
    const futureOccurrences = future.days.flatMap((day) => day.occurrences);
    expect(
      futureOccurrences.some(
        (occurrence) => occurrence.classSlotId === endedSlot.slotId && occurrence.own,
      ),
    ).toBe(false);
    expect(
      futureOccurrences.filter(
        (occurrence) => occurrence.classSlotId === activeSlot.slotId,
      ),
    ).toHaveLength(
      occurrenceDates(
        { weekday: weekdayOf(activeStart) },
        "2027-01-01",
        "2027-01-31",
      ).length,
    );
  });

  it("aggregates occupancy without double counting the student's own duck", async () => {
    const targetDate = "2026-12-18";
    const now = at(ANCHOR, "06:00:00");
    const [studentId, otherA, otherB, otherC] = await createStudents(
      pg.db,
      4,
    );
    const slot = await createClass(
      weekdayOf(targetDate),
      "19:00:00",
      "20:00:00",
      5,
    );

    for (const fixedStudent of [studentId, otherA, otherB]) {
      expect(
        (
          await createEnrollment(
            pg.db,
            { studentId: fixedStudent, classSlotId: slot.slotId, startDate: targetDate },
            now,
          )
        ).ok,
      ).toBe(true);
    }
    expect(
      (
        await createBooking(
          pg.db,
          {
            studentId: otherC,
            classSlotId: slot.slotId,
            date: targetDate,
            type: "SINGLE",
            accessChannel: "STUDIO",
          },
          now,
        )
      ).ok,
    ).toBe(true);

    const agenda = await getStudentCalendarAgenda(
      pg.db,
      studentId,
      windowOf("dia", targetDate, targetDate, targetDate),
      now,
    );
    const occurrence = agenda.days[0].occurrences[0];
    expect(occurrence.own).toBe(true);
    expect(occurrence.occupancy).toEqual({
      fixedCount: 3,
      makeupCount: 0,
      experimentalCount: 0,
      singleCount: 1,
      availableSpots: 1,
      capacity: 5,
      ownType: "FIXED",
    });

    const duckProps = occupancyDuckProps(occurrence.occupancy);
    expect(duckProps).toMatchObject({
      fixed: 2,
      makeup: 0,
      experimental: 0,
      single: 1,
      own: true,
      capacity: 5,
      label: "1 vaga livre de 5",
    });
    expect(
      duckProps.fixed +
        duckProps.makeup +
        duckProps.experimental +
        duckProps.single +
        (duckProps.own ? 1 : 0),
    ).toBe(4);
  });

  it("represents historical fixed presence when the inactive enrollment is no longer in active counts", async () => {
    const historyDate = "2026-01-05";
    const studentId = (await createStudents(pg.db, 1))[0];
    const slot = await createClass(
      weekdayOf(historyDate),
      "19:00:00",
      "20:00:00",
      8,
    );
    const enrollment = await createEnrollment(
      pg.db,
      { studentId, classSlotId: slot.slotId, startDate: historyDate },
      at("2026-01-01", "06:00:00"),
    );
    expect(enrollment.ok).toBe(true);
    if (!enrollment.ok) return;
    expect(
      (await endEnrollment(pg.db, enrollment.value.id, {}, at("2026-01-08", "10:00:00")))
        .ok,
    ).toBe(true);

    const agenda = await getStudentCalendarAgenda(
      pg.db,
      studentId,
      windowOf("dia", historyDate, historyDate, historyDate),
      at(ANCHOR, "06:00:00"),
    );
    const occurrence = agenda.days[0].occurrences.find(
      (candidate) => candidate.classSlotId === slot.slotId,
    );
    expect(occurrence).toMatchObject({
      own: true,
      ownTypeLabel: "Fixa",
      status: "PRESENCA",
      statusLabel: "Presença",
      occupancy: {
        fixedCount: 1,
        makeupCount: 0,
        experimentalCount: 0,
        singleCount: 0,
        availableSpots: 7,
        capacity: 8,
        ownType: "FIXED",
      },
    });
    if (!occurrence) return;
    const duckProps = occupancyDuckProps(occurrence.occupancy);
    expect(duckProps).toMatchObject({
      fixed: 0,
      own: true,
      label: "7 vagas livres de 8",
    });
  });

  it("computes notice states, cancellation ownership and booking options from existing rules", async () => {
    const windowFrom = "2026-12-14";
    const windowTo = "2026-12-27";
    const now = at(ANCHOR, "06:00:00");
    const [studentId, otherStudentId] = await createStudents(pg.db, 2);

    // Fixa futura elegivel para aviso. Outra turma no mesmo dia nao vira
    // opcao de agendamento porque o aluno ja tem aula ativa na data.
    const eligibleFixedDate = "2026-12-17";
    const eligibleFixedSlot = await createClass(
      weekdayOf(eligibleFixedDate),
      "19:00:00",
      "20:00:00",
    );
    expect(
      (
        await createEnrollment(
          pg.db,
          {
            studentId,
            classSlotId: eligibleFixedSlot.slotId,
            startDate: eligibleFixedDate,
          },
          now,
        )
      ).ok,
    ).toBe(true);
    const sameDayOpenSlot = await createClass(
      weekdayOf(eligibleFixedDate),
      "20:00:00",
      "21:00:00",
      4,
    );

    // Fixa com aviso ja registrado.
    const noticedDate = "2026-12-19";
    const noticedSlot = await createClass(
      weekdayOf(noticedDate),
      "19:00:00",
      "20:00:00",
      6,
    );
    expect(
      (
        await createEnrollment(
          pg.db,
          { studentId, classSlotId: noticedSlot.slotId, startDate: noticedDate },
          now,
        )
      ).ok,
    ).toBe(true);
    const notice = await notifyFixedAbsence(
      pg.db,
      { studentId, classSlotId: noticedSlot.slotId, date: noticedDate },
      now,
    );
    expect(notice.ok).toBe(true);
    if (!notice.ok) return;
    expect(notice.value.status).toBe("CANCELADA");

    // Aula extra MAKEUP ativa: pode cancelar.
    const makeupDate = "2026-12-18";
    const makeupSlot = await createClass(
      weekdayOf(makeupDate),
      "19:00:00",
      "20:00:00",
      6,
    );
    const firstCredit = await grantCreditUntil(
      studentId,
      endOfDay("2026-12-25"),
    );
    await grantCreditUntil(studentId, endOfDay("2026-12-25"));
    const booked = await bookMakeupAsStudent(
      pg.db,
      {
        studentId,
        classSlotId: makeupSlot.slotId,
        date: makeupDate,
        creditId: firstCredit.id,
      },
      now,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    // Aulas extras que nao sao MAKEUP nao oferecem cancelamento.
    const experimentalDate = "2026-12-22";
    const experimentalSlot = await createClass(
      weekdayOf(experimentalDate),
      "10:00:00",
      "11:00:00",
      6,
    );
    expect(
      (
        await createBooking(
          pg.db,
          {
            studentId,
            classSlotId: experimentalSlot.slotId,
            date: experimentalDate,
            type: "EXPERIMENTAL",
          },
          now,
        )
      ).ok,
    ).toBe(true);

    const singleDate = "2026-12-23";
    const singleSlot = await createClass(
      weekdayOf(singleDate),
      "11:00:00",
      "12:00:00",
      6,
    );
    expect(
      (
        await createBooking(
          pg.db,
          {
            studentId,
            classSlotId: singleSlot.slotId,
            date: singleDate,
            type: "SINGLE",
            accessChannel: "STUDIO",
          },
          now,
        )
      ).ok,
    ).toBe(true);

    // Turma aberta em dia sem aula do aluno vira opcao de agendamento.
    const openDate = "2026-12-20";
    const openSlot = await createClass(
      weekdayOf(openDate),
      "10:00:00",
      "11:00:00",
      4,
    );
    expect(
      (
        await createBooking(
          pg.db,
          {
            studentId: otherStudentId,
            classSlotId: openSlot.slotId,
            date: openDate,
            type: "SINGLE",
            accessChannel: "STUDIO",
          },
          now,
        )
      ).ok,
    ).toBe(true);

    const agenda = await getStudentCalendarAgenda(
      pg.db,
      studentId,
      windowOf("mes", ANCHOR, windowFrom, windowTo),
      now,
    );
    const days = new Map(agenda.days.map((day) => [day.date, day]));
    const find = (date: string, classSlotId: string) =>
      days
        .get(date)
        ?.occurrences.find((occurrence) => occurrence.classSlotId === classSlotId) ??
      null;

    const eligibleFixed = find(eligibleFixedDate, eligibleFixedSlot.slotId);
    expect(eligibleFixed).toMatchObject({
      own: true,
      ownTypeLabel: "Fixa",
      status: "AGENDADA",
      noticeState: "can-notice",
      notice: null,
      cancelMakeupBookingId: null,
      makeupOption: null,
    });
    expect(days.get(eligibleFixedDate)?.eligibleOptionCount).toBe(0);
    expect(find(eligibleFixedDate, sameDayOpenSlot.slotId)?.makeupOption).toBeNull();

    const noticed = find(noticedDate, noticedSlot.slotId);
    expect(noticed).toMatchObject({
      own: true,
      ownTypeLabel: "Fixa",
      status: "CANCELADA",
      statusLabel: null,
      noticeState: "registered",
      cancelMakeupBookingId: null,
      occupancy: {
        fixedCount: 0,
        availableSpots: 6,
        ownType: null,
      },
    });
    expect(noticed?.notice).toEqual({
      status: "CANCELADA",
      message: noticeRegisteredMessage("CANCELADA", noticedDate),
    });
    // O slot cancelado pelo proprio aviso volta a ter vaga pelo coletor
    // existente, entao a opcao elegivel fica anexada ao card.
    expect(noticed?.makeupOption).toMatchObject({
      availableSpots: 6,
      capacity: 6,
    });
    expect(typeof noticed?.makeupOption?.creditId).toBe("string");

    const makeup = find(makeupDate, makeupSlot.slotId);
    expect(makeup).toMatchObject({
      own: true,
      ownTypeLabel: "Reposição",
      status: "AGENDADA",
      noticeState: "none",
      cancelMakeupBookingId: booked.value.bookingId,
      makeupOption: null,
      occupancy: {
        makeupCount: 1,
        ownType: "MAKEUP",
      },
    });
    if (makeup) {
      expect(occupancyDuckProps(makeup.occupancy)).toMatchObject({
        makeup: 0,
        own: true,
      });
    }

    const experimental = find(experimentalDate, experimentalSlot.slotId);
    expect(experimental).toMatchObject({
      own: true,
      ownTypeLabel: "Experimental",
      cancelMakeupBookingId: null,
      occupancy: {
        experimentalCount: 1,
        ownType: "EXPERIMENTAL",
      },
    });
    const single = find(singleDate, singleSlot.slotId);
    expect(single).toMatchObject({
      own: true,
      ownTypeLabel: "Avulsa",
      cancelMakeupBookingId: null,
      occupancy: {
        singleCount: 1,
        ownType: "SINGLE",
      },
    });

    const open = find(openDate, openSlot.slotId);
    expect(open).toMatchObject({
      own: false,
      ownTypeLabel: null,
      status: "AGENDADA",
      statusLabel: null,
      cancelMakeupBookingId: null,
      occupancy: {
        singleCount: 1,
        availableSpots: 3,
        capacity: 4,
        ownType: null,
      },
    });
    expect(open?.makeupOption).toMatchObject({
      availableSpots: 3,
      capacity: 4,
    });
    expect(typeof open?.makeupOption?.creditId).toBe("string");
    expect(days.get(openDate)?.eligibleOptionCount).toBe(1);
  });

  it("reports blocked occurrences and filters studio-cancelled sessions", async () => {
    const realToday = todayInStudio();
    const targetDate = addDays(realToday, 21);
    const cancelDate = addDays(realToday, 22);
    const now = at(realToday, "06:00:00");
    const [studentId, otherStudentId] = await createStudents(pg.db, 2);

    const ownBlockedSlot = await createClass(
      weekdayOf(targetDate),
      "10:00:00",
      "11:00:00",
    );
    expect(
      (
        await createEnrollment(
          pg.db,
          { studentId, classSlotId: ownBlockedSlot.slotId, startDate: targetDate },
          now,
        )
      ).ok,
    ).toBe(true);
    const otherBlockedSlot = await createClass(
      weekdayOf(targetDate),
      "11:00:00",
      "12:00:00",
    );

    const ownCancelSlot = await createClass(
      weekdayOf(cancelDate),
      "12:00:00",
      "13:00:00",
    );
    const ownCredit = await grantCreditUntil(
      studentId,
      endOfDay(addDays(cancelDate, 2)),
    );
    const ownBooked = await bookMakeupAsStudent(
      pg.db,
      {
        studentId,
        classSlotId: ownCancelSlot.slotId,
        date: cancelDate,
        creditId: ownCredit.id,
      },
      now,
    );
    expect(ownBooked.ok).toBe(true);

    const otherCancelSlot = await createClass(
      weekdayOf(cancelDate),
      "13:00:00",
      "14:00:00",
    );
    expect(
      (
        await createBooking(
          pg.db,
          {
            studentId: otherStudentId,
            classSlotId: otherCancelSlot.slotId,
            date: cancelDate,
            type: "SINGLE",
            accessChannel: "STUDIO",
          },
          now,
        )
      ).ok,
    ).toBe(true);

    expect(
      (
        await blockClassSlotDate(
          pg.db,
          { classSlotId: ownBlockedSlot.slotId, date: targetDate },
          now,
        )
      ).ok,
    ).toBe(true);
    expect(
      (
        await blockClassSlotDate(
          pg.db,
          { classSlotId: otherBlockedSlot.slotId, date: targetDate },
          now,
        )
      ).ok,
    ).toBe(true);
    await cancelFutureSessions(
      pg.db,
      { classSlotId: ownCancelSlot.slotId, fromDate: cancelDate },
      now,
    );
    await cancelFutureSessions(
      pg.db,
      { classSlotId: otherCancelSlot.slotId, fromDate: cancelDate },
      now,
    );

    const agenda = await getStudentCalendarAgenda(
      pg.db,
      studentId,
      windowOf("semana", targetDate, targetDate, cancelDate),
      now,
    );
    const occurrences = agenda.days.flatMap((day) => day.occurrences);
    const bySlot = new Map(
      occurrences.map((occurrence) => [occurrence.classSlotId, occurrence]),
    );

    expect(bySlot.get(ownBlockedSlot.slotId)).toMatchObject({
      own: true,
      ownTypeLabel: "Fixa",
      status: "CANCELADA",
      statusLabel: "Bloqueada",
      noticeState: "none",
    });
    expect(bySlot.get(otherBlockedSlot.slotId)).toMatchObject({
      own: false,
      status: "BLOQUEADA",
      statusLabel: "Bloqueada",
    });
    // Sessoes canceladas pelo estudio saem da agenda e dos indicadores.
    expect(bySlot.get(ownCancelSlot.slotId)).toBeUndefined();
    expect(bySlot.get(otherCancelSlot.slotId)).toBeUndefined();
    const cancelDay = agenda.days.find((day) => day.date === cancelDate);
    expect(cancelDay).toMatchObject({
      occurrences: [],
      ownCount: 0,
      eligibleOptionCount: 0,
    });
  });

  it("propagates an occurrence read failure", async () => {
    const studentId = (await createStudents(pg.db, 1))[0];
    await expect(
      getStudentCalendarAgenda(
        pg.db,
        studentId,
        windowOf("semana", ANCHOR, "2026-12-20", "2026-12-14"),
        at(ANCHOR, "06:00:00"),
      ),
    ).rejects.toThrow();
  });

  async function expectFailureAfterDrop(
    table: string,
    column: string,
    studentId: string,
  ) {
    const sentinel = new Error("rollback");
    let caught: unknown = null;
    try {
      await pg.db.transaction(async (tx) => {
        await tx.execute(sql.raw(`ALTER TABLE ${table} DROP COLUMN ${column}`));
        try {
          await getStudentCalendarAgenda(
            tx as unknown as DbClient,
            studentId,
            windowOf("dia", ANCHOR, ANCHOR, ANCHOR),
            at(ANCHOR, "06:00:00"),
          );
        } catch (error) {
          caught = error;
        }
        throw sentinel;
      });
    } catch (error) {
      if (error !== sentinel) throw error;
    }
    expect(caught).toBeInstanceOf(Error);
  }

  it("propagates an own-data read failure", async () => {
    const studentId = (await createStudents(pg.db, 1))[0];
    await expectFailureAfterDrop(
      "fixed_enrollments",
      "updated_at",
      studentId,
    );
  });

  it("propagates a makeup-options read failure", async () => {
    const studentId = (await createStudents(pg.db, 1))[0];
    await expectFailureAfterDrop("credits", "generated_at", studentId);
  });

  describe("agenda unica do aluno", () => {
    it("filtra sessoes canceladas de todas as vistas", async () => {
      const realToday = todayInStudio();
      let cancelDate = addDays(realToday, 21);
      while (weekdayOf(cancelDate) !== 2) cancelDate = addDays(cancelDate, 1);
      // Mantem a semana do teste dentro de um unico mes para a vista Mes.
      while (cancelDate.slice(0, 7) !== addDays(cancelDate, 3).slice(0, 7)) {
        cancelDate = addDays(cancelDate, 7);
      }
      const blockedDate = addDays(cancelDate, 1);
      const activeDate = addDays(cancelDate, 2);
      const eligibleDate = addDays(cancelDate, 3);
      const now = at(realToday, "06:00:00");
      const [studentId, otherStudentId] = await createStudents(pg.db, 2);

      const cancelledSlot = await createClass(
        weekdayOf(cancelDate),
        "10:00:00",
        "11:00:00",
      );
      const otherCancelledSlot = await createClass(
        weekdayOf(cancelDate),
        "11:00:00",
        "12:00:00",
      );
      const blockedSlot = await createClass(
        weekdayOf(blockedDate),
        "11:00:00",
        "12:00:00",
      );
      const activeSlot = await createClass(
        weekdayOf(activeDate),
        "12:00:00",
        "13:00:00",
      );
      const eligibleSlot = await createClass(
        weekdayOf(eligibleDate),
        "09:00:00",
        "10:00:00",
      );

      const credit = await grantCreditUntil(
        studentId,
        endOfDay(addDays(eligibleDate, 2)),
      );
      const booked = await bookMakeupAsStudent(
        pg.db,
        {
          studentId,
          classSlotId: cancelledSlot.slotId,
          date: cancelDate,
          creditId: credit.id,
        },
        now,
      );
      expect(booked.ok).toBe(true);
      expect(
        (
          await createBooking(
            pg.db,
            {
              studentId: otherStudentId,
              classSlotId: otherCancelledSlot.slotId,
              date: cancelDate,
              type: "SINGLE",
              accessChannel: "STUDIO",
            },
            now,
          )
        ).ok,
      ).toBe(true);
      expect(
        (
          await createEnrollment(
            pg.db,
            {
              studentId,
              classSlotId: activeSlot.slotId,
              startDate: cancelDate,
            },
            now,
          )
        ).ok,
      ).toBe(true);
      expect(
        (
          await blockClassSlotDate(
            pg.db,
            { classSlotId: blockedSlot.slotId, date: blockedDate },
            now,
          )
        ).ok,
      ).toBe(true);

      const monthWindow = resolveStudentCalendarParams({
        view: "mes",
        data: cancelDate,
        today: realToday,
      });
      const weekWindow = resolveStudentCalendarParams({
        view: "semana",
        data: cancelDate,
        today: realToday,
      });

      // Materializa as sessoes do mes antes do cancelamento do estudio.
      await getStudentCalendarAgenda(
        pg.db,
        studentId,
        windowOf("mes", monthWindow.date, monthWindow.from, monthWindow.to),
        now,
      );
      await cancelFutureSessions(
        pg.db,
        { classSlotId: cancelledSlot.slotId, fromDate: cancelDate },
        now,
      );
      await cancelFutureSessions(
        pg.db,
        { classSlotId: otherCancelledSlot.slotId, fromDate: cancelDate },
        now,
      );

      // Dia: a sessao cancelada some e nao conta em nenhum indicador.
      const day = await getStudentCalendarAgenda(
        pg.db,
        studentId,
        windowOf("dia", cancelDate, cancelDate, cancelDate),
        now,
      );
      expect(day.days[0]).toMatchObject({
        date: cancelDate,
        occurrences: [],
        ownCount: 0,
        eligibleOptionCount: 0,
      });

      // Semana: cancelada ausente; bloqueada e propria ativa presentes.
      const week = await getStudentCalendarAgenda(
        pg.db,
        studentId,
        windowOf("semana", weekWindow.date, weekWindow.from, weekWindow.to),
        now,
      );
      const weekDays = new Map(week.days.map((dayItem) => [dayItem.date, dayItem]));
      const weekOccurrences = week.days.flatMap((dayItem) => dayItem.occurrences);
      expect(weekDays.get(cancelDate)).toMatchObject({
        occurrences: [],
        ownCount: 0,
        eligibleOptionCount: 0,
      });
      expect(
        weekOccurrences.some(
          (occurrence) =>
            occurrence.classSlotId === cancelledSlot.slotId ||
            occurrence.classSlotId === otherCancelledSlot.slotId,
        ),
      ).toBe(false);
      expect(
        weekDays
          .get(blockedDate)
          ?.occurrences.find(
            (occurrence) => occurrence.classSlotId === blockedSlot.slotId,
          ),
      ).toMatchObject({
        own: false,
        status: "BLOQUEADA",
        statusLabel: "Bloqueada",
      });
      expect(weekDays.get(activeDate)).toMatchObject({ ownCount: 1 });
      expect(
        weekDays
          .get(activeDate)
          ?.occurrences.find(
            (occurrence) => occurrence.classSlotId === activeSlot.slotId,
          ),
      ).toMatchObject({
        own: true,
        ownTypeLabel: "Fixa",
        status: "AGENDADA",
        statusLabel: "Agendada",
      });
      expect(weekDays.get(eligibleDate)?.eligibleOptionCount).toBe(1);

      // Mes: cancelada ausente tambem na grade mensal e nos indicadores.
      const month = await getStudentCalendarAgenda(
        pg.db,
        studentId,
        windowOf("mes", monthWindow.date, monthWindow.from, monthWindow.to),
        now,
      );
      const monthDays = new Map(month.days.map((dayItem) => [dayItem.date, dayItem]));
      const monthOccurrences = month.days.flatMap((dayItem) => dayItem.occurrences);
      expect(monthDays.get(cancelDate)).toMatchObject({
        occurrences: [],
        ownCount: 0,
        eligibleOptionCount: 0,
      });
      expect(
        monthOccurrences.some(
          (occurrence) =>
            occurrence.date === cancelDate &&
            (occurrence.classSlotId === cancelledSlot.slotId ||
              occurrence.classSlotId === otherCancelledSlot.slotId),
        ),
      ).toBe(false);
      expect(
        monthOccurrences.some(
          (occurrence) =>
            occurrence.classSlotId === blockedSlot.slotId &&
            occurrence.status === "BLOQUEADA",
        ),
      ).toBe(true);
    });

    it("reserva propria cancelada vira aula de estudio sem rotulo", async () => {
      const targetDate = "2026-12-18";
      const now = at(ANCHOR, "06:00:00");
      const studentId = (await createStudents(pg.db, 1))[0];
      const slot = await createClass(
        weekdayOf(targetDate),
        "19:00:00",
        "20:00:00",
        6,
      );
      const credit = await grantCreditUntil(studentId, endOfDay("2026-12-25"));
      const booked = await bookMakeupAsStudent(
        pg.db,
        {
          studentId,
          classSlotId: slot.slotId,
          date: targetDate,
          creditId: credit.id,
        },
        now,
      );
      expect(booked.ok).toBe(true);
      if (!booked.ok) return;

      const canceled = await cancelMakeupAsStudent(
        pg.db,
        { studentId, bookingId: booked.value.bookingId },
        now,
      );
      expect(canceled.ok).toBe(true);

      const dayWindow = windowOf("dia", targetDate, targetDate, targetDate);
      const afterCancel = await getStudentCalendarAgenda(
        pg.db,
        studentId,
        dayWindow,
        now,
      );
      expect(afterCancel.days[0].ownCount).toBe(0);
      expect(afterCancel.days[0].eligibleOptionCount).toBe(1);
      expect(afterCancel.days[0].occurrences[0]).toMatchObject({
        own: false,
        ownTypeLabel: null,
        status: "AGENDADA",
        statusLabel: null,
        cancelMakeupBookingId: null,
        noticeState: "none",
        occupancy: {
          makeupCount: 0,
          ownType: null,
        },
      });
      expect(afterCancel.days[0].occurrences[0].makeupOption).toMatchObject({
        creditId: credit.id,
        availableSpots: 6,
        capacity: 6,
      });

      // O credito devolvido continua elegivel para reagendar a mesma aula.
      const rebooked = await bookMakeupAsStudent(
        pg.db,
        {
          studentId,
          classSlotId: slot.slotId,
          date: targetDate,
          creditId: credit.id,
        },
        now,
      );
      expect(rebooked.ok).toBe(true);

      const afterRebook = await getStudentCalendarAgenda(
        pg.db,
        studentId,
        dayWindow,
        now,
      );
      expect(afterRebook.days[0].ownCount).toBe(1);
      expect(afterRebook.days[0].occurrences[0]).toMatchObject({
        own: true,
        ownTypeLabel: "Reposição",
        status: "AGENDADA",
        statusLabel: "Agendada",
        occupancy: {
          makeupCount: 1,
          ownType: "MAKEUP",
        },
      });
    });

    it("rotula canais wellhub totalpass e avulsa propria sem marcar terceiros", async () => {
      const realToday = todayInStudio();
      const targetDate = addDays(realToday, 5);
      const now = at(realToday, "06:00:00");
      const [studentId, otherStudentId] = await createStudents(pg.db, 2);

      const wellhubSlot = await createClass(
        weekdayOf(targetDate),
        "10:00:00",
        "11:00:00",
      );
      const totalpassSlot = await createClass(
        weekdayOf(targetDate),
        "11:00:00",
        "12:00:00",
      );
      const studioSlot = await createClass(
        weekdayOf(targetDate),
        "12:00:00",
        "13:00:00",
      );
      const otherSlot = await createClass(
        weekdayOf(targetDate),
        "13:00:00",
        "14:00:00",
      );

      const bookings = [
        {
          studentId,
          classSlotId: wellhubSlot.slotId,
          date: targetDate,
          type: "SINGLE" as const,
          accessChannel: "WELLHUB" as const,
        },
        {
          studentId,
          classSlotId: totalpassSlot.slotId,
          date: targetDate,
          type: "SINGLE" as const,
          accessChannel: "TOTALPASS" as const,
        },
        {
          studentId,
          classSlotId: studioSlot.slotId,
          date: targetDate,
          type: "SINGLE" as const,
          accessChannel: "STUDIO" as const,
        },
        {
          studentId: otherStudentId,
          classSlotId: otherSlot.slotId,
          date: targetDate,
          type: "SINGLE" as const,
          accessChannel: "STUDIO" as const,
        },
      ];
      for (const input of bookings) {
        expect((await createBooking(pg.db, input, now)).ok).toBe(true);
      }

      const day = await getStudentCalendarAgenda(
        pg.db,
        studentId,
        windowOf("dia", targetDate, targetDate, targetDate),
        now,
      );
      expect(day.days[0].ownCount).toBe(3);
      const bySlot = new Map(
        day.days[0].occurrences.map((occurrence) => [
          occurrence.classSlotId,
          occurrence,
        ]),
      );
      expect(bySlot.get(wellhubSlot.slotId)).toMatchObject({
        own: true,
        ownTypeLabel: "Wellhub",
        status: "AGENDADA",
        statusLabel: "Agendada",
      });
      expect(bySlot.get(totalpassSlot.slotId)).toMatchObject({
        own: true,
        ownTypeLabel: "TotalPass",
        status: "AGENDADA",
        statusLabel: "Agendada",
      });
      expect(bySlot.get(studioSlot.slotId)).toMatchObject({
        own: true,
        ownTypeLabel: "Avulsa",
        status: "AGENDADA",
        statusLabel: "Agendada",
      });
      expect(bySlot.get(otherSlot.slotId)).toMatchObject({
        own: false,
        ownTypeLabel: null,
        status: "AGENDADA",
        statusLabel: null,
      });
    });
  });
});
