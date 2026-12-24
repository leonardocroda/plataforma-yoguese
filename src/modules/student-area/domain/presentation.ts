// Apresentacao pura da area do aluno: tempo relativo, prazos, datas e
// mensagens de feedback sempre no fuso do estudio (ALU-34, ALU-37, ALU-41).

import {
  STUDIO_TIMEZONE,
  todayInStudio,
  weekdayOf,
} from "../../classes/domain/occurrences";
import { hourLabel, formatGradeDate } from "../../bookings/domain/presentation";
import {
  effectiveCreditStatus,
  type CreditStatus,
} from "../../credits/domain/credit-status";
import { absenceCreditExpiresAt } from "../../credits/domain/credit-rules";

const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

const WEEKDAYS = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
] as const;

const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
] as const;

const MONTH_SHORT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

const STUDIO_TIME_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: STUDIO_TIMEZONE,
  hourCycle: "h23",
  hour: "2-digit",
  minute: "2-digit",
});

function dateParts(date: string): { year: number; month: number; day: number } {
  const [year, month, day] = date.split("-").map(Number);
  return { year, month, day };
}

function studioTime(instant: Date): string {
  return STUDIO_TIME_FORMAT.format(instant);
}

function studioDate(instant: Date): string {
  return todayInStudio(instant);
}

function daysBetween(fromDate: string, toDate: string): number {
  const from = Date.parse(`${fromDate}T12:00:00Z`);
  const to = Date.parse(`${toDate}T12:00:00Z`);
  return Math.round((to - from) / DAY_MS);
}

/**
 * Tempo relativo ate o alvo, com piso: "daqui a 4 dias", "daqui a 5 horas",
 * "daqui a 12 minutos". Abaixo de 1 minuto, "daqui a menos de 1 minuto".
 */
export function formatRelativeFuture(now: Date, target: Date): string {
  const diff = target.getTime() - now.getTime();
  if (diff < MINUTE_MS) return "daqui a menos de 1 minuto";

  const minutes = Math.floor(diff / MINUTE_MS);
  if (minutes < 60) {
    return `daqui a ${minutes} ${minutes === 1 ? "minuto" : "minutos"}`;
  }

  const hours = Math.floor(diff / HOUR_MS);
  if (hours < 24) {
    return `daqui a ${hours} ${hours === 1 ? "hora" : "horas"}`;
  }

  const days = Math.floor(diff / DAY_MS);
  return `daqui a ${days} ${days === 1 ? "dia" : "dias"}`;
}

/** Dias de calendario no fuso do estudio entre agora e o vencimento. */
function calendarDaysUntil(now: Date, expiresAt: Date): number {
  return daysBetween(studioDate(now), studioDate(expiresAt));
}

/**
 * "Vence hoje", "Vence em N dias" (1..7) ou "O mais antigo vence em 12 dez"
 * para prazos mais distantes (ALU-34).
 */
export function formatCreditExpiryHint(now: Date, expiresAt: Date): string {
  const days = calendarDaysUntil(now, expiresAt);
  if (days <= 0) return "Vence hoje";
  if (days <= 7) {
    return `Vence em ${days} ${days === 1 ? "dia" : "dias"}`;
  }
  return `O mais antigo vence em ${formatDayMonth(studioDate(expiresAt))}`;
}

/** "Terça, 19h" ou "Terça, 19h30". */
export function formatWeekdayTime(date: string, startTime: string): string {
  return `${WEEKDAYS[weekdayOf(date) - 1]}, ${hourLabel(startTime)}`;
}

/** "Terça, 10 de dezembro". */
export function formatLongDate(date: string): string {
  const { month, day } = dateParts(date);
  return `${WEEKDAYS[weekdayOf(date) - 1]}, ${day} de ${MONTHS[month - 1]}`;
}

/** "12 dez". */
export function formatDayMonth(date: string): string {
  const { month, day } = dateParts(date);
  return `${day} ${MONTH_SHORT[month - 1]}`;
}

/** Data e hora de um instante no fuso do estudio: "10/12/2024, 22h". */
export function formatDateTime(instant: Date): string {
  return `${formatGradeDate(instant)}, ${hourLabel(studioTime(instant))}`;
}

/** Data compacta e hora no fuso do estudio: "10 dez, 22h". */
export function formatCreditDateTime(instant: Date): string {
  const date = studioDate(instant);
  return `${formatDayMonth(date)}, ${hourLabel(studioTime(instant))}`;
}

export type CreditSummaryItem = {
  status: CreditStatus;
  expiresAt: Date;
};

export type AvailableCreditsSummary = {
  count: number;
  oldestExpiresAt: Date | null;
  expiryHint: string | null;
  canBook: boolean;
};

/**
 * Resumo dos creditos realmente disponiveis para reposicao: so conta status
 * efetivo DISPONIVEL e vencimento ainda nao passado (ALU-34, ALU-35, ALU-36).
 */
export function summarizeAvailableCredits(
  credits: readonly CreditSummaryItem[],
  now: Date,
): AvailableCreditsSummary {
  const available = credits.filter(
    (credit) => effectiveCreditStatus(credit, now) === "DISPONIVEL",
  );
  if (available.length === 0) {
    return { count: 0, oldestExpiresAt: null, expiryHint: null, canBook: false };
  }

  const oldest = available.reduce((earliest, credit) =>
    credit.expiresAt.getTime() < earliest.expiresAt.getTime()
      ? credit
      : earliest,
  );
  return {
    count: available.length,
    oldestExpiresAt: oldest.expiresAt,
    expiryHint: formatCreditExpiryHint(now, oldest.expiresAt),
    canBook: true,
  };
}

/** Confirmacao de aula extra com data, hora e modalidade (ALUV-60, ALUV-76). */
export function makeupBookedMessage(option: {
  date: string;
  startTime: string;
  classTypeName: string;
}): string {
  return `Aula extra agendada para ${formatLongDate(option.date)}, às ${hourLabel(option.startTime)} - ${option.classTypeName}.`;
}

/**
 * Consequencia do cancelamento de aula extra no credito: devolvido para
 * DISPONIVEL com 24h ou mais, cancelado abaixo de 24h (ALU-76, ALUV-64).
 */
export function cancelMakeupFeedback(creditStatus: CreditStatus | null): string {
  if (creditStatus === "DISPONIVEL") {
    return "Aula extra cancelada. Seu crédito voltou para Disponível e continua válido até o vencimento original.";
  }
  if (creditStatus === "CANCELADO") {
    return "Aula extra cancelada. Como a aula acontece em menos de 24 horas, seu crédito foi cancelado e não poderá ser usado.";
  }
  return "Aula extra cancelada.";
}

/** Mensagem unica de aviso registrado nas duas faixas de antecedencia (ALUV-61). */
export function noticeRegisteredMessage(
  status: "CANCELADA" | "FALTA",
  date: string,
): string {
  if (status === "CANCELADA") {
    const expiryDay = todayInStudio(absenceCreditExpiresAt(date));
    return `Aviso registrado. Você ganhou 1 crédito de reposição, válido até ${formatDayMonth(expiryDay)}.`;
  }
  return "Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.";
}
