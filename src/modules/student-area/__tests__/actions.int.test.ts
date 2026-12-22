import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  bookings,
  classSessions,
  classTypes,
  creditTransactions,
  credits,
  fixedEnrollments,
  users,
} from "../../../db/schema";
import {
  nextHeadersMock,
  resetAuthTestState,
} from "../../../test/auth";
import {
  clearTables,
  createStudents,
  createTestClass,
} from "../../../test/fixtures";
import {
  PostgresTestInstance,
  startPostgres,
} from "../../../test/postgres";
import { hashPassword } from "../../auth/domain/password";
import { releaseStudentAccess } from "../../auth/services/student-access";
import { setSessionCookie } from "../../auth/services/session";
import { getOccurrenceComposition } from "../../bookings/services/composition";
import {
  addDays,
  nextOccurrence,
  studioDateTimeToInstant,
  todayInStudio,
} from "../../classes/domain/occurrences";
import {
  absenceCreditExpiresAt,
  hoursUntilOccurrence,
} from "../../credits/domain/credit-rules";
import { grantCredit } from "../../credits/services/credits";
import { createEnrollment } from "../../students/services/enrollments";
import {
  bookMakeupAction,
  cancelMakeupAction,
  notifyFixedAbsenceAction,
} from "../actions";
import { STUDENT_MAKEUP_ERROR_MESSAGES } from "../domain/makeup";
import { cancelMakeupFeedback } from "../domain/presentation";
import { STUDENT_NOTICE_ERROR_MESSAGES } from "../services/notice";

// ALU-25 a ALU-27, ALU-42, ALU-43, ALU-50, ALU-54, ALU-58, ALU-60,
// ALU-67, ALU-70, ALU-76, ALU-78: actions da area do aluno derivam o ator
// da sessao, ignoram aluno forjado, recusam sessoes invalidas, entradas
// malformadas e credito/classe forjados sem efeitos, e devolvem os dados
// de confirmacao/feedback nos caminhos validos.

vi.mock("next/headers", () => nextHeadersMock());

const DAY_MS = 24 * 60 * 60 * 1000;
const START_TIME = "19:00:00";
const END_TIME = "20:00:00";

describe("student actions", () => {
  let pg: PostgresTestInstance;

  beforeAll(async () => {
    pg = await startPostgres();
    process.env.DATABASE_URL = pg.container.getConnectionUri();
    vi.resetModules();
  }, 180_000);

  beforeEach(async () => {
    await clearTables(pg.db);
    resetAuthTestState();
  });

  afterAll(async () => {
    const { db } = await import("../../../db");
    await db.$client.end();
    delete process.env.DATABASE_URL;
    await pg.pool.end();
    await pg.container.stop();
  });

  function atStudio(day: string, time: string): Date {
    return studioDateTimeToInstant(day, time);
  }

  function endOfDay(day: string): Date {
    return new Date(atStudio(day, "23:59:59").getTime() + 999);
  }

  /** Data da proxima ocorrencia do dia da semana com pelo menos 48h. */
  function safeDateFor(weekday: number): string {
    const now = new Date();
    const today = todayInStudio(now);
    let date = nextOccurrence({ weekday }, today);
    for (
      let step = 0;
      step < 3 && hoursUntilOccurrence(date, START_TIME, now) < 48;
      step += 1
    ) {
      date = nextOccurrence({ weekday }, addDays(date, 1));
    }
    return date;
  }

  async function createClass(
    weekday: number,
    startTime = START_TIME,
    endTime = END_TIME,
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
    return {
      ...created,
      classTypeName: classType?.name ?? "",
    };
  }

  async function createLinkedStudent() {
    const [studentId] = await createStudents(pg.db, 1);
    const released = await releaseStudentAccess(pg.db, { studentId });
    if (!released.ok) throw new Error(released.error);
    const [account] = await pg.db
      .select()
      .from(users)
      .where(eq(users.email, released.value.loginEmail));
    if (!account) throw new Error("conta de aluno ausente");
    return { studentId, account };
  }

  async function createOrphanAccount() {
    const suffix = Math.random().toString(16).slice(2, 10);
    const [account] = await pg.db
      .insert(users)
      .values({
        name: `Conta sem aluno ${suffix}`,
        email: `orfao-${suffix}@teste.com`,
        passwordHash: await hashPassword("SenhaTemp123!"),
        role: "ALUNO",
        mustChangePassword: false,
      })
      .returning();
    if (!account) throw new Error("conta orfa nao criada");
    return account;
  }

  async function signInStudent(
    accountId: string,
    options: { pending?: boolean } = {},
  ): Promise<void> {
    await setSessionCookie({
      id: accountId,
      role: "ALUNO",
      passwordChangeRequired: options.pending === true,
    });
  }

  async function signInAdmin(): Promise<void> {
    await setSessionCookie({
      id: "22222222-2222-4222-8222-222222222222",
      role: "ADMIN",
    });
  }

  async function enrollFixed(
    studentId: string,
    classSlotId: string,
    startDate: string,
  ): Promise<void> {
    const enrollment = await createEnrollment(pg.db, {
      studentId,
      classSlotId,
      startDate,
    });
    expect(enrollment.ok).toBe(true);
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

  async function snapshot() {
    const [
      storedBookings,
      storedCredits,
      storedTransactions,
      storedFixed,
      storedSessions,
    ] = await Promise.all([
      pg.db.select().from(bookings),
      pg.db.select().from(credits),
      pg.db.select().from(creditTransactions),
      pg.db.select().from(fixedEnrollments),
      pg.db.select().from(classSessions),
    ]);
    return {
      storedBookings,
      storedCredits,
      storedTransactions,
      storedFixed,
      storedSessions,
    };
  }

  async function expectAllRefusedWithoutChanges(
    args: {
      classSlotId: string;
      date: string;
      creditId: string;
      bookingId: string;
    },
    expectedError: string,
  ): Promise<void> {
    const before = await snapshot();

    const notice = await notifyFixedAbsenceAction({
      classSlotId: args.classSlotId,
      date: args.date,
    });
    expect(notice).toEqual({ ok: false, error: expectedError });

    const booking = await bookMakeupAction({
      classSlotId: args.classSlotId,
      date: args.date,
      creditId: args.creditId,
    });
    expect(booking).toEqual({ ok: false, error: expectedError });

    const cancellation = await cancelMakeupAction({
      bookingId: args.bookingId,
    });
    expect(cancellation).toEqual({ ok: false, error: expectedError });

    expect(await snapshot()).toEqual(before);
  }

  it("ignores a forged student id sent by the browser", async () => {
    const linked = await createLinkedStudent();
    const [otherStudentId] = await createStudents(pg.db, 1);
    await signInStudent(linked.account.id);

    // Aviso: o id forjado do outro aluno nao desvia a escrita
    const noticeDate = safeDateFor(3);
    const noticeClass = await createClass(3);
    await enrollFixed(linked.studentId, noticeClass.slotId, noticeDate);
    const noticeInput = {
      classSlotId: noticeClass.slotId,
      date: noticeDate,
      studentId: otherStudentId,
    };
    const notice = await notifyFixedAbsenceAction(noticeInput);
    expect(notice.ok).toBe(true);
    if (!notice.ok) return;
    expect(notice.value.status).toBe("CANCELADA");

    const [storedNoticeBooking] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, notice.value.bookingId));
    expect(storedNoticeBooking.studentId).toBe(linked.studentId);
    const [storedNoticeCredit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, notice.value.creditId ?? ""));
    expect(storedNoticeCredit.studentId).toBe(linked.studentId);

    // Reposicao: o id forjado nao troca o dono da reserva nem do credito
    const makeupDate = safeDateFor(4);
    const makeupClass = await createClass(4);
    const credit = await grantCreditUntil(
      linked.studentId,
      endOfDay(addDays(makeupDate, 5)),
    );
    const bookInput = {
      classSlotId: makeupClass.slotId,
      date: makeupDate,
      creditId: credit.id,
      studentId: otherStudentId,
    };
    const booked = await bookMakeupAction(bookInput);
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    expect(booked.value.creditStatus).toBe("RESERVADO");

    const [storedMakeupBooking] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, booked.value.bookingId));
    expect(storedMakeupBooking.studentId).toBe(linked.studentId);
    expect(storedMakeupBooking.bookingType).toBe("MAKEUP");

    // Cancelamento: o id forjado nao impede cancelar a reposicao da sessao
    const cancelInput = {
      bookingId: booked.value.bookingId,
      studentId: otherStudentId,
    };
    const cancelled = await cancelMakeupAction(cancelInput);
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) return;
    expect(cancelled.value.status).toBe("CANCELADA");
    expect(cancelled.value.creditEffect).toBe("RETURNED");

    const otherBookings = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.studentId, otherStudentId));
    const otherCredits = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.studentId, otherStudentId));
    expect(otherBookings).toHaveLength(0);
    expect(otherCredits).toHaveLength(0);
  });

  it("refuses every student action for an unlinked ALUNO", async () => {
    const linked = await createLinkedStudent();
    const orphan = await createOrphanAccount();
    const noticeDate = safeDateFor(3);
    const noticeClass = await createClass(3);
    await enrollFixed(linked.studentId, noticeClass.slotId, noticeDate);
    const makeupDate = safeDateFor(4);
    const credit = await grantCreditUntil(
      linked.studentId,
      endOfDay(addDays(makeupDate, 5)),
    );

    await signInStudent(orphan.id);
    await expectAllRefusedWithoutChanges(
      {
        classSlotId: noticeClass.slotId,
        date: noticeDate,
        creditId: credit.id,
        bookingId: "33333333-3333-4333-8333-333333333333",
      },
      "Conta sem aluno vinculado",
    );
  });

  it("refuses notice, booking and cancellation without an ALUNO session", async () => {
    const linked = await createLinkedStudent();
    const noticeDate = safeDateFor(3);
    const noticeClass = await createClass(3);
    await enrollFixed(linked.studentId, noticeClass.slotId, noticeDate);
    const makeupDate = safeDateFor(4);
    const makeupClass = await createClass(4);
    const credit = await grantCreditUntil(
      linked.studentId,
      endOfDay(addDays(makeupDate, 5)),
    );

    await signInStudent(linked.account.id);
    const booked = await bookMakeupAction({
      classSlotId: makeupClass.slotId,
      date: makeupDate,
      creditId: credit.id,
    });
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    const args = {
      classSlotId: noticeClass.slotId,
      date: noticeDate,
      creditId: credit.id,
      bookingId: booked.value.bookingId,
    };

    // Sem sessao
    resetAuthTestState();
    await expectAllRefusedWithoutChanges(args, "Acesso não autorizado");

    // Sessao ADMIN
    resetAuthTestState();
    await signInAdmin();
    await expectAllRefusedWithoutChanges(args, "Acesso não autorizado");

    // Sessao ALUNO com troca de senha pendente
    resetAuthTestState();
    await signInStudent(linked.account.id, { pending: true });
    await expectAllRefusedWithoutChanges(
      args,
      "Troque a senha antes de continuar",
    );
  });

  it("refuses forged credit and class without changing booking spot or credits", async () => {
    const linked = await createLinkedStudent();
    const [otherStudentId] = await createStudents(pg.db, 1);
    await signInStudent(linked.account.id);
    const makeupDate = safeDateFor(4);
    const makeupClass = await createClass(4);
    const ownCredit = await grantCreditUntil(
      linked.studentId,
      endOfDay(addDays(makeupDate, 5)),
    );
    const foreignCredit = await grantCreditUntil(
      otherStudentId,
      endOfDay(addDays(makeupDate, 5)),
    );

    const compositionBefore = await getOccurrenceComposition(pg.db, {
      classSlotId: makeupClass.slotId,
      sessionId: null,
      date: makeupDate,
      capacity: 8,
    });
    expect(compositionBefore.availableSpots).toBe(8);
    const before = await snapshot();

    const forgedCredit = await bookMakeupAction({
      classSlotId: makeupClass.slotId,
      date: makeupDate,
      creditId: foreignCredit.id,
    });
    expect(forgedCredit).toEqual({
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.creditNotFound,
      field: "creditId",
    });

    const forgedClass = await bookMakeupAction({
      classSlotId: "99999999-9999-4999-8999-999999999999",
      date: makeupDate,
      creditId: ownCredit.id,
    });
    expect(forgedClass).toEqual({
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.unavailableOccurrence,
      field: "classSlotId",
    });

    expect(await snapshot()).toEqual(before);
    const compositionAfter = await getOccurrenceComposition(pg.db, {
      classSlotId: makeupClass.slotId,
      sessionId: null,
      date: makeupDate,
      capacity: 8,
    });
    expect(compositionAfter.availableSpots).toBe(8);
    const storedCredits = await pg.db.select().from(credits);
    expect(storedCredits.every((credit) => credit.status === "DISPONIVEL")).toBe(
      true,
    );
  });

  it("refuses malformed ids and dates without changing records", async () => {
    const linked = await createLinkedStudent();
    await signInStudent(linked.account.id);
    const before = await snapshot();

    const malformedNotice = await notifyFixedAbsenceAction({
      classSlotId: "nao-e-uuid",
      date: "2026-13-40",
    });
    expect(malformedNotice).toEqual({
      ok: false,
      error: STUDENT_NOTICE_ERROR_MESSAGES.invalidInput,
      field: "classSlotId",
    });

    const malformedNoticeDate = await notifyFixedAbsenceAction({
      classSlotId: "44444444-4444-4444-8444-444444444444",
      date: "2026-02-31",
    });
    expect(malformedNoticeDate).toEqual({
      ok: false,
      error: STUDENT_NOTICE_ERROR_MESSAGES.invalidInput,
      field: "date",
    });

    const malformedBooking = await bookMakeupAction({
      classSlotId: "44444444-4444-4444-8444-444444444444",
      date: "2026-02-31",
      creditId: "55555555-5555-4555-8555-555555555555",
    });
    expect(malformedBooking).toEqual({
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.unavailableOccurrence,
      field: "date",
    });

    const malformedCancellation = await cancelMakeupAction({
      bookingId: "nao-e-uuid",
    });
    expect(malformedCancellation).toEqual({
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.bookingNotFound,
      field: "bookingId",
    });

    const missingFields = await notifyFixedAbsenceAction({
      classSlotId: 123,
      date: null,
    } as unknown as { classSlotId: string; date: string });
    expect(missingFields).toEqual({
      ok: false,
      error: STUDENT_NOTICE_ERROR_MESSAGES.invalidInput,
      field: "classSlotId",
    });

    const missingBooking = await cancelMakeupAction({} as {
      bookingId: string;
    });
    expect(missingBooking).toEqual({
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.bookingNotFound,
      field: "bookingId",
    });

    expect(await snapshot()).toEqual(before);
  });

  it("registers notice, booking and cancellation with outcome data for the session student", async () => {
    const linked = await createLinkedStudent();
    await signInStudent(linked.account.id);

    // Aviso valido com 24h ou mais: CANCELADA + credito com vencimento
    const noticeDate = safeDateFor(3);
    const noticeClass = await createClass(3);
    await enrollFixed(linked.studentId, noticeClass.slotId, noticeDate);
    const notice = await notifyFixedAbsenceAction({
      classSlotId: noticeClass.slotId,
      date: noticeDate,
    });
    expect(notice.ok).toBe(true);
    if (!notice.ok) return;
    expect(notice.value.status).toBe("CANCELADA");
    expect(notice.value.bookingId).toBeTruthy();
    expect(notice.value.sessionId).toBeTruthy();
    expect(notice.value.classSlotId).toBe(noticeClass.slotId);
    expect(notice.value.date).toBe(noticeDate);
    expect(notice.value.creditId).not.toBeNull();
    expect(notice.value.creditExpiresAt?.toISOString()).toBe(
      absenceCreditExpiresAt(noticeDate).toISOString(),
    );

    const [noticeBooking] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, notice.value.bookingId));
    expect(noticeBooking.studentId).toBe(linked.studentId);
    expect(noticeBooking.bookingType).toBe("FIXED");
    expect(noticeBooking.status).toBe("CANCELADA");
    expect(noticeBooking.cancelledBy).toBe("ALUNO");

    // Reposicao valida: reserva MAKEUP + credito RESERVADO
    const makeupDate = safeDateFor(4);
    const makeupClass = await createClass(4);
    const credit = await grantCreditUntil(
      linked.studentId,
      endOfDay(addDays(makeupDate, 5)),
    );
    const booked = await bookMakeupAction({
      classSlotId: makeupClass.slotId,
      date: makeupDate,
      creditId: credit.id,
    });
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    expect(booked.value.bookingId).toBeTruthy();
    expect(booked.value.sessionId).toBeTruthy();
    expect(booked.value.classSlotId).toBe(makeupClass.slotId);
    expect(booked.value.date).toBe(makeupDate);
    expect(booked.value.startTime).toBe(START_TIME);
    expect(booked.value.endTime).toBe(END_TIME);
    expect(booked.value.classTypeName).toBe(makeupClass.classTypeName);
    expect(booked.value.creditId).toBe(credit.id);
    expect(booked.value.creditStatus).toBe("RESERVADO");
    expect(booked.value.creditExpiresAt.toISOString()).toBe(
      credit.expiresAt.toISOString(),
    );
    expect(booked.value.message).toBeTruthy();

    const [makeupBooking] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, booked.value.bookingId));
    expect(makeupBooking.studentId).toBe(linked.studentId);
    expect(makeupBooking.bookingType).toBe("MAKEUP");
    expect(makeupBooking.status).toBe("ATIVA");
    expect(makeupBooking.classSessionId).toBe(booked.value.sessionId);

    // Cancelamento valido com 24h ou mais: devolve o mesmo credito
    const cancelled = await cancelMakeupAction({
      bookingId: booked.value.bookingId,
    });
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) return;
    expect(cancelled.value.bookingId).toBe(booked.value.bookingId);
    expect(cancelled.value.sessionId).toBe(booked.value.sessionId);
    expect(cancelled.value.status).toBe("CANCELADA");
    expect(cancelled.value.creditId).toBe(credit.id);
    expect(cancelled.value.creditStatus).toBe("DISPONIVEL");
    expect(cancelled.value.creditExpiresAt?.toISOString()).toBe(
      credit.expiresAt.toISOString(),
    );
    expect(cancelled.value.creditEffect).toBe("RETURNED");
    expect(cancelled.value.feedback).toBe(cancelMakeupFeedback("DISPONIVEL"));

    const [cancelledBooking] = await pg.db
      .select()
      .from(bookings)
      .where(eq(bookings.id, booked.value.bookingId));
    expect(cancelledBooking.status).toBe("CANCELADA");
    const [returnedCredit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, credit.id));
    expect(returnedCredit.status).toBe("DISPONIVEL");
    expect(returnedCredit.expiresAt.toISOString()).toBe(
      credit.expiresAt.toISOString(),
    );
    const storedCredits = await pg.db.select().from(credits);
    expect(storedCredits).toHaveLength(2);
  });
});
