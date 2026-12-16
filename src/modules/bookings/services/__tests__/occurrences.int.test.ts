import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { bookings, classSessions, classSlots, credits, students } from "../../../../db/schema";
import {
  createExperimental,
  createStudents,
  createTestClass,
  clearTables,
  grantTestCredit,
} from "../../../../test/fixtures";
import { PostgresTestInstance, startPostgres } from "../../../../test/postgres";
import { grantCredit } from "../../../credits/services/credits";
import { cancelOccurrenceByStudio } from "../../../credits/services/cancellations";
import { createEnrollment } from "../../../students/services/enrollments";
import { blockClassSlotDate } from "../../../classes/services/blocks";
import { studioDateTimeToInstant } from "../../../classes/domain/occurrences";
import { registerBookingNonAttendance } from "../../../credits/services/booking-cancellations";
import { createBooking } from "../bookings";
import { getComposition } from "../composition";
import { listOccurrences } from "../occurrences";

const NOW = new Date("2026-11-14T15:00:00.000Z");
const TODAY = "2026-11-14";

describe("occurrences", () => {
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

  it("materializes every scheduled date in the window and stays idempotent", async () => {
    const tuesday = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
      startTime: "19:00:00",
      endTime: "20:00:00",
    });
    const wednesday = await createTestClass(pg.db, {
      weekday: 4,
      capacity: 8,
      startTime: "07:00:00",
      endTime: "08:00:00",
    });

    const first = await listOccurrences(pg.db, {
      from: TODAY,
      to: "2026-11-28",
      now: NOW,
    });

    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(
      first.value.map((occurrence) => ({
        classSlotId: occurrence.classSlotId,
        date: occurrence.date,
      })),
    ).toEqual(
      expect.arrayContaining([
        { classSlotId: tuesday.slotId, date: "2026-11-17" },
        { classSlotId: tuesday.slotId, date: "2026-11-24" },
        { classSlotId: wednesday.slotId, date: "2026-11-18" },
        { classSlotId: wednesday.slotId, date: "2026-11-25" },
      ]),
    );
    expect(first.value).toHaveLength(4);

    const second = await listOccurrences(pg.db, {
      from: TODAY,
      to: "2026-11-28",
      now: NOW,
    });

    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.value.map((occurrence) => occurrence.sessionId)).toEqual(
      first.value.map((occurrence) => occurrence.sessionId),
    );
    const sessions = await pg.db.select().from(classSessions);
    expect(sessions).toHaveLength(4);
  });

  it("derives every count from the single composition source", async () => {
    const { slotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 4,
    });
    const date = "2026-11-17";
    const [fixedStudent, makeupStudent, experimentalStudent] =
      await createStudents(pg.db, 3);

    const enrollment = await createEnrollment(
      pg.db,
      {
        studentId: fixedStudent,
        classSlotId: slotId,
        startDate: date,
      },
      NOW,
    );
    expect(enrollment.ok).toBe(true);

    const makeup = await createBooking(
      pg.db,
      {
        studentId: makeupStudent,
        classSlotId: slotId,
        date,
        type: "MAKEUP",
        creditId: await grantTestCredit(pg.db, makeupStudent),
      },
      NOW,
    );
    expect(makeup.ok).toBe(true);
    if (makeup.ok) {
      expect(makeup.value.bookingType).toBe("MAKEUP");
      expect(makeup.value.status).toBe("ATIVA");
    }

    const experimentalBooking = await createBooking(
      pg.db,
      {
        studentId: experimentalStudent,
        classSlotId: slotId,
        date,
        type: "EXPERIMENTAL",
      },
      NOW,
    );
    expect(experimentalBooking.ok).toBe(true);

    const [session] = await pg.db
      .select()
      .from(classSessions)
      .where(
        and(
          eq(classSessions.classSlotId, slotId),
          eq(classSessions.sessionDate, date),
        ),
      );
    const approved = await createExperimental(pg.db, {
      classSessionId: session.id,
      name: "Visitante Aprovada",
      status: "APROVADA",
    });
    expect(approved.id).toBeTruthy();

    const granted = await grantCredit(
      pg.db,
      {
        studentId: fixedStudent,
        source: "CANCELAMENTO_ESTUDIO",
        sourceSessionId: session.id,
        reason: "Credito da ocorrencia",
        adminLabel: "testes",
        generatedAt: NOW,
      },
      NOW,
    );
    expect(granted.ok).toBe(true);

    const listed = await listOccurrences(pg.db, {
      from: date,
      to: date,
      now: NOW,
    });
    const reading = await getComposition(
      pg.db,
      { classSlotId: slotId, date },
      NOW,
    );

    expect(listed.ok).toBe(true);
    expect(reading.ok).toBe(true);
    if (!listed.ok || !reading.ok) return;
    const occurrence = listed.value[0];
    expect(occurrence.composition).toEqual({
      fixedCount: reading.value.fixedCount,
      makeupCount: reading.value.makeupCount,
      experimentalCount: reading.value.experimentalCount,
      singleCount: reading.value.singleCount,
      total: reading.value.total,
      availableSpots: reading.value.availableSpots,
    });
    expect(occurrence.composition).toEqual({
      fixedCount: 1,
      makeupCount: 1,
      experimentalCount: 2,
      singleCount: 0,
      total: 4,
      availableSpots: 0,
    });
    expect(occurrence.credits.map((credit) => credit.id)).toEqual([
      granted.ok ? granted.value.credit.id : "",
    ]);
  });

  it("omits a past occurrence that was never materialized", async () => {
    await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
    });

    const listed = await listOccurrences(pg.db, {
      from: "2026-11-03",
      to: "2026-11-10",
      now: NOW,
    });

    expect(listed.ok).toBe(true);
    if (!listed.ok) return;
    expect(listed.value).toEqual([]);
    const sessions = await pg.db.select().from(classSessions);
    expect(sessions).toEqual([]);
  });

  it("shows past occurrences that exist with their real status", async () => {
    const { slotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
    });
    await pg.db.insert(classSessions).values([
      { classSlotId: slotId, sessionDate: "2026-11-03", status: "CANCELADA" },
      { classSlotId: slotId, sessionDate: "2026-11-10", status: "BLOQUEADA" },
    ]);

    const listed = await listOccurrences(pg.db, {
      from: "2026-11-03",
      to: "2026-11-10",
      now: NOW,
    });

    expect(listed.ok).toBe(true);
    if (!listed.ok) return;
    expect(
      listed.value.map((occurrence) => ({
        date: occurrence.date,
        sessionStatus: occurrence.sessionStatus,
      })),
    ).toEqual([
      { date: "2026-11-03", sessionStatus: "CANCELADA" },
      { date: "2026-11-10", sessionStatus: "BLOQUEADA" },
    ]);
  });

  it("keeps a cancelled occurrence readable after its class slot is deactivated", async () => {
    const { slotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
    });
    await pg.db.insert(classSessions).values([
      { classSlotId: slotId, sessionDate: "2026-11-24", status: "CANCELADA" },
      { classSlotId: slotId, sessionDate: "2026-12-01", status: "AGENDADA" },
    ]);
    await pg.db
      .update(classSlots)
      .set({ status: "INATIVA" })
      .where(eq(classSlots.id, slotId));

    const listed = await listOccurrences(pg.db, {
      from: "2026-11-24",
      to: "2026-12-01",
      now: NOW,
    });

    expect(listed.ok).toBe(true);
    if (!listed.ok) return;
    // A turma desativada nao materializa mais nada (a sessao AGENDADA de
    // 01/12 some), mas a ocorrencia cancelada continua no historico com a
    // turma que ela teve (CAL-08).
    expect(
      listed.value.map((occurrence) => ({
        date: occurrence.date,
        sessionStatus: occurrence.sessionStatus,
        classSlotId: occurrence.classSlotId,
        capacity: occurrence.capacity,
        startTime: occurrence.startTime,
      })),
    ).toEqual([
      {
        date: "2026-11-24",
        sessionStatus: "CANCELADA",
        classSlotId: slotId,
        capacity: 8,
        startTime: "19:00:00",
      },
    ]);
  });

  it("returns a class-date-blocked occurrence as blocked", async () => {
    const { slotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
    });
    const date = "2026-11-17";
    const blocked = await blockClassSlotDate(
      pg.db,
      { classSlotId: slotId, date },
      NOW,
    );
    expect(blocked.ok).toBe(true);

    const listed = await listOccurrences(pg.db, {
      from: date,
      to: date,
      now: NOW,
    });

    expect(listed.ok).toBe(true);
    if (!listed.ok) return;
    expect(listed.value[0].sessionStatus).toBe("BLOQUEADA");
    expect(listed.value[0].classBlocked).toBe(true);
    expect(listed.value[0].blockSource).toBe("classSlot");
  });

  it("includes participants and absence notices in each occurrence", async () => {
    const { slotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
    });
    const date = "2026-11-17";
    const [fixedStudent, notifiedStudent, makeupStudent] =
      await createStudents(pg.db, 3);

    const fixedEnrollment = await createEnrollment(
      pg.db,
      {
        studentId: fixedStudent,
        classSlotId: slotId,
        startDate: date,
      },
      NOW,
    );
    const notifiedEnrollment = await createEnrollment(
      pg.db,
      {
        studentId: notifiedStudent,
        classSlotId: slotId,
        startDate: date,
      },
      NOW,
    );
    expect(fixedEnrollment.ok).toBe(true);
    expect(notifiedEnrollment.ok).toBe(true);

    const makeup = await createBooking(
      pg.db,
      {
        studentId: makeupStudent,
        classSlotId: slotId,
        date,
        type: "MAKEUP",
        creditId: await grantTestCredit(pg.db, makeupStudent),
      },
      NOW,
    );
    expect(makeup.ok).toBe(true);

    const [session] = await pg.db
      .select()
      .from(classSessions)
      .where(
        and(
          eq(classSessions.classSlotId, slotId),
          eq(classSessions.sessionDate, date),
        ),
      );
    await pg.db.insert(bookings).values({
      studentId: notifiedStudent,
      classSessionId: session.id,
      bookingType: "FIXED",
      status: "FALTA",
    });
    const approved = await createExperimental(pg.db, {
      classSessionId: session.id,
      name: "Visitante Aprovada",
      status: "APROVADA",
    });

    const listed = await listOccurrences(pg.db, {
      from: date,
      to: date,
      now: NOW,
    });

    expect(listed.ok).toBe(true);
    if (!listed.ok) return;
    const occurrence = listed.value[0];
    expect(occurrence.participants).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: fixedStudent, kind: "fixo" }),
        expect.objectContaining({ id: makeupStudent, kind: "reposição" }),
        expect.objectContaining({ id: approved.id, kind: "experimental" }),
      ]),
    );
    expect(
      occurrence.participants.some(
        (participant) => participant.id === notifiedStudent,
      ),
    ).toBe(false);
    expect(occurrence.notices).toEqual([
      expect.objectContaining({
        studentId: notifiedStudent,
        status: "FALTA",
      }),
    ]);
  });

  it("includes makeup and experimental notices with credit outcomes", async () => {
    const { slotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
      startTime: "19:00:00",
      endTime: "20:00:00",
    });
    const date = "2026-11-17";
    const [earlyStudent, lateStudent, experimentalStudent] = await createStudents(pg.db, 3);

    const early = await createBooking(pg.db, {
      studentId: earlyStudent,
      classSlotId: slotId,
      date,
      type: "MAKEUP",
      creditId: await grantTestCredit(pg.db, earlyStudent),
    }, NOW);
    const late = await createBooking(pg.db, {
      studentId: lateStudent,
      classSlotId: slotId,
      date,
      type: "MAKEUP",
      creditId: await grantTestCredit(pg.db, lateStudent),
    }, NOW);
    const experimental = await createBooking(pg.db, {
      studentId: experimentalStudent,
      classSlotId: slotId,
      date,
      type: "EXPERIMENTAL",
    }, NOW);
    expect(early.ok && late.ok && experimental.ok).toBe(true);
    if (!early.ok || !late.ok || !experimental.ok) return;

    const [earlyCreditBefore] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.usedBookingId, early.value.id));
    const [lateCreditBefore] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.usedBookingId, late.value.id));
    const earlyNotice = await registerBookingNonAttendance(pg.db, {
      bookingId: early.value.id,
      adminLabel: "Admin",
    }, NOW);
    const lateNow = new Date(studioDateTimeToInstant(date, "19:00:00").getTime() - 2 * 60 * 60 * 1000);
    const lateNotice = await registerBookingNonAttendance(pg.db, {
      bookingId: late.value.id,
      adminLabel: "Admin",
    }, lateNow);
    const experimentalNotice = await registerBookingNonAttendance(pg.db, {
      bookingId: experimental.value.id,
      adminLabel: "Admin",
    }, NOW);
    expect(earlyNotice.ok && lateNotice.ok && experimentalNotice.ok).toBe(true);
    if (!earlyNotice.ok || !lateNotice.ok || !experimentalNotice.ok) return;

    const listed = await listOccurrences(pg.db, { from: date, to: date, now: NOW });
    expect(listed.ok).toBe(true);
    if (!listed.ok) return;
    const occurrence = listed.value[0];
    expect(occurrence.participants).toHaveLength(0);

    const earlyNoticeRow = occurrence.notices.find((notice) => notice.id === early.value.id);
    expect(earlyNoticeRow).toMatchObject({
      bookingType: "MAKEUP",
      status: "CANCELADA",
      creditId: earlyNotice.value.credit.id,
      creditStatus: "DISPONIVEL",
    });
    expect(earlyNoticeRow?.creditExpiresAt?.toISOString()).toBe(
      earlyCreditBefore.expiresAt.toISOString(),
    );

    const lateNoticeRow = occurrence.notices.find((notice) => notice.id === late.value.id);
    expect(lateNoticeRow).toMatchObject({
      bookingType: "MAKEUP",
      status: "FALTA",
      creditId: lateNotice.value.credit.id,
      creditStatus: "CANCELADO",
    });
    expect(lateNoticeRow?.creditExpiresAt?.toISOString()).toBe(
      lateCreditBefore.expiresAt.toISOString(),
    );

    const experimentalNoticeRow = occurrence.notices.find(
      (notice) => notice.id === experimental.value.id,
    );
    expect(experimentalNoticeRow).toMatchObject({
      bookingType: "EXPERIMENTAL",
      status: "CANCELADA",
      creditId: experimentalNotice.value.credit.id,
      creditStatus: "DISPONIVEL",
    });
    expect(experimentalNoticeRow?.creditExpiresAt?.toISOString()).toBe(
      experimentalNotice.value.credit.expiresAt.toISOString(),
    );
  });

  it("keeps studio cancellations out of student notices", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const date = "2026-11-17";
    const [makeupStudent, experimentalStudent] = await createStudents(pg.db, 2);
    const makeup = await createBooking(pg.db, {
      studentId: makeupStudent,
      classSlotId: slotId,
      date,
      type: "MAKEUP",
      creditId: await grantTestCredit(pg.db, makeupStudent),
    }, NOW);
    const experimental = await createBooking(pg.db, {
      studentId: experimentalStudent,
      classSlotId: slotId,
      date,
      type: "EXPERIMENTAL",
    }, NOW);
    expect(makeup.ok && experimental.ok).toBe(true);
    if (!makeup.ok || !experimental.ok) return;

    await pg.db
      .update(bookings)
      .set({ status: "CANCELADA", cancelledBy: "ESTUDIO", cancelledAt: NOW })
      .where(eq(bookings.id, makeup.value.id));
    await pg.db
      .update(bookings)
      .set({ status: "CANCELADA", cancelledBy: "ESTUDIO", cancelledAt: NOW })
      .where(eq(bookings.id, experimental.value.id));

    const listed = await listOccurrences(pg.db, { from: date, to: date, now: NOW });
    expect(listed.ok).toBe(true);
    if (!listed.ok) return;
    expect(listed.value[0].notices).toEqual([]);
  });

  it("reads an active avulsa with its channel and single count", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 4 });
    const date = "2026-11-17";
    const [studentId] = await createStudents(pg.db, 1);
    await pg.db
      .update(students)
      .set({ status: "AVULSO", birthDate: null, planId: null })
      .where(eq(students.id, studentId));
    const booked = await createBooking(
      pg.db,
      {
        studentId,
        classSlotId: slotId,
        date,
        type: "SINGLE",
        accessChannel: "WELLHUB",
      },
      NOW,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    const listed = await listOccurrences(pg.db, { from: date, to: date, now: NOW });
    expect(listed.ok).toBe(true);
    if (!listed.ok) return;
    const occurrence = listed.value[0];
    expect(occurrence.composition.singleCount).toBe(1);
    expect(occurrence.composition.availableSpots).toBe(3);
    expect(occurrence.participants).toEqual([
      {
        id: studentId,
        name: expect.any(String),
        kind: "avulsa",
        accessChannel: "WELLHUB",
        studentId,
        bookingId: booked.value.id,
      },
    ]);
    expect(occurrence.notices).toEqual([]);
  });

  it("reads an avulsa notice with its channel and no credit", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 4 });
    const date = "2026-11-17";
    const [studentId] = await createStudents(pg.db, 1);
    const booked = await createBooking(
      pg.db,
      {
        studentId,
        classSlotId: slotId,
        date,
        type: "SINGLE",
        accessChannel: "TOTALPASS",
      },
      NOW,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    const start = studioDateTimeToInstant(date, "19:00:00");
    const lateNotice = await registerBookingNonAttendance(
      pg.db,
      { bookingId: booked.value.id, adminLabel: "Admin" },
      new Date(start.getTime() - (23 * 60 + 30) * 60 * 1000),
    );
    expect(lateNotice.ok).toBe(true);

    const listed = await listOccurrences(pg.db, { from: date, to: date, now: NOW });
    expect(listed.ok).toBe(true);
    if (!listed.ok) return;
    const occurrence = listed.value[0];
    expect(occurrence.participants).toEqual([]);
    expect(occurrence.composition.singleCount).toBe(0);
    expect(occurrence.composition.availableSpots).toBe(4);
    expect(occurrence.notices).toEqual([
      {
        id: booked.value.id,
        studentId,
        name: expect.any(String),
        status: "FALTA",
        bookingType: "SINGLE",
        accessChannel: "TOTALPASS",
        creditId: null,
        creditStatus: null,
        creditExpiresAt: null,
      },
    ]);
    expect(await pg.db.select().from(credits)).toHaveLength(0);
  });

  it("cancels an avulsa by the studio without credit and keeps it out of notices", async () => {
    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 4 });
    const date = "2026-11-17";
    const [studentId] = await createStudents(pg.db, 1);
    const booked = await createBooking(
      pg.db,
      {
        studentId,
        classSlotId: slotId,
        date,
        type: "SINGLE",
        accessChannel: "STUDIO",
      },
      NOW,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    const listed = await listOccurrences(pg.db, { from: date, to: date, now: NOW });
    expect(listed.ok).toBe(true);
    if (!listed.ok) return;
    const sessionId = listed.value[0].sessionId;

    const cancelled = await cancelOccurrenceByStudio(pg.db, { classSessionId: sessionId }, NOW);
    expect(cancelled.ok).toBe(true);
    if (cancelled.ok) {
      expect(cancelled.value.cancelledBookings).toBe(1);
      expect(cancelled.value.grantedCredits).toBe(0);
    }

    const relisted = await listOccurrences(pg.db, { from: date, to: date, now: NOW });
    expect(relisted.ok).toBe(true);
    if (!relisted.ok) return;
    const occurrence = relisted.value[0];
    expect(occurrence.sessionStatus).toBe("CANCELADA");
    expect(occurrence.studioCancelled).toBe(1);
    expect(occurrence.studioCredits).toBe(0);
    expect(occurrence.notices).toEqual([]);
    expect(occurrence.participants).toEqual([]);
    expect(occurrence.composition.singleCount).toBe(0);
    expect(occurrence.composition.availableSpots).toBe(4);
    expect(await pg.db.select().from(credits)).toHaveLength(0);
  });
});
