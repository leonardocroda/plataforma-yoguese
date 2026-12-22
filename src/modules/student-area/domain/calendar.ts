// Regras puras do calendario do aluno: status efetivo, rotulos, particao
// entre proximas e historico, ordenacao e corte de 20 (ALU-81 a ALU-86).

import { studioDateTimeToInstant } from "../../classes/domain/occurrences";

export type CalendarBookingType =
  | "FIXED"
  | "MAKEUP"
  | "EXPERIMENTAL"
  | "SINGLE";

export type CalendarStatus = "AGENDADA" | "PRESENCA" | "CANCELADA" | "FALTA";

export type CalendarBookingStatus = "ATIVA" | "CANCELADA" | "FALTA";

export type CalendarSessionStatus = "AGENDADA" | "BLOQUEADA" | "CANCELADA";

export const CALENDAR_HISTORY_LIMIT = 20;

const TYPE_LABELS: Record<CalendarBookingType, string> = {
  FIXED: "Fixa",
  MAKEUP: "Reposição",
  EXPERIMENTAL: "Experimental",
  SINGLE: "Avulsa",
};

const STATUS_LABELS: Record<CalendarStatus, string> = {
  AGENDADA: "Agendada",
  PRESENCA: "Presença",
  CANCELADA: "Cancelada",
  FALTA: "Falta",
};

export function calendarTypeLabel(type: CalendarBookingType): string {
  return TYPE_LABELS[type];
}

export function calendarStatusLabel(status: CalendarStatus): string {
  return STATUS_LABELS[status];
}

export type CalendarStatusInput = {
  date: string;
  endTime: string;
  /** Ausente em ocorrencia virtual de vinculo fixo sem reserva gravada. */
  bookingStatus?: CalendarBookingStatus | null;
  /** Status da ocorrencia materializada, quando existe. */
  sessionStatus?: CalendarSessionStatus | null;
  now: Date;
};

/**
 * Status exibido no calendario (ALU-82, ALU-83, ALU-84): ocorrencia
 * cancelada ou bloqueada pelo estudio vira CANCELADA; aviso/cancelamento
 * gravado na reserva vira CANCELADA ou FALTA; aula ativa sem esses registros
 * vira PRESENCA depois que termina e AGENDADA enquanto nao terminou.
 */
export function resolveCalendarStatus(input: CalendarStatusInput): CalendarStatus {
  if (
    input.sessionStatus === "CANCELADA" ||
    input.sessionStatus === "BLOQUEADA"
  ) {
    return "CANCELADA";
  }
  if (input.bookingStatus === "CANCELADA") return "CANCELADA";
  if (input.bookingStatus === "FALTA") return "FALTA";

  const endInstant = studioDateTimeToInstant(input.date, input.endTime);
  return endInstant.getTime() <= input.now.getTime() ? "PRESENCA" : "AGENDADA";
}

export type CalendarSourceEntry = {
  key: string;
  bookingId: string | null;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
  bookingType: CalendarBookingType;
  bookingStatus?: CalendarBookingStatus | null;
  sessionStatus?: CalendarSessionStatus | null;
};

export type CalendarEntry = {
  key: string;
  bookingId: string | null;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
  bookingType: CalendarBookingType;
  typeLabel: string;
  status: CalendarStatus;
  statusLabel: string;
};

export type StudentCalendar = {
  upcoming: CalendarEntry[];
  history: CalendarEntry[];
};

function compareAscending(a: CalendarEntry, b: CalendarEntry): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  if (a.startTime !== b.startTime) return a.startTime < b.startTime ? -1 : 1;
  if (a.key === b.key) return 0;
  return a.key < b.key ? -1 : 1;
}

/**
 * Monta as listas do calendario (ALU-81, ALU-85): proximas por data/hora
 * ascendente; historico das aulas ja encerradas, do mais recente ao mais
 * antigo, limitado as 20 ultimas. O desempate usa a chave para ser estavel.
 */
export function buildCalendarLists(
  entries: readonly CalendarSourceEntry[],
  now: Date,
): StudentCalendar {
  const upcoming: CalendarEntry[] = [];
  const history: CalendarEntry[] = [];

  for (const source of entries) {
    const status = resolveCalendarStatus({
      date: source.date,
      endTime: source.endTime,
      bookingStatus: source.bookingStatus,
      sessionStatus: source.sessionStatus,
      now,
    });
    const entry: CalendarEntry = {
      key: source.key,
      bookingId: source.bookingId,
      date: source.date,
      startTime: source.startTime,
      endTime: source.endTime,
      classTypeName: source.classTypeName,
      bookingType: source.bookingType,
      typeLabel: calendarTypeLabel(source.bookingType),
      status,
      statusLabel: calendarStatusLabel(status),
    };

    const endInstant = studioDateTimeToInstant(source.date, source.endTime);
    if (endInstant.getTime() <= now.getTime()) {
      history.push(entry);
    } else {
      upcoming.push(entry);
    }
  }

  upcoming.sort(compareAscending);
  history.sort((a, b) => {
    const byDate = compareAscending(a, b);
    return byDate === 0 ? 0 : -byDate;
  });

  return {
    upcoming,
    history: history.slice(0, CALENDAR_HISTORY_LIMIT),
  };
}
