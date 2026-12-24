// Regras puras da reposicao do aluno: escolha do credito valido mais antigo,
// motivos de fluxo vazio e traducao dos erros dos servicos para a voz do
// aluno (ALU-57, ALU-59, ALU-60, ALU-66, ALU-67, ALU-69).

import { isCreditValidForOccurrence } from "../../credits/domain/credit-rules";
import {
  effectiveCreditStatus,
  type CreditStatus,
} from "../../credits/domain/credit-status";

export { makeupBookedMessage } from "./presentation";

export type MakeupCreditCandidate = {
  id: string;
  studentId: string;
  status: CreditStatus;
  expiresAt: Date;
};

export type MakeupOccurrenceRef = {
  studentId: string;
  date: string;
  startTime: string;
};

/**
 * Escolhe o credito disponivel do proprio aluno, ainda nao vencido e cujo
 * vencimento cobre o inicio da aula, com o menor vencimento (ALU-57, ALU-59,
 * ALU-67). Empate pelo vencimento e resolvido pelo id para ser estavel.
 */
export function selectEarliestValidCredit<
  T extends MakeupCreditCandidate,
>(
  credits: readonly T[],
  occurrence: MakeupOccurrenceRef,
  now: Date,
): T | null {
  let chosen: T | null = null;

  for (const credit of credits) {
    if (credit.studentId !== occurrence.studentId) continue;
    if (effectiveCreditStatus(credit, now) !== "DISPONIVEL") continue;
    if (
      !isCreditValidForOccurrence(
        credit.expiresAt,
        occurrence.date,
        occurrence.startTime,
      )
    ) {
      continue;
    }

    if (
      chosen === null ||
      credit.expiresAt.getTime() < chosen.expiresAt.getTime() ||
      (credit.expiresAt.getTime() === chosen.expiresAt.getTime() &&
        credit.id < chosen.id)
    ) {
      chosen = credit;
    }
  }

  return chosen;
}

export type MakeupEmptyFlags = {
  hasValidCredit: boolean;
  weeklyLimitReached: boolean;
  hasActiveClassOnDate: boolean;
  hasAvailableOccurrence: boolean;
  hasOpenSpot: boolean;
  occurrenceStarted: boolean;
};

export const MAKEUP_EMPTY_MESSAGES = {
  noCredit:
    "Você não tem crédito de reposição disponível para agendar uma aula extra.",
  weeklyLimit:
    "Você já tem 2 aulas extras agendadas nesta semana. Escolha uma aula em outra semana.",
  activeClassOnDate:
    "Você já tem aula neste dia. Escolha outra data para agendar uma aula extra.",
  occurrenceStarted:
    "As aulas disponíveis já começaram. Escolha uma próxima aula para agendar.",
  occurrenceUnavailable:
    "As aulas extras disponíveis estão canceladas ou indisponíveis.",
  fullOccurrence: "As aulas extras disponíveis estão lotadas.",
} as const;

/**
 * Motivo claro para o estado vazio do fluxo de reposicao (ALU-69).
 * Devolve null quando nenhum bloqueio esta ativo.
 */
export function emptyMakeupReason(
  flags: MakeupEmptyFlags,
): string | null {
  if (!flags.hasValidCredit) return MAKEUP_EMPTY_MESSAGES.noCredit;
  if (flags.weeklyLimitReached) return MAKEUP_EMPTY_MESSAGES.weeklyLimit;
  if (flags.hasActiveClassOnDate) {
    return MAKEUP_EMPTY_MESSAGES.activeClassOnDate;
  }
  if (flags.occurrenceStarted) return MAKEUP_EMPTY_MESSAGES.occurrenceStarted;
  if (!flags.hasAvailableOccurrence) {
    return MAKEUP_EMPTY_MESSAGES.occurrenceUnavailable;
  }
  if (!flags.hasOpenSpot) return MAKEUP_EMPTY_MESSAGES.fullOccurrence;
  return null;
}

export const STUDENT_MAKEUP_ERROR_MESSAGES = {
  noCredit:
    "Você não tem crédito de reposição disponível e válido para agendar uma aula extra.",
  creditNotFound: "Crédito de reposição não encontrado para o seu cadastro.",
  weeklyLimit: MAKEUP_EMPTY_MESSAGES.weeklyLimit,
  activeClassOnDate: MAKEUP_EMPTY_MESSAGES.activeClassOnDate,
  fullOccurrence: "Esta aula está lotada. Escolha outra aula extra.",
  unavailableOccurrence:
    "Esta aula não está disponível para agendar uma aula extra. Escolha outra aula.",
  occurrenceCancelled:
    "Esta aula foi cancelada ou está bloqueada. Escolha outra aula.",
  occurrenceStarted:
    "Esta aula já começou e não pode mais ser alterada.",
  duplicateBooking: "Você já tem uma reserva nesta aula.",
  fixedClassConflict: "Você já tem aula fixa nesta aula.",
  bookingNotFound: "Aula extra não encontrada.",
  bookingNotActive:
    "Esta aula extra já foi cancelada ou não está mais ativa.",
  notMakeup: "Não é possível cancelar este tipo de aula por aqui; apenas aulas extras.",
  fallback: "Não foi possível concluir a ação. Tente novamente.",
} as const;

/**
 * Traduz os erros crus dos servicos de credito e reserva para mensagens
 * claras e neutras do aluno, sem expor texto interno (ALU-66, ALU-67).
 */
export function mapStudentMakeupError(raw: string | null | undefined): string {
  const message = (raw ?? "").toLowerCase();

  if (message.includes("limite de") && message.includes("reposicoes")) {
    return STUDENT_MAKEUP_ERROR_MESSAGES.weeklyLimit;
  }
  if (
    message.includes("ja tem aula") ||
    message.includes("aula ativa") ||
    message.includes("ja possui aula")
  ) {
    return STUDENT_MAKEUP_ERROR_MESSAGES.activeClassOnDate;
  }
  if (
    message.includes("ja comecou") ||
    message.includes("ja iniciada") ||
    message.includes("aula iniciada")
  ) {
    return STUDENT_MAKEUP_ERROR_MESSAGES.occurrenceStarted;
  }
  if (message.includes("sem vaga")) {
    return STUDENT_MAKEUP_ERROR_MESSAGES.fullOccurrence;
  }
  if (
    message.includes("ocorrencia bloqueada") ||
    message.includes("feriado") ||
    message.includes("recesso")
  ) {
    return STUDENT_MAKEUP_ERROR_MESSAGES.occurrenceCancelled;
  }
  if (
    message.includes("ocorrencia cancelada") ||
    message.includes("ocorrencia nao aceita aviso")
  ) {
    return STUDENT_MAKEUP_ERROR_MESSAGES.occurrenceCancelled;
  }
  if (message.includes("aluno ja possui reserva ativa")) {
    return STUDENT_MAKEUP_ERROR_MESSAGES.duplicateBooking;
  }
  if (message.includes("aluno ja e horario fixo")) {
    return STUDENT_MAKEUP_ERROR_MESSAGES.fixedClassConflict;
  }
  if (
    message.includes("data passada") ||
    message.includes("data nao corresponde") ||
    message.includes("turma nao encontrada") ||
    message.includes("turma inativa") ||
    message.includes("modalidade") ||
    message.includes("ocorrencia nao encontrada")
  ) {
    return STUDENT_MAKEUP_ERROR_MESSAGES.unavailableOccurrence;
  }
  if (
    message.includes("credito pertence a outro aluno") ||
    message.includes("credito nao encontrado")
  ) {
    return STUDENT_MAKEUP_ERROR_MESSAGES.creditNotFound;
  }
  if (
    message.includes("credito indisponivel") ||
    message.includes("credito vencido") ||
    message.includes("credito ja ") ||
    message.includes("comeca depois do vencimento") ||
    message.includes("credito original") ||
    message.includes("nao tem credito") ||
    message.includes("exige credito")
  ) {
    return STUDENT_MAKEUP_ERROR_MESSAGES.noCredit;
  }
  if (
    (message.includes("reserva pertence") ||
      message.includes("reserva nao pertence")) &&
    message.includes("aluno")
  ) {
    return STUDENT_MAKEUP_ERROR_MESSAGES.bookingNotFound;
  }
  if (message.includes("reserva nao encontrada")) {
    return STUDENT_MAKEUP_ERROR_MESSAGES.bookingNotFound;
  }
  if (message.includes("reserva nao esta ativa")) {
    return STUDENT_MAKEUP_ERROR_MESSAGES.bookingNotActive;
  }
  if (message.includes("nao e reposicao")) {
    return STUDENT_MAKEUP_ERROR_MESSAGES.notMakeup;
  }
  if (message.includes("ocorrencia indisponivel")) {
    return STUDENT_MAKEUP_ERROR_MESSAGES.unavailableOccurrence;
  }

  return STUDENT_MAKEUP_ERROR_MESSAGES.fallback;
}
