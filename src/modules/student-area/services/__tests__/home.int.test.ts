import { eq } from "drizzle-orm";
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
import {
  addDays,
  studioDateTimeToInstant,
  todayInStudio,
  weekdayOf,
} from "../../../classes/domain/occurrences";
import { absenceCreditExpiresAt } from "../../../credits/domain/credit-rules";
import { grantCredit } from "../../../credits/services/credits";
import {
  createEnrollment,
  endEnrollment,
} from "../../../students/services/enrollments";
import { formatDayMonth } from "../../domain/presentation";
import { getStudentHome } from "../home";
import { cancelMakeupAsStudent } from "../makeups";
import { notifyFixedAbsence } from "../notice";

// ALU-33 a ALU-41, ALU-45, ALU-48, ALU-55: leitura da Home do aluno.

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const ANCHOR = "2026-12-16";

describe("student home", () => {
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

  it("shows the credit count and oldest expiry hint", async () => {
    const now = at(ANCHOR, "12:00:00");
    const [studentId] = await createStudents(pg.db, 1);
    const [student] = await pg.db
      .select({ name: students.name })
      .from(students)
      .where(eq(students.id, studentId));

    await grantCreditUntil(studentId, endOfDay(addDays(ANCHOR, 20)));
    await grantCreditUntil(studentId, endOfDay(addDays(ANCHOR, 12)));

    const home = await getStudentHome(pg.db, studentId, now);

    expect(home.studentName).toBe(student.name);
    expect(home.availableCredits).toEqual({
      count: 2,
      expiryHint: "O mais antigo vence em 28 dez",
      canBook: true,
    });
    expect(home.fixedClasses).toEqual([]);
    expect(home.makeups).toEqual([]);
  });

  it("keeps Repor available while at least one unexpired credit exists", async () => {
    const now = at(ANCHOR, "12:00:00");
    const [studentId] = await createStudents(pg.db, 1);

    await grantCreditUntil(studentId, endOfDay(addDays(ANCHOR, -1)));
    await grantCreditUntil(studentId, endOfDay(addDays(ANCHOR, 3)));

    const home = await getStudentHome(pg.db, studentId, now);

    expect(home.availableCredits).toEqual({
      count: 1,
      expiryHint: "Vence em 3 dias",
      canBook: true,
    });
  });

  it("shows zero credits without expiry hint or Repor when none available", async () => {
    const now = at(ANCHOR, "12:00:00");
    const [studentId] = await createStudents(pg.db, 1);

    await grantCreditUntil(studentId, endOfDay(addDays(ANCHOR, -2)));

    const home = await getStudentHome(pg.db, studentId, now);

    expect(home.availableCredits).toEqual({
      count: 0,
      expiryHint: null,
      canBook: false,
    });
  });

  it("lists upcoming fixed classes chronologically with time modality and relative time", async () => {
    const now = at(ANCHOR, "12:00:00");
    const [studentId, colleagueId] = await createStudents(pg.db, 2);
    const lateDate = addDays(ANCHOR, 5);
    const earlyDate = addDays(ANCHOR, 2);
    const lateSlot = await createClass(weekdayOf(lateDate));
    const earlySlot = await createClass(weekdayOf(earlyDate));

    const lateEnrollment = await createEnrollment(
      pg.db,
      { studentId, classSlotId: lateSlot.slotId, startDate: lateDate },
      now,
    );
    expect(lateEnrollment.ok).toBe(true);
    if (!lateEnrollment.ok) return;
    const earlyEnrollment = await createEnrollment(
      pg.db,
      { studentId, classSlotId: earlySlot.slotId, startDate: earlyDate },
      now,
    );
    expect(earlyEnrollment.ok).toBe(true);
    if (!earlyEnrollment.ok) return;
    const colleagueEnrollment = await createEnrollment(
      pg.db,
      { studentId: colleagueId, classSlotId: earlySlot.slotId, startDate: earlyDate },
      now,
    );
    expect(colleagueEnrollment.ok).toBe(true);

    const home = await getStudentHome(pg.db, studentId, now);

    expect(home.fixedClasses.map((item) => item.date)).toEqual([
      earlyDate,
      lateDate,
    ]);
    expect(home.fixedClasses.map((item) => item.enrollmentId)).toEqual([
      earlyEnrollment.value.id,
      lateEnrollment.value.id,
    ]);

    const [early, late] = home.fixedClasses;
    const earlyStart = at(earlyDate, "19:00:00");
    const lateStart = at(lateDate, "19:00:00");
    expect(early).toMatchObject({
      enrollmentId: earlyEnrollment.value.id,
      classSlotId: earlySlot.slotId,
      date: earlyDate,
      startTime: "19:00:00",
      endTime: "20:00:00",
      classTypeName: earlySlot.classTypeName,
      weekday: weekdayOf(earlyDate),
      startInstant: earlyStart,
      relativeLabel: "daqui a 2 dias",
      capacity: 8,
      notice: null,
      canNotice: true,
    });
    expect(early.sessionId).toBeTruthy();
    expect(early.composition).toEqual({
      fixedCount: 2,
      makeupCount: 0,
      experimentalCount: 0,
      singleCount: 0,
      availableSpots: 6,
      own: true,
    });
    expect(late).toMatchObject({
      enrollmentId: lateEnrollment.value.id,
      classSlotId: lateSlot.slotId,
      date: lateDate,
      startTime: "19:00:00",
      endTime: "20:00:00",
      classTypeName: lateSlot.classTypeName,
      weekday: weekdayOf(lateDate),
      startInstant: lateStart,
      relativeLabel: "daqui a 5 dias",
      capacity: 8,
      notice: null,
      canNotice: true,
    });
    expect(late.sessionId).toBeTruthy();
    expect(late.composition).toEqual({
      fixedCount: 1,
      makeupCount: 0,
      experimentalCount: 0,
      singleCount: 0,
      availableSpots: 7,
      own: true,
    });
  });

  it("lists upcoming active makeups chronologically with date time and modality", async () => {
    const now = at(ANCHOR, "12:00:00");
    const [studentId] = await createStudents(pg.db, 1);
    const lateDate = addDays(ANCHOR, 4);
    const earlyDate = addDays(ANCHOR, 1);
    const cancelledDate = addDays(ANCHOR, 3);
    const lateSlot = await createClass(weekdayOf(lateDate));
    const earlySlot = await createClass(weekdayOf(earlyDate));
    const cancelledSlot = await createClass(weekdayOf(cancelledDate));

    const lateCredit = await grantCreditUntil(
      studentId,
      endOfDay(addDays(ANCHOR, 12)),
    );
    const earlyCredit = await grantCreditUntil(
      studentId,
      endOfDay(addDays(ANCHOR, 13)),
    );
    const cancelledCredit = await grantCreditUntil(
      studentId,
      endOfDay(addDays(ANCHOR, 14)),
    );

    const late = await createBooking(
      pg.db,
      {
        studentId,
        classSlotId: lateSlot.slotId,
        date: lateDate,
        type: "MAKEUP",
        creditId: lateCredit.id,
        adminLabel: "testes",
      },
      now,
    );
    expect(late.ok).toBe(true);
    const early = await createBooking(
      pg.db,
      {
        studentId,
        classSlotId: earlySlot.slotId,
        date: earlyDate,
        type: "MAKEUP",
        creditId: earlyCredit.id,
        adminLabel: "testes",
      },
      now,
    );
    expect(early.ok).toBe(true);
    const cancelled = await createBooking(
      pg.db,
      {
        studentId,
        classSlotId: cancelledSlot.slotId,
        date: cancelledDate,
        type: "MAKEUP",
        creditId: cancelledCredit.id,
        adminLabel: "testes",
      },
      now,
    );
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) return;

    const cancelledNow = new Date(
      at(cancelledDate, "19:00:00").getTime() - 48 * HOUR_MS,
    );
    const cancellation = await cancelMakeupAsStudent(
      pg.db,
      { studentId, bookingId: cancelled.value.id },
      cancelledNow,
    );
    expect(cancellation.ok).toBe(true);

    const home = await getStudentHome(pg.db, studentId, now);

    expect(home.makeups).toEqual([
      {
        bookingId: early.ok ? early.value.id : "",
        date: earlyDate,
        startTime: "19:00:00",
        endTime: "20:00:00",
        classTypeName: earlySlot.classTypeName,
      },
      {
        bookingId: late.ok ? late.value.id : "",
        date: lateDate,
        startTime: "19:00:00",
        endTime: "20:00:00",
        classTypeName: lateSlot.classTypeName,
      },
    ]);
    expect(
      home.makeups.some((item) => item.bookingId === cancelled.value.id),
    ).toBe(false);
  });

  it("returns no fixed classes when none are upcoming", async () => {
    const now = at(ANCHOR, "12:00:00");
    const [studentId] = await createStudents(pg.db, 1);
    const pastDate = addDays(ANCHOR, -14);
    const slot = await createClass(weekdayOf(pastDate));

    const enrollment = await createEnrollment(
      pg.db,
      { studentId, classSlotId: slot.slotId, startDate: pastDate },
      now,
    );
    expect(enrollment.ok).toBe(true);
    if (!enrollment.ok) return;
    const ended = await endEnrollment(
      pg.db,
      enrollment.value.id,
      { date: ANCHOR },
      now,
    );
    expect(ended.ok).toBe(true);

    const home = await getStudentHome(pg.db, studentId, now);
    expect(home.fixedClasses).toEqual([]);
    expect(home.makeups).toEqual([]);
  });

  it("shows the registered notice state and computed credit expiry message", async () => {
    const [studentId] = await createStudents(pg.db, 1);
    const classDate = addDays(ANCHOR, 3);
    const startInstant = at(classDate, "19:00:00");
    const noticeNow = new Date(startInstant.getTime() - 48 * HOUR_MS);
    const slot = await createClass(weekdayOf(classDate));

    const enrollment = await createEnrollment(
      pg.db,
      { studentId, classSlotId: slot.slotId, startDate: classDate },
      noticeNow,
    );
    expect(enrollment.ok).toBe(true);

    const notice = await notifyFixedAbsence(
      pg.db,
      { studentId, classSlotId: slot.slotId, date: classDate },
      noticeNow,
    );
    expect(notice.ok).toBe(true);
    if (!notice.ok) return;
    expect(notice.value.status).toBe("CANCELADA");

    const home = await getStudentHome(pg.db, studentId, noticeNow);
    const expiryDay = todayInStudio(absenceCreditExpiresAt(classDate));
    const expectedMessage = `Aviso registrado. Você ganhou 1 crédito de reposição, válido até ${formatDayMonth(expiryDay)}.`;

    expect(home.fixedClasses).toHaveLength(1);
    expect(home.fixedClasses[0]).toMatchObject({
      date: classDate,
      notice: {
        status: "CANCELADA",
        message: expectedMessage,
      },
      canNotice: false,
    });
    expect(home.fixedClasses[0].composition).toEqual({
      fixedCount: 0,
      makeupCount: 0,
      experimentalCount: 0,
      singleCount: 0,
      availableSpots: 8,
      own: false,
    });
    expect(home.availableCredits.count).toBe(1);
  });

  it("shows the registered notice state and no-credit message under 24 hours", async () => {
    const [studentId] = await createStudents(pg.db, 1);
    const classDate = addDays(ANCHOR, 1);
    const startInstant = at(classDate, "19:00:00");
    const noticeNow = new Date(
      startInstant.getTime() - (24 * 60 - 1) * MINUTE_MS,
    );
    const slot = await createClass(weekdayOf(classDate));

    const enrollment = await createEnrollment(
      pg.db,
      { studentId, classSlotId: slot.slotId, startDate: classDate },
      at(ANCHOR, "09:00:00"),
    );
    expect(enrollment.ok).toBe(true);

    const notice = await notifyFixedAbsence(
      pg.db,
      { studentId, classSlotId: slot.slotId, date: classDate },
      noticeNow,
    );
    expect(notice.ok).toBe(true);
    if (!notice.ok) return;
    expect(notice.value.status).toBe("FALTA");

    const home = await getStudentHome(pg.db, studentId, noticeNow);

    expect(home.fixedClasses).toHaveLength(1);
    expect(home.fixedClasses[0]).toMatchObject({
      date: classDate,
      notice: {
        status: "FALTA",
        message:
          "Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.",
      },
      canNotice: false,
    });
    expect(home.availableCredits).toEqual({
      count: 0,
      expiryHint: null,
      canBook: false,
    });
    expect(home.fixedClasses[0].composition.own).toBe(false);
  });

  it("hides the notice action after a notice is registered", async () => {
    const [studentId] = await createStudents(pg.db, 1);
    const classDate = addDays(ANCHOR, 4);
    const startInstant = at(classDate, "19:00:00");
    const beforeNow = at(addDays(classDate, -2), "12:00:00");
    const noticeNow = new Date(startInstant.getTime() - 48 * HOUR_MS);
    const slot = await createClass(weekdayOf(classDate));

    const enrollment = await createEnrollment(
      pg.db,
      { studentId, classSlotId: slot.slotId, startDate: classDate },
      beforeNow,
    );
    expect(enrollment.ok).toBe(true);

    const before = await getStudentHome(pg.db, studentId, beforeNow);
    expect(before.fixedClasses).toHaveLength(1);
    expect(before.fixedClasses[0].notice).toBeNull();
    expect(before.fixedClasses[0].canNotice).toBe(true);
    expect(before.fixedClasses[0].composition.own).toBe(true);

    const notice = await notifyFixedAbsence(
      pg.db,
      { studentId, classSlotId: slot.slotId, date: classDate },
      noticeNow,
    );
    expect(notice.ok).toBe(true);

    const after = await getStudentHome(pg.db, studentId, noticeNow);
    expect(after.fixedClasses).toHaveLength(1);
    expect(after.fixedClasses[0].notice?.status).toBe("CANCELADA");
    expect(after.fixedClasses[0].canNotice).toBe(false);
    expect(after.fixedClasses[0].composition.own).toBe(false);
  });
});
