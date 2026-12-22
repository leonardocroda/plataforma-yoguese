// Reposicao: elegibilidade, agendamento pelo autoatendimento e pelo admin e
// cancelamento com devolucao do credito (CRD-17, CRD-19 a CRD-27).

import { and, eq, gt, isNull, lte, or } from "drizzle-orm";
import {
  bookings,
  classSessions,
  classSlots,
  fixedEnrollments,
  students,
} from "../../../db/schema";
import type { DbClient } from "../../bookings/services/sessions";
import {
  createBooking,
  type Booking,
} from "../../bookings/services/bookings";
import { getComposition } from "../../bookings/services/composition";
import { listActiveSlots } from "../../classes/services/classes";
import {
  occurrenceDates,
  weekdayOf,
} from "../../classes/domain/occurrences";
import {
  countWeeklyMakeups,
  weekKey,
} from "../domain/credit-week";
import {
  hoursUntilOccurrence,
  isCreditValidForDate,
} from "../domain/credit-rules";
import type { CreditStatus } from "../domain/credit-status";
import {
  listStudentCredits,
  type Credit,
  type StudentCredit,
} from "./credits";
import { registerBookingNonAttendance } from "./booking-cancellations";

export type { DbClient };

/** Maximo de reposicoes por semana no autoatendimento (PRD 6.4). */
export const WEEKLY_MAKEUP_LIMIT = 2;

export type MakeupInput = {
  studentId: string;
  classSlotId: string;
  date: string;
  /** Credito DISPONIVEL que a reposicao consome (CRD-18). */
  creditId: string;
};

export type MakeupResult =
  | { ok: true; value: Booking }
  | { ok: false; error: string; field?: string };

/**
 * Ha aula ativa do aluno na data? Conta vinculo fixo ativo cobrindo a data
 * (com a turma acontecendo naquele dia da semana e a ocorrencia nao
 * cancelada/bloqueada e sem aviso CANCELADA/FALTA do aluno) e reserva ATIVA
 * de qualquer tipo em ocorrencia AGENDADA (ALU-63, ALU-64).
 */
export async function hasActiveClassOnDate(
  db: DbClient,
  studentId: string,
  date: string,
): Promise<boolean> {
  const [fixed] = await db
    .select({ id: fixedEnrollments.id })
    .from(fixedEnrollments)
    .innerJoin(classSlots, eq(classSlots.id, fixedEnrollments.classSlotId))
    .leftJoin(
      classSessions,
      and(
        eq(classSessions.classSlotId, fixedEnrollments.classSlotId),
        eq(classSessions.sessionDate, date),
      ),
    )
    .leftJoin(
      bookings,
      and(
        eq(bookings.classSessionId, classSessions.id),
        eq(bookings.studentId, studentId),
        eq(bookings.bookingType, "FIXED"),
      ),
    )
    .where(
      and(
        eq(fixedEnrollments.studentId, studentId),
        eq(fixedEnrollments.status, "ATIVA"),
        eq(classSlots.status, "ATIVA"),
        lte(fixedEnrollments.startDate, date),
        or(
          isNull(fixedEnrollments.endDate),
          gt(fixedEnrollments.endDate, date),
        ),
        eq(classSlots.weekday, weekdayOf(date)),
        or(
          isNull(classSessions.id),
          eq(classSessions.status, "AGENDADA"),
        ),
        or(isNull(bookings.id), eq(bookings.status, "ATIVA")),
      ),
    )
    .limit(1);
  if (fixed) return true;

  const [activeBooking] = await db
    .select({ id: bookings.id })
    .from(bookings)
    .innerJoin(classSessions, eq(classSessions.id, bookings.classSessionId))
    .where(
      and(
        eq(bookings.studentId, studentId),
        eq(bookings.status, "ATIVA"),
        eq(classSessions.sessionDate, date),
        eq(classSessions.status, "AGENDADA"),
      ),
    )
    .limit(1);

  return Boolean(activeBooking);
}

/**
 * Reposicao pelo autoatendimento do aluno: 1 credito valido, no maximo 2
 * reposicoes ativas na semana da ocorrencia e uma aula por dia, com inicio
 * futuro (CRD-17, CRD-19, CRD-20, AD-011).
 */
export async function bookMakeupByStudent(
  db: DbClient,
  input: MakeupInput,
  now: Date = new Date(),
): Promise<MakeupResult> {
  return db.transaction(async (tx): Promise<MakeupResult> => {
    // Trava o aluno: duas reposicoes simultaneas do mesmo aluno nao se
    // cruzam e o limite da semana continua valendo
    await tx
      .select({ id: students.id })
      .from(students)
      .where(eq(students.id, input.studentId))
      .for("update");

    const weekly = await countStudentMakeups(tx, input.studentId, input.date);
    if (weekly >= WEEKLY_MAKEUP_LIMIT) {
      return {
        ok: false,
        error: `limite de ${WEEKLY_MAKEUP_LIMIT} reposicoes por semana atingido`,
        field: "date",
      };
    }

    // AD-011: uma aula por dia - vínculo fixo ativo ou reserva ativa
    if (await hasActiveClassOnDate(tx, input.studentId, input.date)) {
      return {
        ok: false,
        error: "aluno ja tem aula ativa nesta data",
        field: "date",
      };
    }

    // Aula ja iniciada nao aceita reposicao
    const [slot] = await tx
      .select({ startTime: classSlots.startTime })
      .from(classSlots)
      .where(eq(classSlots.id, input.classSlotId));
    if (
      slot &&
      hoursUntilOccurrence(input.date, slot.startTime, now) <= 0
    ) {
      return {
        ok: false,
        error: "aula ja iniciada: nao e possivel agendar reposicao",
        field: "date",
      };
    }

    return createBooking(
      tx,
      {
        studentId: input.studentId,
        classSlotId: input.classSlotId,
        date: input.date,
        type: "MAKEUP",
        creditId: input.creditId,
        adminLabel: "aluno",
      },
      now,
    );
  });
}

/**
 * Reposicao agendada pelo admin: exige 1 credito valido e nao aplica o
 * limite semanal (AD-019, CRD-21).
 */
export async function bookMakeupByAdmin(
  db: DbClient,
  input: MakeupInput,
  now: Date = new Date(),
): Promise<MakeupResult> {
  return createBooking(
    db,
    {
      studentId: input.studentId,
      classSlotId: input.classSlotId,
      date: input.date,
      type: "MAKEUP",
      creditId: input.creditId,
      adminLabel: "admin",
    },
    now,
  );
}

export type CancelMakeupInput = {
  bookingId: string;
};

export type CancelMakeupResult =
  | {
      ok: true;
      value: {
        booking: Booking;
        credit: Credit | null;
        creditStatus: CreditStatus | null;
      };
    }
  | { ok: false; error: string; field?: string };

/**
 * Cancela a reposicao do aluno: com 24h ou mais a reserva fica CANCELADA e o
 * credito volta a DISPONIVEL com o vencimento original (CRD-25); com menos de
 * 24h a reserva fica FALTA e o credito e cancelado definitivamente (CRD-26).
 * Cancelar reposicao nao gera credito novo (CRD-27).
 */
export async function cancelMakeup(
  db: DbClient,
  input: CancelMakeupInput,
  now: Date = new Date(),
): Promise<CancelMakeupResult> {
  const result = await registerBookingNonAttendance(
    db,
    { bookingId: input.bookingId, adminLabel: "aluno" },
    now,
  );
  if (!result.ok) return result;

  return {
    ok: true,
    value: {
      booking: result.value.booking,
      credit: result.value.credit,
      creditStatus: result.value.credit?.status ?? null,
    },
  };
}

export type CancelMakeupByStudentInput = {
  studentId: string;
  bookingId: string;
};

/**
 * Cancelamento de reposicao pelo proprio aluno: exige dono e tipo MAKEUP
 * (ALU-78), com 24h ou mais devolve o credito original e abaixo cancela o
 * credito, sempre sob os locks de ocorrencia e reserva (ALU-70 a ALU-79).
 */
export async function cancelMakeupByStudent(
  db: DbClient,
  input: CancelMakeupByStudentInput,
  now: Date = new Date(),
): Promise<CancelMakeupResult> {
  const result = await registerBookingNonAttendance(
    db,
    {
      bookingId: input.bookingId,
      adminLabel: "aluno",
      expectedStudentId: input.studentId,
      expectedBookingType: "MAKEUP",
    },
    now,
  );
  if (!result.ok) return result;

  return {
    ok: true,
    value: {
      booking: result.value.booking,
      credit: result.value.credit,
      creditStatus: result.value.credit?.status ?? null,
    },
  };
}

export type MakeupEligibility = {
  studentId: string;
  date: string;
  /** Semana (segunda a domingo) da ocorrencia da reposicao (AD-024). */
  week: string;
  weeklyMakeups: number;
  weeklyLimit: number;
  /** Creditos DISPONIVEL e validos do aluno. */
  credits: StudentCredit[];
  hasValidCredit: boolean;
  /** Ja existe aula ativa do aluno nesta data (ALU-63). */
  hasActiveClassOnDate: boolean;
  canBook: boolean;
  reason: string | null;
};

/**
 * Elegibilidade do aluno para agendar reposicao: credito valido disponivel,
 * semana da ocorrencia ainda comportando reposicao e sem aula ativa no dia
 * (CRD-24, AD-011).
 */
export async function getMakeupEligibility(
  db: DbClient,
  input: { studentId: string; date: string },
  now: Date = new Date(),
): Promise<MakeupEligibility> {
  const studentCredits = await listStudentCredits(db, input.studentId, now);
  // So conta o credito cujo vencimento cobre a data da reposicao (AD-047)
  const available = studentCredits.filter(
    (credit) =>
      credit.status === "DISPONIVEL" &&
      isCreditValidForDate(credit.expiresAt, input.date),
  );
  const weekly = await countStudentMakeups(db, input.studentId, input.date);
  const activeClassOnDate = await hasActiveClassOnDate(
    db,
    input.studentId,
    input.date,
  );
  const hasValidCredit = available.length > 0;
  const canBook =
    hasValidCredit && weekly < WEEKLY_MAKEUP_LIMIT && !activeClassOnDate;

  return {
    studentId: input.studentId,
    date: input.date,
    week: weekKey(input.date),
    weeklyMakeups: weekly,
    weeklyLimit: WEEKLY_MAKEUP_LIMIT,
    credits: available,
    hasValidCredit,
    hasActiveClassOnDate: activeClassOnDate,
    canBook,
    reason: canBook
      ? null
      : hasValidCredit
        ? weekly >= WEEKLY_MAKEUP_LIMIT
          ? `limite de ${WEEKLY_MAKEUP_LIMIT} reposicoes por semana atingido`
          : "aluno ja tem aula ativa nesta data"
        : "aluno nao tem credito disponivel",
  };
}

export type MakeupTarget = {
  classSlotId: string;
  classTypeId: string;
  classTypeName: string;
  weekday: number;
  startTime: string;
  endTime: string;
  availableSpots: number;
};

/**
 * Turmas-alvo da reposicao: so as turmas com vaga na data (CRD-24). A
 * reposicao vale em qualquer modalidade de turma (CRD-23).
 */
export async function listMakeupTargets(
  db: DbClient,
  input: { date: string },
  now: Date = new Date(),
): Promise<MakeupTarget[]> {
  const slots = await listActiveSlots(db);
  const targets: MakeupTarget[] = [];

  for (const slot of slots) {
    // A turma so tem ocorrencia no dia da semana dela
    if (occurrenceDates(slot, input.date, input.date).length === 0) continue;

    const composition = await getComposition(
      db,
      { classSlotId: slot.id, date: input.date },
      now,
    );
    if (!composition.ok) continue;
    if (composition.value.sessionStatus !== "AGENDADA") continue;
    if (composition.value.availableSpots <= 0) continue;

    targets.push({
      classSlotId: slot.id,
      classTypeId: slot.classTypeId,
      classTypeName: slot.classTypeName,
      weekday: slot.weekday,
      startTime: slot.startTime,
      endTime: slot.endTime,
      availableSpots: composition.value.availableSpots,
    });
  }

  return targets;
}

/**
 * Quantas reposicoes ativas do aluno caem na semana da ocorrencia (CRD-20).
 */
async function countStudentMakeups(
  db: DbClient,
  studentId: string,
  occurrenceDate: string,
): Promise<number> {
  const rows = await db
    .select({
      bookingType: bookings.bookingType,
      status: bookings.status,
      sessionDate: classSessions.sessionDate,
    })
    .from(bookings)
    .innerJoin(classSessions, eq(classSessions.id, bookings.classSessionId))
    .where(eq(bookings.studentId, studentId));

  return countWeeklyMakeups(rows, occurrenceDate);
}
