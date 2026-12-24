import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  bookings,
  classDateBlocks,
  classSessions,
  classSlots,
  classTypes,
  credits,
  fixedEnrollments,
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
import { getOccurrenceComposition } from "../../../bookings/services/composition";
import { listStudentBookings } from "../../../bookings/services/bookings";
import { materializeSession } from "../../../bookings/services/sessions";
import {
  addDays,
  nextOccurrence,
  studioDateTimeToInstant,
  todayInStudio,
} from "../../../classes/domain/occurrences";
import { grantCredit, listStudentCredits } from "../../../credits/services/credits";
import { createEnrollment } from "../../../students/services/enrollments";
import {
  MAKEUP_EMPTY_MESSAGES,
  makeupBookedMessage,
  STUDENT_MAKEUP_ERROR_MESSAGES,
} from "../../domain/makeup";
import { cancelMakeupFeedback } from "../../domain/presentation";
import { getStudentCalendarAgenda } from "../calendar";
import { getStudentHome } from "../home";
import {
  bookMakeupAsStudent,
  cancelMakeupAsStudent,
  getStudentMakeupOptions,
  getStudentMakeupOptionsInWindow,
} from "../makeups";

// ALU-56 a ALU-79: servicos da reposicao do aluno.

const DAY_MS = 24 * 60 * 60 * 1000;

describe("student makeup", () => {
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

  function atStudio(day: string, time: string): Date {
    return studioDateTimeToInstant(day, time);
  }

  function endOfDay(day: string): Date {
    return new Date(atStudio(day, "23:59:59").getTime() + 999);
  }

  function plusOneHour(time: string): string {
    const [hour, minute, second] = time.split(":").map(Number);
    const next = String((hour + 1) % 24).padStart(2, "0");
    return `${next}:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}`;
  }

  async function createClass(
    weekday: number,
    startTime = "19:00:00",
    capacity = 8,
  ) {
    const created = await createTestClass(pg.db, {
      weekday,
      capacity,
      startTime,
      endTime: plusOneHour(startTime),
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
  ) {
    const generatedAt = new Date(expiresAt.getTime() - 10 * DAY_MS);
    const result = await grantCredit(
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
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.error);
    return result.value.credit;
  }

  async function storedCredit(id: string) {
    const [row] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, id));
    return row;
  }

  async function composition(
    classSlotId: string,
    sessionDate: string,
    capacity = 8,
  ) {
    const [session] = await pg.db
      .select()
      .from(classSessions)
      .where(eq(classSessions.classSlotId, classSlotId));
    return getOccurrenceComposition(pg.db, {
      classSlotId,
      sessionId: session?.sessionDate === sessionDate ? session.id : null,
      date: sessionDate,
      capacity,
    });
  }

  /** Agenda uma reposicao valida e devolve os dados para cancelar. */
  async function bookOne() {
    const slot = await createClass(3, "19:00:00", 8);
    const [studentId] = await createStudents(pg.db, 1);
    const credit = await grantCreditUntil(
      studentId,
      endOfDay(addDays(date, 5)),
    );
    const bookingNow = atStudio(addDays(date, -2), "09:00:00");
    const booked = await bookMakeupAsStudent(
      pg.db,
      {
        studentId,
        classSlotId: slot.slotId,
        date,
        creditId: credit.id,
      },
      bookingNow,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) throw new Error(booked.error);
    return {
      slot,
      studentId,
      credit,
      booked: booked.value,
      bookingNow,
      startInstant: atStudio(date, "19:00:00"),
    };
  }

  it("lists only future AGENDADA occurrences with a free spot and eligibility", async () => {
    const now = atStudio(date, "09:00:00");
    const [studentId] = await createStudents(pg.db, 1);
    const credit = await grantCreditUntil(
      studentId,
      endOfDay(addDays(date, 1)),
    );

    const openEarly = await createClass(3, "10:00:00", 8);
    const openLate = await createClass(3, "19:00:00", 8);
    await createClass(3, "08:00:00", 8); // ja comecou
    const blocked = await createClass(3, "10:30:00", 8);
    await pg.db.insert(classDateBlocks).values({
      classSlotId: blocked.slotId,
      sessionDate: date,
      reason: "Feriado de teste",
    });
    const cancelled = await createClass(3, "11:00:00", 8);
    const cancelledSession = await materializeSession(
      pg.db,
      { classSlotId: cancelled.slotId, date },
      now,
    );
    expect(cancelledSession.ok).toBe(true);
    await pg.db
      .update(classSessions)
      .set({ status: "CANCELADA", updatedAt: now })
      .where(
        eq(
          classSessions.id,
          cancelledSession.ok ? cancelledSession.value.id : "",
        ),
      );

    const full = await createClass(3, "12:00:00", 1);
    const [otherStudent] = await createStudents(pg.db, 1);
    const enrollment = await createEnrollment(
      pg.db,
      { studentId: otherStudent, classSlotId: full.slotId, startDate: date },
      now,
    );
    expect(enrollment.ok).toBe(true);

    const nextDay = await createClass(4, "10:00:00", 8);
    await createClass(5, "10:00:00", 8); // fora da janela do credito
    const inactive = await createClass(3, "13:00:00", 8);
    await pg.db
      .update(classSlots)
      .set({ status: "INATIVA" })
      .where(eq(classSlots.id, inactive.slotId));

    const flow = await getStudentMakeupOptions(pg.db, studentId, now);

    expect(flow.emptyReason).toBeNull();
    expect(flow.options).toHaveLength(3);
    expect(flow.options.map((option) => option.classSlotId)).toEqual([
      openEarly.slotId,
      openLate.slotId,
      nextDay.slotId,
    ]);
    expect(flow.options.map((option) => option.date)).toEqual([
      date,
      date,
      addDays(date, 1),
    ]);
    expect(flow.options.map((option) => option.startTime)).toEqual([
      "10:00:00",
      "19:00:00",
      "10:00:00",
    ]);
    const first = flow.options[0];
    expect(first).toEqual({
      classSlotId: openEarly.slotId,
      date,
      startTime: "10:00:00",
      endTime: "11:00:00",
      classTypeName: openEarly.classTypeName,
      capacity: 8,
      availableSpots: 8,
      creditId: credit.id,
      creditExpiresAt: credit.expiresAt,
    });
    expect(flow.options[2].date).toBe(addDays(date, 1));
    expect(flow.options[2].creditId).toBe(credit.id);
  });

  it("returns windowed makeup options only inside the requested future credit range", async () => {
    const now = atStudio(date, "09:00:00");
    const [studentId] = await createStudents(pg.db, 1);

    expect(
      await getStudentMakeupOptionsInWindow(
        pg.db,
        studentId,
        { from: date, to: addDays(date, 6) },
        now,
      ),
    ).toEqual([]);

    const credit = await grantCreditUntil(studentId, endOfDay(addDays(date, 2)));
    const tuesday = await createClass(3, "10:00:00", 8);
    const wednesday = await createClass(4, "10:00:00", 8);
    await createClass(5, "10:00:00", 8);

    const tuesdayOnly = await getStudentMakeupOptionsInWindow(
      pg.db,
      studentId,
      { from: addDays(date, -4), to: date },
      now,
    );
    expect(tuesdayOnly).toEqual([
      {
        classSlotId: tuesday.slotId,
        date,
        startTime: "10:00:00",
        endTime: "11:00:00",
        classTypeName: tuesday.classTypeName,
        capacity: 8,
        availableSpots: 8,
        creditId: credit.id,
        creditExpiresAt: credit.expiresAt,
      },
    ]);

    const wednesdayOnly = await getStudentMakeupOptionsInWindow(
      pg.db,
      studentId,
      { from: addDays(date, 1), to: addDays(date, 1) },
      now,
    );
    expect(wednesdayOnly.map((option) => option.classSlotId)).toEqual([
      wednesday.slotId,
    ]);

    expect(
      await getStudentMakeupOptionsInWindow(
        pg.db,
        studentId,
        { from: addDays(date, -3), to: addDays(date, -1) },
        now,
      ),
    ).toEqual([]);
    expect(
      await getStudentMakeupOptionsInWindow(
        pg.db,
        studentId,
        { from: addDays(date, 4), to: addDays(date, 12) },
        now,
      ),
    ).toEqual([]);
    expect(
      await getStudentMakeupOptionsInWindow(
        pg.db,
        studentId,
        { from: addDays(date, 2), to: date },
        now,
      ),
    ).toEqual([]);
  });

  it("applies weekly limit, same-day class, full and unavailable filters in windowed options", async () => {
    const now = atStudio(date, "09:00:00");
    const tuesdaySlot = await createClass(3, "10:00:00", 8);
    const wednesdaySlot = await createClass(4, "10:00:00", 8);
    await createClass(5, "10:00:00", 8);
    const [weeklyStudent] = await createStudents(pg.db, 1);
    const weeklyCredits = await Promise.all([
      grantCreditUntil(weeklyStudent, endOfDay(addDays(date, 10))),
      grantCreditUntil(weeklyStudent, endOfDay(addDays(date, 11))),
      grantCreditUntil(weeklyStudent, endOfDay(addDays(date, 12))),
    ]);
    for (const [index, slotId, bookedDate] of [
      [0, tuesdaySlot.slotId, date],
      [1, wednesdaySlot.slotId, addDays(date, 1)],
    ] as const) {
      const booked = await bookMakeupAsStudent(
        pg.db,
        {
          studentId: weeklyStudent,
          classSlotId: slotId,
          date: bookedDate,
          creditId: weeklyCredits[index].id,
        },
        now,
      );
      expect(booked.ok).toBe(true);
    }
    expect(
      await getStudentMakeupOptionsInWindow(
        pg.db,
        weeklyStudent,
        { from: addDays(date, 2), to: addDays(date, 2) },
        now,
      ),
    ).toEqual([]);

    // Aula ativa no dia bloqueia a janela daquele dia
    await clearTables(pg.db);
    const fixedSlot = await createClass(3, "18:00:00", 8);
    await createClass(3, "19:00:00", 8);
    const [fixedStudent] = await createStudents(pg.db, 1);
    const fixedCredit = await grantCreditUntil(
      fixedStudent,
      endOfDay(addDays(date, 1)),
    );
    const enrollment = await createEnrollment(
      pg.db,
      { studentId: fixedStudent, classSlotId: fixedSlot.slotId, startDate: date },
      now,
    );
    expect(enrollment.ok).toBe(true);
    expect(
      await getStudentMakeupOptionsInWindow(
        pg.db,
        fixedStudent,
        { from: date, to: date },
        now,
      ),
    ).toEqual([]);
    expect(fixedCredit.id).toBeTruthy();

    // Ocorrencia lotada
    await clearTables(pg.db);
    const fullSlot = await createClass(3, "19:00:00", 1);
    const [buyer, occupant] = await createStudents(pg.db, 2);
    await grantCreditUntil(buyer, endOfDay(addDays(date, 1)));
    const occupantEnrollment = await createEnrollment(
      pg.db,
      { studentId: occupant, classSlotId: fullSlot.slotId, startDate: date },
      now,
    );
    expect(occupantEnrollment.ok).toBe(true);
    expect(
      await getStudentMakeupOptionsInWindow(
        pg.db,
        buyer,
        { from: date, to: date },
        now,
      ),
    ).toEqual([]);

    // Ocorrencias canceladas e bloqueadas nao aparecem
    await clearTables(pg.db);
    const cancelledSlot = await createClass(3, "19:00:00", 8);
    const blockedSlot = await createClass(4, "19:00:00", 8);
    const [unavailableStudent] = await createStudents(pg.db, 1);
    await grantCreditUntil(
      unavailableStudent,
      endOfDay(addDays(date, 2)),
    );
    const cancelledSession = await materializeSession(
      pg.db,
      { classSlotId: cancelledSlot.slotId, date },
      now,
    );
    expect(cancelledSession.ok).toBe(true);
    await pg.db
      .update(classSessions)
      .set({ status: "CANCELADA", updatedAt: now })
      .where(
        eq(
          classSessions.id,
          cancelledSession.ok ? cancelledSession.value.id : "",
        ),
      );
    await pg.db.insert(classDateBlocks).values({
      classSlotId: blockedSlot.slotId,
      sessionDate: addDays(date, 1),
      reason: "Feriado de teste",
    });
    expect(
      await getStudentMakeupOptionsInWindow(
        pg.db,
        unavailableStudent,
        { from: date, to: addDays(date, 1) },
        now,
      ),
    ).toEqual([]);
  });

  it("offers only classes starting before at least one available credit expires", async () => {
    const now = atStudio(date, "09:00:00");
    const tuesdaySlot = await createClass(3, "19:00:00", 8);
    await createClass(4, "19:00:00", 8); // quarta, depois do vencimento
    const [studentId] = await createStudents(pg.db, 1);
    const credit = await grantCreditUntil(studentId, endOfDay(date));

    const flow = await getStudentMakeupOptions(pg.db, studentId, now);
    expect(flow.emptyReason).toBeNull();
    expect(flow.options).toHaveLength(1);
    expect(flow.options[0].classSlotId).toBe(tuesdaySlot.slotId);
    expect(flow.options[0].creditId).toBe(credit.id);

    // Credito ainda disponivel agora, mas vence antes do inicio da aula
    await pg.db
      .update(credits)
      .set({ expiresAt: atStudio(date, "18:59:59") })
      .where(eq(credits.id, credit.id));

    const blockedFlow = await getStudentMakeupOptions(pg.db, studentId, now);
    expect(blockedFlow.options).toEqual([]);
    expect(blockedFlow.emptyReason).toBe(
      MAKEUP_EMPTY_MESSAGES.occurrenceUnavailable,
    );
  });

  it("creates a MAKEUP booking and occupies the spot", async () => {
    const slot = await createClass(3, "19:00:00", 8);
    const [studentId] = await createStudents(pg.db, 1);
    const credit = await grantCreditUntil(
      studentId,
      endOfDay(addDays(date, 1)),
    );
    const now = atStudio(date, "09:00:00");

    const result = await bookMakeupAsStudent(
      pg.db,
      {
        studentId,
        classSlotId: slot.slotId,
        date,
        creditId: credit.id,
      },
      now,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toMatchObject({
      classSlotId: slot.slotId,
      date,
      startTime: "19:00:00",
      endTime: "20:00:00",
      classTypeName: slot.classTypeName,
      creditId: credit.id,
      creditStatus: "RESERVADO",
      creditExpiresAt: credit.expiresAt,
    });
    expect(result.value.message).toBe(
      makeupBookedMessage({
        date,
        startTime: "19:00:00",
        classTypeName: slot.classTypeName,
      }),
    );

    const [storedBooking] = await pg.db.select().from(bookings);
    expect(storedBooking.id).toBe(result.value.bookingId);
    expect(storedBooking.classSessionId).toBe(result.value.sessionId);
    expect(storedBooking.studentId).toBe(studentId);
    expect(storedBooking.bookingType).toBe("MAKEUP");
    expect(storedBooking.status).toBe("ATIVA");

    const occ = await composition(slot.slotId, date, 8);
    expect(occ.makeupCount).toBe(1);
    expect(occ.availableSpots).toBe(7);

    const stored = await storedCredit(credit.id);
    expect(stored.status).toBe("RESERVADO");
    expect(stored.usedBookingId).toBe(storedBooking.id);
  });

  it("reserves the available credit that expires first", async () => {
    const slot = await createClass(3, "19:00:00", 8);
    const [studentId] = await createStudents(pg.db, 1);
    const now = atStudio(date, "09:00:00");
    const earlier = await grantCreditUntil(
      studentId,
      atStudio(date, "23:00:00"),
    );
    const later = await grantCreditUntil(
      studentId,
      endOfDay(addDays(date, 5)),
    );

    // O aluno informa o credito que vence depois; o servico reserva o mais antigo
    const result = await bookMakeupAsStudent(
      pg.db,
      {
        studentId,
        classSlotId: slot.slotId,
        date,
        creditId: later.id,
      },
      now,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.creditId).toBe(earlier.id);
    expect(result.value.creditExpiresAt.toISOString()).toBe(
      earlier.expiresAt.toISOString(),
    );

    const storedEarlier = await storedCredit(earlier.id);
    expect(storedEarlier.status).toBe("RESERVADO");
    expect(storedEarlier.usedBookingId).toBe(result.value.bookingId);
    const storedLater = await storedCredit(later.id);
    expect(storedLater.status).toBe("DISPONIVEL");
    expect(storedLater.usedBookingId).toBeNull();
  });

  it("exposes a new booking in home and calendar on next render", async () => {
    const slot = await createClass(3, "19:00:00", 8);
    const [studentId] = await createStudents(pg.db, 1);
    const now = atStudio(date, "09:00:00");
    const credit = await grantCreditUntil(
      studentId,
      endOfDay(addDays(date, 1)),
    );

    const result = await bookMakeupAsStudent(
      pg.db,
      {
        studentId,
        classSlotId: slot.slotId,
        date,
        creditId: credit.id,
      },
      now,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const studentBookings = await listStudentBookings(pg.db, studentId);
    expect(studentBookings).toHaveLength(1);
    expect(studentBookings[0]).toMatchObject({
      id: result.value.bookingId,
      classSlotId: slot.slotId,
      bookingType: "MAKEUP",
      status: "ATIVA",
      date,
      startTime: "19:00:00",
      endTime: "20:00:00",
      classTypeName: slot.classTypeName,
    });

    const homeAfter = await getStudentHome(pg.db, studentId, now);
    expect(homeAfter.makeups).toHaveLength(1);
    expect(homeAfter.makeups[0]).toMatchObject({
      bookingId: result.value.bookingId,
      date,
      startTime: "19:00:00",
      endTime: "20:00:00",
      classTypeName: slot.classTypeName,
    });

    const calendarAfter = await getStudentCalendarAgenda(
      pg.db,
      studentId,
      { view: "dia", date, from: date, to: date },
      now,
    );
    expect(calendarAfter.days).toHaveLength(1);
    const bookedOccurrences = calendarAfter.days[0].occurrences.filter(
      (occurrence) => occurrence.own,
    );
    expect(bookedOccurrences).toHaveLength(1);
    expect(bookedOccurrences[0]).toMatchObject({
      date,
      startTime: "19:00:00",
      endTime: "20:00:00",
      classTypeName: slot.classTypeName,
      own: true,
      ownTypeLabel: "Aula extra",
      status: "AGENDADA",
      statusLabel: "Agendada",
    });
    expect(bookedOccurrences[0].cancelMakeupBookingId).toBe(
      result.value.bookingId,
    );

    const creditsAfter = await listStudentCredits(pg.db, studentId, now);
    expect(creditsAfter).toHaveLength(1);
    expect(creditsAfter[0].status).toBe("RESERVADO");
    expect(creditsAfter[0].usedBookingId).toBe(result.value.bookingId);

    const nextFlow = await getStudentMakeupOptions(pg.db, studentId, now);
    expect(nextFlow.options).toEqual([]);
    expect(nextFlow.emptyReason).toBe(MAKEUP_EMPTY_MESSAGES.noCredit);
  });

  it("refuses a makeup in a week with two active makeups even with a credit", async () => {
    const tuesdaySlot = await createClass(3, "19:00:00", 8);
    const wednesdaySlot = await createClass(4, "19:00:00", 8);
    const thursdaySlot = await createClass(5, "19:00:00", 8);
    const [studentId] = await createStudents(pg.db, 1);
    const now = atStudio(date, "09:00:00");
    const creditsGranted = await Promise.all([
      grantCreditUntil(studentId, endOfDay(addDays(date, 10))),
      grantCreditUntil(studentId, endOfDay(addDays(date, 11))),
      grantCreditUntil(studentId, endOfDay(addDays(date, 12))),
    ]);

    const first = await bookMakeupAsStudent(
      pg.db,
      {
        studentId,
        classSlotId: tuesdaySlot.slotId,
        date,
        creditId: creditsGranted[0].id,
      },
      now,
    );
    expect(first.ok).toBe(true);
    const second = await bookMakeupAsStudent(
      pg.db,
      {
        studentId,
        classSlotId: wednesdaySlot.slotId,
        date: addDays(date, 1),
        creditId: creditsGranted[1].id,
      },
      now,
    );
    expect(second.ok).toBe(true);

    const third = await bookMakeupAsStudent(
      pg.db,
      {
        studentId,
        classSlotId: thursdaySlot.slotId,
        date: addDays(date, 2),
        creditId: creditsGranted[2].id,
      },
      now,
    );
    expect(third.ok).toBe(false);
    if (!third.ok) {
      expect(third.error).toBe(STUDENT_MAKEUP_ERROR_MESSAGES.weeklyLimit);
    }

    const storedBookings = await pg.db.select().from(bookings);
    expect(storedBookings).toHaveLength(2);
    const storedThird = await storedCredit(creditsGranted[2].id);
    expect(storedThird.status).toBe("DISPONIVEL");
    expect(storedThird.usedBookingId).toBeNull();
  });

  it("allows a makeup in a week after two makeups in another week", async () => {
    const tuesdaySlot = await createClass(3, "19:00:00", 8);
    const wednesdaySlot = await createClass(4, "19:00:00", 8);
    const nextTuesdaySlot = await createClass(3, "20:00:00", 8);
    const [studentId] = await createStudents(pg.db, 1);
    const now = atStudio(date, "09:00:00");
    const creditsGranted = await Promise.all([
      grantCreditUntil(studentId, endOfDay(addDays(date, 20))),
      grantCreditUntil(studentId, endOfDay(addDays(date, 21))),
      grantCreditUntil(studentId, endOfDay(addDays(date, 22))),
    ]);

    for (const [index, slotId, bookedDate] of [
      [0, tuesdaySlot.slotId, date],
      [1, wednesdaySlot.slotId, addDays(date, 1)],
      [2, nextTuesdaySlot.slotId, addDays(date, 7)],
    ] as const) {
      const result = await bookMakeupAsStudent(
        pg.db,
        {
          studentId,
          classSlotId: slotId,
          date: bookedDate,
          creditId: creditsGranted[index].id,
        },
        now,
      );
      expect(result.ok).toBe(true);
    }

    const storedBookings = await pg.db.select().from(bookings);
    expect(storedBookings).toHaveLength(3);
    for (const granted of creditsGranted) {
      expect((await storedCredit(granted.id)).status).toBe("RESERVADO");
    }
  });

  it("refuses a makeup on a date with an active fixed class or booking", async () => {
    // Aula fixa ativa no dia
    const fixedSlot = await createClass(3, "18:00:00", 8);
    const makeupSlot = await createClass(3, "19:00:00", 8);
    const [studentId] = await createStudents(pg.db, 1);
    const now = atStudio(date, "09:00:00");
    const credit = await grantCreditUntil(studentId, endOfDay(date));
    const enrollment = await createEnrollment(
      pg.db,
      { studentId, classSlotId: fixedSlot.slotId, startDate: date },
      now,
    );
    expect(enrollment.ok).toBe(true);

    const withFixed = await bookMakeupAsStudent(
      pg.db,
      {
        studentId,
        classSlotId: makeupSlot.slotId,
        date,
        creditId: credit.id,
      },
      now,
    );
    expect(withFixed.ok).toBe(false);
    if (!withFixed.ok) {
      expect(withFixed.error).toBe(
        STUDENT_MAKEUP_ERROR_MESSAGES.activeClassOnDate,
      );
    }
    expect(await pg.db.select().from(bookings)).toHaveLength(0);
    expect((await storedCredit(credit.id)).status).toBe("DISPONIVEL");

    // Reserva ativa no dia
    await clearTables(pg.db);
    const slotA = await createClass(3, "18:00:00", 8);
    const slotB = await createClass(3, "19:00:00", 8);
    const [secondStudent] = await createStudents(pg.db, 1);
    const creditA = await grantCreditUntil(secondStudent, endOfDay(date));
    const creditB = await grantCreditUntil(
      secondStudent,
      endOfDay(addDays(date, 1)),
    );
    const first = await bookMakeupAsStudent(
      pg.db,
      {
        studentId: secondStudent,
        classSlotId: slotA.slotId,
        date,
        creditId: creditA.id,
      },
      now,
    );
    expect(first.ok).toBe(true);

    const withBooking = await bookMakeupAsStudent(
      pg.db,
      {
        studentId: secondStudent,
        classSlotId: slotB.slotId,
        date,
        creditId: creditB.id,
      },
      now,
    );
    expect(withBooking.ok).toBe(false);
    if (!withBooking.ok) {
      expect(withBooking.error).toBe(
        STUDENT_MAKEUP_ERROR_MESSAGES.activeClassOnDate,
      );
    }
    expect(await pg.db.select().from(bookings)).toHaveLength(1);
    expect((await storedCredit(creditB.id)).status).toBe("DISPONIVEL");
  });

  it("refuses each ineligible booking with a clear reason and no side effects", async () => {
    // Entrada malformada
    const slot = await createClass(3, "19:00:00", 8);
    const [studentId] = await createStudents(pg.db, 1);
    const now = atStudio(date, "09:00:00");
    const validCredit = await grantCreditUntil(
      studentId,
      endOfDay(addDays(date, 1)),
    );

    const badSlot = await bookMakeupAsStudent(
      pg.db,
      { studentId, classSlotId: "x", date, creditId: validCredit.id },
      now,
    );
    expect(badSlot.ok).toBe(false);
    if (!badSlot.ok) {
      expect(badSlot.field).toBe("classSlotId");
      expect(badSlot.error).toBe(
        STUDENT_MAKEUP_ERROR_MESSAGES.unavailableOccurrence,
      );
    }
    const badCredit = await bookMakeupAsStudent(
      pg.db,
      { studentId, classSlotId: slot.slotId, date, creditId: "x" },
      now,
    );
    expect(badCredit.ok).toBe(false);
    if (!badCredit.ok) {
      expect(badCredit.error).toBe(
        STUDENT_MAKEUP_ERROR_MESSAGES.creditNotFound,
      );
    }
    const badDate = await bookMakeupAsStudent(
      pg.db,
      {
        studentId,
        classSlotId: slot.slotId,
        date: "2026-02-31",
        creditId: validCredit.id,
      },
      now,
    );
    expect(badDate.ok).toBe(false);
    if (!badDate.ok) {
      expect(badDate.error).toBe(
        STUDENT_MAKEUP_ERROR_MESSAGES.unavailableOccurrence,
      );
    }
    expect(await pg.db.select().from(bookings)).toHaveLength(0);
    expect((await storedCredit(validCredit.id)).status).toBe("DISPONIVEL");

    // Credito de outro aluno
    await clearTables(pg.db);
    const foreignSlot = await createClass(3, "19:00:00", 8);
    const [studentA, studentB] = await createStudents(pg.db, 2);
    const foreignCredit = await grantCreditUntil(
      studentB,
      endOfDay(addDays(date, 1)),
    );
    const foreign = await bookMakeupAsStudent(
      pg.db,
      {
        studentId: studentA,
        classSlotId: foreignSlot.slotId,
        date,
        creditId: foreignCredit.id,
      },
      now,
    );
    expect(foreign.ok).toBe(false);
    if (!foreign.ok) {
      expect(foreign.error).toBe(
        STUDENT_MAKEUP_ERROR_MESSAGES.creditNotFound,
      );
      expect(foreign.field).toBe("creditId");
    }
    expect(await pg.db.select().from(bookings)).toHaveLength(0);
    expect((await storedCredit(foreignCredit.id)).status).toBe("DISPONIVEL");

    // Credito vencido
    await clearTables(pg.db);
    const expiredSlot = await createClass(3, "19:00:00", 8);
    const [expiredStudent] = await createStudents(pg.db, 1);
    const expiredCredit = await grantCreditUntil(
      expiredStudent,
      atStudio(date, "08:00:00"),
    );
    const expired = await bookMakeupAsStudent(
      pg.db,
      {
        studentId: expiredStudent,
        classSlotId: expiredSlot.slotId,
        date,
        creditId: expiredCredit.id,
      },
      now,
    );
    expect(expired.ok).toBe(false);
    if (!expired.ok) {
      expect(expired.error).toBe(STUDENT_MAKEUP_ERROR_MESSAGES.noCredit);
    }
    expect(await pg.db.select().from(bookings)).toHaveLength(0);
    expect((await storedCredit(expiredCredit.id)).status).toBe("DISPONIVEL");

    // Credito ainda nao vencido, mas que vence antes do inicio da aula
    await clearTables(pg.db);
    const earlySlot = await createClass(3, "19:00:00", 8);
    const [earlyStudent] = await createStudents(pg.db, 1);
    const earlyCredit = await grantCreditUntil(
      earlyStudent,
      atStudio(date, "18:59:59"),
    );
    const early = await bookMakeupAsStudent(
      pg.db,
      {
        studentId: earlyStudent,
        classSlotId: earlySlot.slotId,
        date,
        creditId: earlyCredit.id,
      },
      now,
    );
    expect(early.ok).toBe(false);
    if (!early.ok) {
      expect(early.error).toBe(STUDENT_MAKEUP_ERROR_MESSAGES.noCredit);
    }
    expect(await pg.db.select().from(bookings)).toHaveLength(0);
    expect((await storedCredit(earlyCredit.id)).status).toBe("DISPONIVEL");

    // Ocorrencia cancelada
    await clearTables(pg.db);
    const cancelledSlot = await createClass(3, "19:00:00", 8);
    const [cancelledStudent] = await createStudents(pg.db, 1);
    const cancelledCredit = await grantCreditUntil(
      cancelledStudent,
      endOfDay(addDays(date, 1)),
    );
    const cancelledSession = await materializeSession(
      pg.db,
      { classSlotId: cancelledSlot.slotId, date },
      now,
    );
    expect(cancelledSession.ok).toBe(true);
    await pg.db
      .update(classSessions)
      .set({ status: "CANCELADA", updatedAt: now })
      .where(
        eq(
          classSessions.id,
          cancelledSession.ok ? cancelledSession.value.id : "",
        ),
      );
    const cancelled = await bookMakeupAsStudent(
      pg.db,
      {
        studentId: cancelledStudent,
        classSlotId: cancelledSlot.slotId,
        date,
        creditId: cancelledCredit.id,
      },
      now,
    );
    expect(cancelled.ok).toBe(false);
    if (!cancelled.ok) {
      expect(cancelled.error).toBe(
        STUDENT_MAKEUP_ERROR_MESSAGES.occurrenceCancelled,
      );
    }
    expect(await pg.db.select().from(bookings)).toHaveLength(0);
    expect((await storedCredit(cancelledCredit.id)).status).toBe(
      "DISPONIVEL",
    );

    // Ocorrencia bloqueada
    await clearTables(pg.db);
    const blockedSlot = await createClass(3, "19:00:00", 8);
    const [blockedStudent] = await createStudents(pg.db, 1);
    const blockedCredit = await grantCreditUntil(
      blockedStudent,
      endOfDay(addDays(date, 1)),
    );
    await pg.db.insert(classDateBlocks).values({
      classSlotId: blockedSlot.slotId,
      sessionDate: date,
      reason: "Feriado de teste",
    });
    const blocked = await bookMakeupAsStudent(
      pg.db,
      {
        studentId: blockedStudent,
        classSlotId: blockedSlot.slotId,
        date,
        creditId: blockedCredit.id,
      },
      now,
    );
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.error).toBe(
        STUDENT_MAKEUP_ERROR_MESSAGES.occurrenceCancelled,
      );
    }
    expect(await pg.db.select().from(bookings)).toHaveLength(0);
    expect((await storedCredit(blockedCredit.id)).status).toBe("DISPONIVEL");

    // Ocorrencia lotada
    await clearTables(pg.db);
    const fullSlot = await createClass(3, "19:00:00", 1);
    const [buyer, occupant] = await createStudents(pg.db, 2);
    const fullCredit = await grantCreditUntil(
      buyer,
      endOfDay(addDays(date, 1)),
    );
    const occupantEnrollment = await createEnrollment(
      pg.db,
      { studentId: occupant, classSlotId: fullSlot.slotId, startDate: date },
      now,
    );
    expect(occupantEnrollment.ok).toBe(true);
    const full = await bookMakeupAsStudent(
      pg.db,
      {
        studentId: buyer,
        classSlotId: fullSlot.slotId,
        date,
        creditId: fullCredit.id,
      },
      now,
    );
    expect(full.ok).toBe(false);
    if (!full.ok) {
      expect(full.error).toBe(
        STUDENT_MAKEUP_ERROR_MESSAGES.fullOccurrence,
      );
    }
    expect(await pg.db.select().from(bookings)).toHaveLength(0);
    expect((await storedCredit(fullCredit.id)).status).toBe("DISPONIVEL");

    // Data passada
    await clearTables(pg.db);
    const pastSlot = await createClass(3, "19:00:00", 8);
    const [pastStudent] = await createStudents(pg.db, 1);
    const pastCredit = await grantCreditUntil(
      pastStudent,
      endOfDay(addDays(date, 1)),
    );
    const past = await bookMakeupAsStudent(
      pg.db,
      {
        studentId: pastStudent,
        classSlotId: pastSlot.slotId,
        date: addDays(date, -7),
        creditId: pastCredit.id,
      },
      now,
    );
    expect(past.ok).toBe(false);
    if (!past.ok) {
      expect(past.error).toBe(
        STUDENT_MAKEUP_ERROR_MESSAGES.unavailableOccurrence,
      );
    }
    expect(await pg.db.select().from(bookings)).toHaveLength(0);
    expect((await storedCredit(pastCredit.id)).status).toBe("DISPONIVEL");

    // Aula ja iniciada
    await clearTables(pg.db);
    const startedSlot = await createClass(3, "19:00:00", 8);
    const [startedStudent] = await createStudents(pg.db, 1);
    const startedCredit = await grantCreditUntil(
      startedStudent,
      endOfDay(addDays(date, 1)),
    );
    const started = await bookMakeupAsStudent(
      pg.db,
      {
        studentId: startedStudent,
        classSlotId: startedSlot.slotId,
        date,
        creditId: startedCredit.id,
      },
      atStudio(date, "20:00:00"),
    );
    expect(started.ok).toBe(false);
    if (!started.ok) {
      expect(started.error).toBe(
        STUDENT_MAKEUP_ERROR_MESSAGES.occurrenceStarted,
      );
    }
    expect(await pg.db.select().from(bookings)).toHaveLength(0);
    expect((await storedCredit(startedCredit.id)).status).toBe("DISPONIVEL");
  });

  it("returns an empty flow with the blocking reason when no class is eligible", async () => {
    // Sem credito
    const slot = await createClass(3, "19:00:00", 8);
    const [studentId] = await createStudents(pg.db, 1);
    const now = atStudio(date, "09:00:00");
    const noCredit = await getStudentMakeupOptions(pg.db, studentId, now);
    expect(noCredit.options).toEqual([]);
    expect(noCredit.emptyReason).toBe(MAKEUP_EMPTY_MESSAGES.noCredit);

    // Sem turma ativa
    await clearTables(pg.db);
    const [noClassStudent] = await createStudents(pg.db, 1);
    await grantCreditUntil(noClassStudent, endOfDay(date));
    const noClass = await getStudentMakeupOptions(
      pg.db,
      noClassStudent,
      now,
    );
    expect(noClass.options).toEqual([]);
    expect(noClass.emptyReason).toBe(
      MAKEUP_EMPTY_MESSAGES.occurrenceUnavailable,
    );

    // Todas as ocorrencias lotadas
    await clearTables(pg.db);
    const fullSlot = await createClass(3, "19:00:00", 1);
    const [buyer, occupant] = await createStudents(pg.db, 2);
    const occupantEnrollment = await createEnrollment(
      pg.db,
      { studentId: occupant, classSlotId: fullSlot.slotId, startDate: date },
      now,
    );
    expect(occupantEnrollment.ok).toBe(true);
    await grantCreditUntil(buyer, endOfDay(addDays(date, 1)));
    const fullFlow = await getStudentMakeupOptions(pg.db, buyer, now);
    expect(fullFlow.options).toEqual([]);
    expect(fullFlow.emptyReason).toBe(
      MAKEUP_EMPTY_MESSAGES.fullOccurrence,
    );

    // Limite semanal atingido
    await clearTables(pg.db);
    const tuesdaySlot = await createClass(3, "19:00:00", 8);
    const wednesdaySlot = await createClass(4, "19:00:00", 8);
    const thursdaySlot = await createClass(5, "19:00:00", 8);
    const [weeklyStudent] = await createStudents(pg.db, 1);
    const weeklyCredits = await Promise.all([
      grantCreditUntil(weeklyStudent, endOfDay(addDays(date, 2))),
      grantCreditUntil(weeklyStudent, endOfDay(addDays(date, 3))),
      grantCreditUntil(weeklyStudent, endOfDay(addDays(date, 4))),
    ]);
    for (const [index, slotId, bookedDate] of [
      [0, tuesdaySlot.slotId, date],
      [1, wednesdaySlot.slotId, addDays(date, 1)],
    ] as const) {
      const booked = await bookMakeupAsStudent(
        pg.db,
        {
          studentId: weeklyStudent,
          classSlotId: slotId,
          date: bookedDate,
          creditId: weeklyCredits[index].id,
        },
        now,
      );
      expect(booked.ok).toBe(true);
    }
    const weeklyFlow = await getStudentMakeupOptions(
      pg.db,
      weeklyStudent,
      now,
    );
    expect(weeklyFlow.options).toEqual([]);
    expect(weeklyFlow.emptyReason).toBe(MAKEUP_EMPTY_MESSAGES.weeklyLimit);
    expect(thursdaySlot.slotId).toBeTruthy();

    // Aula ativa no dia
    await clearTables(pg.db);
    const fixedSlot = await createClass(3, "19:00:00", 8);
    const [fixedStudent] = await createStudents(pg.db, 1);
    const enrollment = await createEnrollment(
      pg.db,
      { studentId: fixedStudent, classSlotId: fixedSlot.slotId, startDate: date },
      now,
    );
    expect(enrollment.ok).toBe(true);
    await grantCreditUntil(fixedStudent, endOfDay(date));
    const fixedFlow = await getStudentMakeupOptions(
      pg.db,
      fixedStudent,
      now,
    );
    expect(fixedFlow.options).toEqual([]);
    expect(fixedFlow.emptyReason).toBe(
      MAKEUP_EMPTY_MESSAGES.activeClassOnDate,
    );

    // Ocorrencia de hoje ja comecou
    await clearTables(pg.db);
    await createClass(3, "09:00:00", 8);
    const [startedStudent] = await createStudents(pg.db, 1);
    await grantCreditUntil(startedStudent, endOfDay(date));
    const startedNow = atStudio(date, "10:00:00");
    const startedFlow = await getStudentMakeupOptions(
      pg.db,
      startedStudent,
      startedNow,
    );
    expect(startedFlow.options).toEqual([]);
    expect(startedFlow.emptyReason).toBe(
      MAKEUP_EMPTY_MESSAGES.occurrenceStarted,
    );
    expect(slot.slotId).toBeTruthy();
  });

  it("cancels a makeup at 24 hours or more and frees the spot", async () => {
    const { slot, studentId, credit, booked, startInstant } = await bookOne();
    const before = await composition(slot.slotId, date, 8);
    expect(before.makeupCount).toBe(1);
    expect(before.availableSpots).toBe(7);

    const cancelNow = new Date(startInstant.getTime() - 48 * 60 * 60 * 1000);
    const result = await cancelMakeupAsStudent(
      pg.db,
      { studentId, bookingId: booked.bookingId },
      cancelNow,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toMatchObject({
      bookingId: booked.bookingId,
      status: "CANCELADA",
      creditId: credit.id,
      creditStatus: "DISPONIVEL",
      creditEffect: "RETURNED",
      feedback: cancelMakeupFeedback("DISPONIVEL"),
    });
    expect(result.value.creditExpiresAt?.toISOString()).toBe(
      credit.expiresAt.toISOString(),
    );

    const [storedBooking] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, booked.bookingId));
    expect(storedBooking.status).toBe("CANCELADA");
    expect(storedBooking.cancelledBy).toBe("ALUNO");

    const after = await composition(slot.slotId, date, 8);
    expect(after.makeupCount).toBe(0);
    expect(after.availableSpots).toBe(8);
  });

  it("returns the same credit with its original expiry after a 24h cancellation", async () => {
    const { studentId, credit, booked, startInstant } = await bookOne();
    const cancelNow = new Date(startInstant.getTime() - 30 * 60 * 60 * 1000);

    const result = await cancelMakeupAsStudent(
      pg.db,
      { studentId, bookingId: booked.bookingId },
      cancelNow,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.creditId).toBe(credit.id);
    expect(result.value.creditStatus).toBe("DISPONIVEL");
    expect(result.value.creditExpiresAt?.toISOString()).toBe(
      credit.expiresAt.toISOString(),
    );

    const storedCredits = await pg.db.select().from(credits);
    expect(storedCredits).toHaveLength(1);
    expect(storedCredits[0].id).toBe(credit.id);
    expect(storedCredits[0].status).toBe("DISPONIVEL");
    expect(storedCredits[0].expiresAt.toISOString()).toBe(
      credit.expiresAt.toISOString(),
    );
    expect(storedCredits[0].usedBookingId).toBeNull();
  });

  it("records FALTA and frees the spot when cancelling under 24 hours", async () => {
    const { slot, studentId, booked, startInstant } = await bookOne();
    const cancelNow = new Date(startInstant.getTime() - (24 * 60 - 1) * 60 * 1000);

    const result = await cancelMakeupAsStudent(
      pg.db,
      { studentId, bookingId: booked.bookingId },
      cancelNow,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.status).toBe("FALTA");

    const [storedBooking] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, booked.bookingId));
    expect(storedBooking.status).toBe("FALTA");
    expect(storedBooking.cancelledBy).toBe("ALUNO");

    const after = await composition(slot.slotId, date, 8);
    expect(after.makeupCount).toBe(0);
    expect(after.availableSpots).toBe(8);
  });

  it("cancels the same credit with no new credit under 24 hours", async () => {
    const { studentId, credit, booked, startInstant } = await bookOne();
    const cancelNow = new Date(startInstant.getTime() - (24 * 60 - 1) * 60 * 1000);

    const result = await cancelMakeupAsStudent(
      pg.db,
      { studentId, bookingId: booked.bookingId },
      cancelNow,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.creditId).toBe(credit.id);
    expect(result.value.creditStatus).toBe("CANCELADO");
    expect(result.value.creditEffect).toBe("CANCELLED");
    expect(result.value.feedback).toBe(cancelMakeupFeedback("CANCELADO"));

    const storedCredits = await pg.db.select().from(credits);
    expect(storedCredits).toHaveLength(1);
    expect(storedCredits[0].id).toBe(credit.id);
    expect(storedCredits[0].status).toBe("CANCELADO");
  });

  it("returns the credit at exactly 24 hours", async () => {
    const { studentId, credit, booked, startInstant } = await bookOne();
    const cancelNow = new Date(startInstant.getTime() - 24 * 60 * 60 * 1000);

    const result = await cancelMakeupAsStudent(
      pg.db,
      { studentId, bookingId: booked.bookingId },
      cancelNow,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.status).toBe("CANCELADA");
    expect(result.value.creditId).toBe(credit.id);
    expect(result.value.creditStatus).toBe("DISPONIVEL");
    expect(result.value.creditEffect).toBe("RETURNED");
    expect(result.value.feedback).toBe(cancelMakeupFeedback("DISPONIVEL"));
    expect((await storedCredit(credit.id)).status).toBe("DISPONIVEL");
  });

  it("refuses foreign fixed inactive and started cancellations without changes", async () => {
    // Reserva de outro aluno
    const bookedSetup = await bookOne();
    const [foreignStudent] = await createStudents(pg.db, 1);
    const earlyCancel = new Date(
      bookedSetup.startInstant.getTime() - 48 * 60 * 60 * 1000,
    );
    const foreign = await cancelMakeupAsStudent(
      pg.db,
      { studentId: foreignStudent, bookingId: bookedSetup.booked.bookingId },
      earlyCancel,
    );
    expect(foreign.ok).toBe(false);
    if (!foreign.ok) {
      expect(foreign.error).toBe(
        STUDENT_MAKEUP_ERROR_MESSAGES.bookingNotFound,
      );
    }
    const [foreignBooking] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookedSetup.booked.bookingId));
    expect(foreignBooking.status).toBe("ATIVA");
    expect((await storedCredit(bookedSetup.credit.id)).status).toBe(
      "RESERVADO",
    );
    expect((await composition(bookedSetup.slot.slotId, date, 8)).makeupCount)
      .toBe(1);

    // Reserva que nao e reposicao (fixa)
    await clearTables(pg.db);
    const fixedSlot = await createClass(3, "19:00:00", 8);
    const [fixedStudent] = await createStudents(pg.db, 1);
    const fixedEnrollment = await createEnrollment(
      pg.db,
      { studentId: fixedStudent, classSlotId: fixedSlot.slotId, startDate: date },
      atStudio(date, "09:00:00"),
    );
    expect(fixedEnrollment.ok).toBe(true);
    const fixedSession = await materializeSession(
      pg.db,
      { classSlotId: fixedSlot.slotId, date },
      atStudio(date, "09:00:00"),
    );
    expect(fixedSession.ok).toBe(true);
    const [fixedBooking] = await pg.db
      .insert(bookings)
      .values({
        studentId: fixedStudent,
        classSessionId: fixedSession.ok ? fixedSession.value.id : "",
        bookingType: "FIXED",
        status: "ATIVA",
      })
      .returning();
    const fixed = await cancelMakeupAsStudent(
      pg.db,
      { studentId: fixedStudent, bookingId: fixedBooking.id },
      atStudio(addDays(date, -2), "19:00:00"),
    );
    expect(fixed.ok).toBe(false);
    if (!fixed.ok) {
      expect(fixed.error).toBe(STUDENT_MAKEUP_ERROR_MESSAGES.notMakeup);
    }
    const [storedFixed] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, fixedBooking.id));
    expect(storedFixed.status).toBe("ATIVA");

    // Reserva inativa (ja cancelada)
    await clearTables(pg.db);
    const cancelledSetup = await bookOne();
    const firstCancel = await cancelMakeupAsStudent(
      pg.db,
      {
        studentId: cancelledSetup.studentId,
        bookingId: cancelledSetup.booked.bookingId,
      },
      new Date(cancelledSetup.startInstant.getTime() - 48 * 60 * 60 * 1000),
    );
    expect(firstCancel.ok).toBe(true);
    const secondCancel = await cancelMakeupAsStudent(
      pg.db,
      {
        studentId: cancelledSetup.studentId,
        bookingId: cancelledSetup.booked.bookingId,
      },
      new Date(cancelledSetup.startInstant.getTime() - 48 * 60 * 60 * 1000),
    );
    expect(secondCancel.ok).toBe(false);
    if (!secondCancel.ok) {
      expect(secondCancel.error).toBe(
        STUDENT_MAKEUP_ERROR_MESSAGES.bookingNotActive,
      );
    }
    const [storedCancelled] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, cancelledSetup.booked.bookingId));
    expect(storedCancelled.status).toBe("CANCELADA");
    expect((await storedCredit(cancelledSetup.credit.id)).status).toBe(
      "DISPONIVEL",
    );

    // Aula ja iniciada
    await clearTables(pg.db);
    const startedSetup = await bookOne();
    const startedCancel = await cancelMakeupAsStudent(
      pg.db,
      {
        studentId: startedSetup.studentId,
        bookingId: startedSetup.booked.bookingId,
      },
      new Date(startedSetup.startInstant.getTime() + 60 * 60 * 1000),
    );
    expect(startedCancel.ok).toBe(false);
    if (!startedCancel.ok) {
      expect(startedCancel.error).toBe(
        STUDENT_MAKEUP_ERROR_MESSAGES.occurrenceStarted,
      );
    }
    const [storedStartedBooking] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, startedSetup.booked.bookingId));
    expect(storedStartedBooking.status).toBe("ATIVA");
    expect((await storedCredit(startedSetup.credit.id)).status).toBe(
      "RESERVADO",
    );
    expect((await composition(startedSetup.slot.slotId, date, 8)).makeupCount)
      .toBe(1);
  });

  it("accepts only one of two concurrent student cancellations", async () => {
    const { studentId, credit, booked, startInstant } = await bookOne();
    const cancelNow = new Date(startInstant.getTime() - 48 * 60 * 60 * 1000);

    const results = await Promise.all([
      cancelMakeupAsStudent(
        pg.db,
        { studentId, bookingId: booked.bookingId },
        cancelNow,
      ),
      cancelMakeupAsStudent(
        pg.db,
        { studentId, bookingId: booked.bookingId },
        cancelNow,
      ),
    ]);

    const accepted = results.filter((result) => result.ok);
    const refused = results.filter((result) => !result.ok);
    expect(accepted).toHaveLength(1);
    expect(refused).toHaveLength(1);
    if (!refused[0].ok) {
      expect(refused[0].error).toBe(
        STUDENT_MAKEUP_ERROR_MESSAGES.bookingNotActive,
      );
    }

    const [storedBooking] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, booked.bookingId));
    expect(storedBooking.status).toBe("CANCELADA");
    const storedCredits = await pg.db.select().from(credits);
    expect(storedCredits).toHaveLength(1);
    expect(storedCredits[0].id).toBe(credit.id);
    expect(storedCredits[0].status).toBe("DISPONIVEL");
  });

  it("confirms only one of two concurrent student bookings with the same credit", async () => {
    const tuesdaySlot = await createClass(3, "19:00:00", 8);
    const wednesdaySlot = await createClass(4, "19:00:00", 8);
    const [studentId] = await createStudents(pg.db, 1);
    const now = atStudio(date, "09:00:00");
    const credit = await grantCreditUntil(
      studentId,
      endOfDay(addDays(date, 5)),
    );

    const results = await Promise.all([
      bookMakeupAsStudent(
        pg.db,
        {
          studentId,
          classSlotId: tuesdaySlot.slotId,
          date,
          creditId: credit.id,
        },
        now,
      ),
      bookMakeupAsStudent(
        pg.db,
        {
          studentId,
          classSlotId: wednesdaySlot.slotId,
          date: addDays(date, 1),
          creditId: credit.id,
        },
        now,
      ),
    ]);

    const accepted = results.filter((result) => result.ok);
    expect(accepted).toHaveLength(1);
    const storedBookings = await pg.db.select().from(bookings);
    expect(storedBookings).toHaveLength(1);
    const stored = await storedCredit(credit.id);
    expect(stored.status).toBe("RESERVADO");
    expect(stored.usedBookingId).toBe(storedBookings[0].id);
  });
});
