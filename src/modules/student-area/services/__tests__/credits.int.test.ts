import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { classTypes } from "../../../../db/schema";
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
import { materializeSession } from "../../../bookings/services/sessions";
import {
  addDays,
  studioDateTimeToInstant,
  weekdayOf,
} from "../../../classes/domain/occurrences";
import { cancelOccurrenceByStudio } from "../../../credits/services/cancellations";
import {
  cancelCredit,
  grantCredit,
} from "../../../credits/services/credits";
import { createEnrollment } from "../../../students/services/enrollments";
import { getStudentCreditsView } from "../credits";
import { cancelMakeupAsStudent } from "../makeups";
import { notifyFixedAbsence } from "../notice";

// ALU-87 a ALU-94: leitura de "Meus creditos" do aluno.

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const ANCHOR = "2026-12-16";

describe("student credits", () => {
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

  async function grantCreditUntil(
    studentId: string,
    expiresAt: Date,
    generatedAt: Date = new Date(expiresAt.getTime() - 10 * DAY_MS),
  ) {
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

  it("lists only own credits with effective status", async () => {
    const now = at(ANCHOR, "12:00:00");
    const [studentId, otherStudentId] = await createStudents(pg.db, 2);

    const available = await grantCreditUntil(
      studentId,
      endOfDay(addDays(ANCHOR, 10)),
      at(addDays(ANCHOR, -5), "09:00:00"),
    );
    const cancelled = await grantCredit(
      pg.db,
      {
        studentId,
        source: "CONCESSAO_MANUAL",
        reason: "Credito cancelado",
        adminLabel: "testes",
        generatedAt: at(ANCHOR, "10:00:00"),
        expiresAt: endOfDay(addDays(ANCHOR, 20)),
      },
      now,
    );
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) return;
    const cancelResult = await cancelCredit(
      pg.db,
      {
        creditId: cancelled.value.credit.id,
        reason: "Credito indevido",
        adminLabel: "testes",
      },
      now,
    );
    expect(cancelResult.ok).toBe(true);
    const otherCredit = await grantCreditUntil(
      otherStudentId,
      endOfDay(addDays(ANCHOR, 15)),
    );

    const view = await getStudentCreditsView(pg.db, studentId, now);

    expect(view.credits).toHaveLength(2);
    expect(view.credits.every((credit) => credit.studentId === studentId)).toBe(
      true,
    );
    expect(view.credits.map((credit) => credit.id)).not.toContain(otherCredit.id);
    expect(view.credits.map((credit) => credit.id)).toEqual([
      cancelled.value.credit.id,
      available.id,
    ]);
    expect(view.credits.map((credit) => credit.status)).toEqual([
      "CANCELADO",
      "DISPONIVEL",
    ]);
    expect(view.credits[0].transactions.map((row) => row.action)).toEqual([
      "CONCESSAO",
      "CANCELAMENTO",
    ]);
    expect(view.credits[1].transactions.map((row) => row.action)).toEqual([
      "CONCESSAO",
    ]);
    expect(view.count).toBe(1);
    expect(view.canBook).toBe(true);
  });

  it("shows a reserved credit whose makeup ended as Utilizado", async () => {
    const now = at(ANCHOR, "12:00:00");
    const [studentId] = await createStudents(pg.db, 1);
    const makeupDate = addDays(ANCHOR, 2);
    const slot = await createClass(weekdayOf(makeupDate));
    const credit = await grantCreditUntil(
      studentId,
      endOfDay(addDays(ANCHOR, 20)),
    );

    const booked = await createBooking(
      pg.db,
      {
        studentId,
        classSlotId: slot.slotId,
        date: makeupDate,
        type: "MAKEUP",
        creditId: credit.id,
        adminLabel: "testes",
      },
      now,
    );
    expect(booked.ok).toBe(true);

    const beforeEnd = await getStudentCreditsView(
      pg.db,
      studentId,
      at(makeupDate, "19:59:00"),
    );
    expect(beforeEnd.credits).toHaveLength(1);
    expect(beforeEnd.credits[0]).toMatchObject({
      id: credit.id,
      status: "RESERVADO",
      usedOccurrence: {
        date: makeupDate,
        startTime: "19:00:00",
        endTime: "20:00:00",
        classTypeName: slot.classTypeName,
      },
    });
    expect(beforeEnd.count).toBe(0);
    expect(beforeEnd.canBook).toBe(false);

    const afterEnd = await getStudentCreditsView(
      pg.db,
      studentId,
      at(makeupDate, "20:01:00"),
    );
    expect(afterEnd.credits).toHaveLength(1);
    expect(afterEnd.credits[0]).toMatchObject({
      id: credit.id,
      status: "UTILIZADO",
      persistedStatus: "RESERVADO",
      usedOccurrence: {
        date: makeupDate,
        startTime: "19:00:00",
        endTime: "20:00:00",
        classTypeName: slot.classTypeName,
      },
    });
    expect(afterEnd.count).toBe(0);
    expect(afterEnd.expiryHint).toBeNull();
    expect(afterEnd.canBook).toBe(false);
  });

  it("marks an expired credit as Vencido and excludes it from available", async () => {
    const now = at(ANCHOR, "12:00:00");
    const [studentId] = await createStudents(pg.db, 1);
    const expired = await grantCreditUntil(
      studentId,
      endOfDay(addDays(ANCHOR, -2)),
    );
    const active = await grantCreditUntil(
      studentId,
      endOfDay(addDays(ANCHOR, 5)),
    );

    const firstRead = await getStudentCreditsView(pg.db, studentId, now);
    expect(firstRead.credits).toHaveLength(2);
    const expiredRead = firstRead.credits.find(
      (credit) => credit.id === expired.id,
    );
    expect(expiredRead).toMatchObject({
      status: "VENCIDO",
      persistedStatus: "DISPONIVEL",
    });
    const activeRead = firstRead.credits.find(
      (credit) => credit.id === active.id,
    );
    expect(activeRead?.status).toBe("DISPONIVEL");
    expect(firstRead.count).toBe(1);
    expect(firstRead.expiryHint).toBe("Vence em 5 dias");
    expect(firstRead.canBook).toBe(true);

    const laterRead = await getStudentCreditsView(
      pg.db,
      studentId,
      at(addDays(ANCHOR, 6), "12:00:00"),
    );
    expect(laterRead.credits.map((credit) => credit.status)).toEqual([
      "VENCIDO",
      "VENCIDO",
    ]);
    expect(laterRead.count).toBe(0);
    expect(laterRead.expiryHint).toBeNull();
    expect(laterRead.canBook).toBe(false);
  });

  it("shows available credit count and earliest expiry", async () => {
    const now = at(ANCHOR, "12:00:00");
    const [studentId] = await createStudents(pg.db, 1);

    await grantCreditUntil(studentId, endOfDay(addDays(ANCHOR, 20)));
    await grantCreditUntil(studentId, endOfDay(addDays(ANCHOR, 12)));
    await grantCreditUntil(studentId, endOfDay(addDays(ANCHOR, 3)));
    const cancelled = await grantCredit(
      pg.db,
      {
        studentId,
        source: "CONCESSAO_MANUAL",
        reason: "Credito cancelado",
        adminLabel: "testes",
        generatedAt: at(ANCHOR, "10:00:00"),
        expiresAt: endOfDay(addDays(ANCHOR, 1)),
      },
      now,
    );
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) return;
    const cancelResult = await cancelCredit(
      pg.db,
      {
        creditId: cancelled.value.credit.id,
        reason: "Credito indevido",
        adminLabel: "testes",
      },
      now,
    );
    expect(cancelResult.ok).toBe(true);

    const view = await getStudentCreditsView(pg.db, studentId, now);

    expect(view.credits).toHaveLength(4);
    expect(view.count).toBe(3);
    expect(view.expiryHint).toBe("Vence em 3 dias");
    expect(view.canBook).toBe(true);
  });

  it("refreshes credits after a credited notice, a makeup return and a studio cancellation", async () => {
    const now = at(ANCHOR, "12:00:00");

    // Aviso com 48h de antecedencia: gera credito CANCELAMENTO_AULA_FIXA.
    const [noticeStudentId] = await createStudents(pg.db, 1);
    const noticeDate = addDays(ANCHOR, 3);
    const noticeStart = at(noticeDate, "19:00:00");
    const noticeNow = new Date(noticeStart.getTime() - 48 * HOUR_MS);
    const noticeSlot = await createClass(weekdayOf(noticeDate));
    const noticeEnrollment = await createEnrollment(
      pg.db,
      {
        studentId: noticeStudentId,
        classSlotId: noticeSlot.slotId,
        startDate: noticeDate,
      },
      now,
    );
    expect(noticeEnrollment.ok).toBe(true);

    const beforeNotice = await getStudentCreditsView(
      pg.db,
      noticeStudentId,
      now,
    );
    expect(beforeNotice).toEqual({
      count: 0,
      expiryHint: null,
      canBook: false,
      credits: [],
    });

    const notice = await notifyFixedAbsence(
      pg.db,
      {
        studentId: noticeStudentId,
        classSlotId: noticeSlot.slotId,
        date: noticeDate,
      },
      noticeNow,
    );
    expect(notice.ok).toBe(true);
    if (!notice.ok) return;
    expect(notice.value.creditId).toBeTruthy();

    const afterNotice = await getStudentCreditsView(
      pg.db,
      noticeStudentId,
      noticeNow,
    );
    expect(afterNotice.credits).toHaveLength(1);
    expect(afterNotice.credits[0]).toMatchObject({
      id: notice.value.creditId,
      studentId: noticeStudentId,
      source: "CANCELAMENTO_AULA_FIXA",
      status: "DISPONIVEL",
      expiresAt: notice.value.creditExpiresAt,
    });
    expect(afterNotice.credits[0].transactions.map((row) => row.action)).toEqual(
      ["CONCESSAO"],
    );
    expect(afterNotice.count).toBe(1);
    expect(afterNotice.expiryHint).toBeTruthy();
    expect(afterNotice.canBook).toBe(true);

    // Reposicao cancelada com 48h: credito volta para DISPONIVEL.
    const [returnStudentId] = await createStudents(pg.db, 1);
    const returnCredit = await grantCreditUntil(
      returnStudentId,
      endOfDay(addDays(ANCHOR, 20)),
      at(ANCHOR, "09:00:00"),
    );
    const returnDate = addDays(ANCHOR, 4);
    const returnSlot = await createClass(weekdayOf(returnDate));
    const reservedBooking = await createBooking(
      pg.db,
      {
        studentId: returnStudentId,
        classSlotId: returnSlot.slotId,
        date: returnDate,
        type: "MAKEUP",
        creditId: returnCredit.id,
        adminLabel: "testes",
      },
      now,
    );
    expect(reservedBooking.ok).toBe(true);
    if (!reservedBooking.ok) return;

    const whileReserved = await getStudentCreditsView(
      pg.db,
      returnStudentId,
      now,
    );
    expect(whileReserved.credits).toHaveLength(1);
    expect(whileReserved.credits[0]).toMatchObject({
      id: returnCredit.id,
      status: "RESERVADO",
    });
    expect(whileReserved.count).toBe(0);
    expect(whileReserved.canBook).toBe(false);

    const returnCancelNow = new Date(
      at(returnDate, "19:00:00").getTime() - 48 * HOUR_MS,
    );
    const cancelledMakeup = await cancelMakeupAsStudent(
      pg.db,
      { studentId: returnStudentId, bookingId: reservedBooking.value.id },
      returnCancelNow,
    );
    expect(cancelledMakeup.ok).toBe(true);

    const afterReturn = await getStudentCreditsView(
      pg.db,
      returnStudentId,
      returnCancelNow,
    );
    expect(afterReturn.credits).toHaveLength(1);
    expect(afterReturn.credits[0]).toMatchObject({
      id: returnCredit.id,
      studentId: returnStudentId,
      status: "DISPONIVEL",
      expiresAt: returnCredit.expiresAt,
      usedBookingId: null,
      usedOccurrence: null,
    });
    expect(afterReturn.credits[0].transactions.map((row) => row.action)).toEqual(
      ["CONCESSAO", "RESERVA", "DEVOLUCAO"],
    );
    expect(afterReturn.count).toBe(1);
    expect(afterReturn.canBook).toBe(true);

    // Cancelamento pelo estudio: gera credito CANCELAMENTO_ESTUDIO.
    const [studioStudentId] = await createStudents(pg.db, 1);
    const studioDate = addDays(ANCHOR, 5);
    const studioSlot = await createClass(weekdayOf(studioDate));
    const studioEnrollment = await createEnrollment(
      pg.db,
      {
        studentId: studioStudentId,
        classSlotId: studioSlot.slotId,
        startDate: studioDate,
      },
      now,
    );
    expect(studioEnrollment.ok).toBe(true);
    const studioSession = await materializeSession(
      pg.db,
      { classSlotId: studioSlot.slotId, date: studioDate },
      now,
    );
    expect(studioSession.ok).toBe(true);
    if (!studioSession.ok) return;

    const beforeStudioCancel = await getStudentCreditsView(
      pg.db,
      studioStudentId,
      now,
    );
    expect(beforeStudioCancel.count).toBe(0);
    expect(beforeStudioCancel.credits).toEqual([]);

    const studioCancelNow = at(addDays(ANCHOR, 1), "12:00:00");
    const studioCancel = await cancelOccurrenceByStudio(
      pg.db,
      { classSessionId: studioSession.value.id },
      studioCancelNow,
    );
    expect(studioCancel.ok).toBe(true);

    const afterStudioCancel = await getStudentCreditsView(
      pg.db,
      studioStudentId,
      studioCancelNow,
    );
    expect(afterStudioCancel.credits).toHaveLength(1);
    expect(afterStudioCancel.credits[0]).toMatchObject({
      studentId: studioStudentId,
      source: "CANCELAMENTO_ESTUDIO",
      status: "DISPONIVEL",
      sourceSessionId: studioSession.value.id,
    });
    expect(
      afterStudioCancel.credits[0].transactions.map((row) => row.action),
    ).toEqual(["CONCESSAO"]);
    expect(afterStudioCancel.count).toBe(1);
    expect(afterStudioCancel.canBook).toBe(true);
  });

  it("returns an empty list and zeroed summary when the student has no credits", async () => {
    const now = at(ANCHOR, "12:00:00");
    const [studentId] = await createStudents(pg.db, 1);

    const view = await getStudentCreditsView(pg.db, studentId, now);
    expect(view).toEqual({
      count: 0,
      expiryHint: null,
      canBook: false,
      credits: [],
    });

    const invalid = await getStudentCreditsView(pg.db, "not-a-uuid", now);
    expect(invalid).toEqual({
      count: 0,
      expiryHint: null,
      canBook: false,
      credits: [],
    });
  });
});
