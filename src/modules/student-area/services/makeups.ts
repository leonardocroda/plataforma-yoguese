// Servicos da reposicao do aluno (ALU-56 a ALU-79): listagem de opcoes
// elegiveis, agendamento com o credito valido mais antigo e cancelamento
// com dono/tipo. Reutiliza as regras do modulo de creditos e a voz do aluno.

import { isUuid } from "../../shared/uuid";
import { isValidDate } from "../../students/domain/validators";
import {
  isDatePast,
  occurrenceDates,
  todayInStudio,
  weekdayOf,
} from "../../classes/domain/occurrences";
import { listActiveSlots } from "../../classes/services/classes";
import { getComposition } from "../../bookings/services/composition";
import {
  hoursUntilOccurrence,
  isCreditValidForOccurrence,
} from "../../credits/domain/credit-rules";
import type { CreditStatus } from "../../credits/domain/credit-status";
import { listStudentCredits } from "../../credits/services/credits";
import {
  bookMakeupByStudent,
  cancelMakeupByStudent,
  getMakeupEligibility,
} from "../../credits/services/makeups";
import {
  emptyMakeupReason,
  makeupBookedMessage,
  mapStudentMakeupError,
  selectEarliestValidCredit,
  STUDENT_MAKEUP_ERROR_MESSAGES,
  type MakeupEmptyFlags,
} from "../domain/makeup";
import { cancelMakeupFeedback } from "../domain/presentation";
import type { DbClient, ServiceResult } from "./notice";

export type { DbClient, ServiceResult };

export type MakeupOption = {
  classSlotId: string;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
  capacity: number;
  availableSpots: number;
  creditId: string;
  creditExpiresAt: Date;
};

export type MakeupFlow = {
  options: MakeupOption[];
  emptyReason: string | null;
};

export type BookMakeupAsStudentInput = {
  studentId: string;
  classSlotId: string;
  date: string;
  creditId: string;
};

export type MakeupOutcome = {
  bookingId: string;
  sessionId: string;
  classSlotId: string;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
  creditId: string;
  creditStatus: CreditStatus;
  creditExpiresAt: Date;
  message: string;
};

export type CancelMakeupAsStudentInput = {
  studentId: string;
  bookingId: string;
};

export type CancellationOutcome = {
  bookingId: string;
  sessionId: string;
  status: "CANCELADA" | "FALTA";
  creditId: string | null;
  creditStatus: CreditStatus | null;
  creditExpiresAt: Date | null;
  creditEffect: "RETURNED" | "CANCELLED" | "NONE";
  feedback: string;
};

function compareOptions(a: MakeupOption, b: MakeupOption): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  if (a.startTime !== b.startTime) return a.startTime < b.startTime ? -1 : 1;
  if (a.classSlotId === b.classSlotId) return 0;
  return a.classSlotId < b.classSlotId ? -1 : 1;
}

export type MakeupOptionsWindow = {
  from: string;
  to: string;
};

async function collectStudentMakeupOptions(
  db: DbClient,
  studentId: string,
  requestedWindow: MakeupOptionsWindow | null,
  now: Date,
): Promise<MakeupFlow> {
  if (
    requestedWindow &&
    (!isValidDate(requestedWindow.from) ||
      !isValidDate(requestedWindow.to) ||
      requestedWindow.from > requestedWindow.to)
  ) {
    return { options: [], emptyReason: null };
  }

  const studentCredits = await listStudentCredits(db, studentId, now);
  const availableCredits = studentCredits.filter(
    (credit) => credit.status === "DISPONIVEL",
  );

  if (availableCredits.length === 0) {
    const flags: MakeupEmptyFlags = {
      hasValidCredit: false,
      weeklyLimitReached: false,
      hasActiveClassOnDate: false,
      hasAvailableOccurrence: false,
      hasOpenSpot: false,
      occurrenceStarted: false,
    };
    return { options: [], emptyReason: emptyMakeupReason(flags) };
  }

  const latestExpiry = availableCredits.reduce((latest, credit) =>
    credit.expiresAt.getTime() > latest.getTime() ? credit.expiresAt : latest,
    availableCredits[0].expiresAt,
  );
  let fromDate = todayInStudio(now);
  let toDate = todayInStudio(latestExpiry);

  if (requestedWindow) {
    if (requestedWindow.from > fromDate) fromDate = requestedWindow.from;
    if (requestedWindow.to < toDate) toDate = requestedWindow.to;
    if (fromDate > toDate) return { options: [], emptyReason: null };
  }

  const slots = await listActiveSlots(db);
  const options: MakeupOption[] = [];
  const flags: MakeupEmptyFlags = {
    hasValidCredit: true,
    weeklyLimitReached: false,
    hasActiveClassOnDate: false,
    hasAvailableOccurrence: false,
    hasOpenSpot: false,
    occurrenceStarted: false,
  };
  const eligibilityByDate = new Map<string, Awaited<ReturnType<typeof getMakeupEligibility>>>();
  let sawAnyOccurrence = false;
  let sawFutureOccurrence = false;

  for (const slot of slots) {
    for (const date of occurrenceDates(slot, fromDate, toDate)) {
      sawAnyOccurrence = true;

      // Apenas ocorrencias que ainda nao comecaram
      if (hoursUntilOccurrence(date, slot.startTime, now) <= 0) continue;
      sawFutureOccurrence = true;

      // Pelo menos um credito disponivel precisa cobrir o inicio da aula
      const chosenCredit = selectEarliestValidCredit(
        availableCredits,
        { studentId, date, startTime: slot.startTime },
        now,
      );
      if (!chosenCredit) continue;

      let eligibility = eligibilityByDate.get(date);
      if (!eligibility) {
        eligibility = await getMakeupEligibility(db, { studentId, date }, now);
        eligibilityByDate.set(date, eligibility);
      }
      if (eligibility.weeklyMakeups >= eligibility.weeklyLimit) {
        flags.weeklyLimitReached = true;
        continue;
      }
      if (eligibility.hasActiveClassOnDate) {
        flags.hasActiveClassOnDate = true;
        continue;
      }

      const composition = await getComposition(
        db,
        { classSlotId: slot.id, date },
        now,
      );
      if (!composition.ok) continue;
      if (composition.value.sessionStatus !== "AGENDADA") continue;
      flags.hasAvailableOccurrence = true;
      if (composition.value.availableSpots <= 0) continue;
      flags.hasOpenSpot = true;

      options.push({
        classSlotId: slot.id,
        date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        classTypeName: slot.classTypeName,
        capacity: slot.capacity,
        availableSpots: composition.value.availableSpots,
        creditId: chosenCredit.id,
        creditExpiresAt: chosenCredit.expiresAt,
      });
    }
  }

  options.sort(compareOptions);
  if (options.length > 0) {
    return { options, emptyReason: null };
  }

  flags.occurrenceStarted = sawAnyOccurrence && !sawFutureOccurrence;
  return { options: [], emptyReason: emptyMakeupReason(flags) };
}

/**
 * Opcoes de reposicao do aluno: apenas ocorrencias futuras AGENDADAS com
 * vaga, alcancadas por pelo menos um credito disponivel pelo inicio da aula,
 * semana abaixo de 2 reposicoes e sem aula ativa no dia (ALU-56, ALU-57,
 * ALU-61, ALU-63). Ordena por data e hora e devolve o motivo claro quando
 * nao ha opcoes (ALU-69).
 */
export async function getStudentMakeupOptions(
  db: DbClient,
  studentId: string,
  now: Date = new Date(),
): Promise<MakeupFlow> {
  return collectStudentMakeupOptions(db, studentId, null, now);
}

/**
 * Mesmas opcoes elegiveis, restritas a interseccao da janela pedida com
 * `[hoje no estudio, vencimento do credito mais distante]` (ALUV-21/ALUV-73).
 */
export async function getStudentMakeupOptionsInWindow(
  db: DbClient,
  studentId: string,
  window: MakeupOptionsWindow,
  now: Date = new Date(),
): Promise<MakeupOption[]> {
  const flow = await collectStudentMakeupOptions(db, studentId, window, now);
  return flow.options;
}

/**
 * Agenda uma reposicao em nome do aluno (ALU-56, ALU-57, ALU-59, ALU-60,
 * ALU-66, ALU-67): valida a entrada, exige que o credito informado seja do
 * aluno, esteja disponivel e cubra o inicio da aula, escolhe o credito
 * valido que vence primeiro e delega ao servico transacional. Erros crus
 * sao traduzidos sem vazar texto interno.
 */
export async function bookMakeupAsStudent(
  db: DbClient,
  input: BookMakeupAsStudentInput,
  now: Date = new Date(),
): Promise<ServiceResult<MakeupOutcome>> {
  if (!isUuid(input.studentId)) {
    return {
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.fallback,
      field: "studentId",
    };
  }
  if (!isUuid(input.classSlotId)) {
    return {
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.unavailableOccurrence,
      field: "classSlotId",
    };
  }
  if (!isUuid(input.creditId)) {
    return {
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.creditNotFound,
      field: "creditId",
    };
  }
  if (!isValidDate(input.date)) {
    return {
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.unavailableOccurrence,
      field: "date",
    };
  }
  if (isDatePast(input.date, todayInStudio(now))) {
    return {
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.unavailableOccurrence,
      field: "date",
    };
  }

  const slots = await listActiveSlots(db);
  const slot = slots.find((candidate) => candidate.id === input.classSlotId);
  if (!slot) {
    return {
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.unavailableOccurrence,
      field: "classSlotId",
    };
  }
  if (weekdayOf(input.date) !== slot.weekday) {
    return {
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.unavailableOccurrence,
      field: "date",
    };
  }
  if (hoursUntilOccurrence(input.date, slot.startTime, now) <= 0) {
    return {
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.occurrenceStarted,
      field: "date",
    };
  }

  const studentCredits = await listStudentCredits(db, input.studentId, now);
  const supplied = studentCredits.find(
    (credit) => credit.id === input.creditId,
  );
  if (!supplied) {
    return {
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.creditNotFound,
      field: "creditId",
    };
  }
  if (supplied.status !== "DISPONIVEL") {
    return {
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.noCredit,
      field: "creditId",
    };
  }
  if (
    !isCreditValidForOccurrence(
      supplied.expiresAt,
      input.date,
      slot.startTime,
    )
  ) {
    return {
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.noCredit,
      field: "creditId",
    };
  }

  // O credito informado e valido, mas a reserva consome o valido que vence
  // primeiro (ALU-59, ALU-67)
  const chosen = selectEarliestValidCredit(
    studentCredits,
    { studentId: input.studentId, date: input.date, startTime: slot.startTime },
    now,
  );
  if (!chosen) {
    return {
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.noCredit,
      field: "creditId",
    };
  }

  const booked = await bookMakeupByStudent(
    db,
    {
      studentId: input.studentId,
      classSlotId: slot.id,
      date: input.date,
      creditId: chosen.id,
    },
    now,
  );
  if (!booked.ok) {
    return {
      ok: false,
      error: mapStudentMakeupError(booked.error),
      field: booked.field,
    };
  }

  const booking = booked.value;
  return {
    ok: true,
    value: {
      bookingId: booking.id,
      sessionId: booking.classSessionId,
      classSlotId: slot.id,
      date: input.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      classTypeName: slot.classTypeName,
      creditId: chosen.id,
      creditStatus: "RESERVADO",
      creditExpiresAt: chosen.expiresAt,
      message: makeupBookedMessage({
        date: input.date,
        startTime: slot.startTime,
        classTypeName: slot.classTypeName,
      }),
    },
  };
}

/**
 * Cancela uma reposicao do aluno (ALU-70 a ALU-79): delega ao servico com
 * guarda de dono e tipo MAKEUP, sem alterar nada nas recusas, e devolve o
 * efeito no credito com o feedback para a tela.
 */
export async function cancelMakeupAsStudent(
  db: DbClient,
  input: CancelMakeupAsStudentInput,
  now: Date = new Date(),
): Promise<ServiceResult<CancellationOutcome>> {
  if (!isUuid(input.studentId)) {
    return {
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.fallback,
      field: "studentId",
    };
  }
  if (!isUuid(input.bookingId)) {
    return {
      ok: false,
      error: STUDENT_MAKEUP_ERROR_MESSAGES.bookingNotFound,
      field: "bookingId",
    };
  }

  const result = await cancelMakeupByStudent(
    db,
    { studentId: input.studentId, bookingId: input.bookingId },
    now,
  );
  if (!result.ok) {
    return {
      ok: false,
      error: mapStudentMakeupError(result.error),
      field: result.field,
    };
  }

  const { booking, credit, creditStatus } = result.value;
  const creditEffect =
    creditStatus === "DISPONIVEL"
      ? "RETURNED"
      : creditStatus === "CANCELADO"
        ? "CANCELLED"
        : "NONE";

  return {
    ok: true,
    value: {
      bookingId: booking.id,
      sessionId: booking.classSessionId,
      status: booking.status as "CANCELADA" | "FALTA",
      creditId: credit?.id ?? null,
      creditStatus,
      creditExpiresAt: credit?.expiresAt ?? null,
      creditEffect,
      feedback: cancelMakeupFeedback(creditStatus),
    },
  };
}
