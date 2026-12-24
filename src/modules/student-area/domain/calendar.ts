// Regras puras do calendario do aluno: status efetivo, rotulos, janela da
// URL, navegacao, indicadores, ocupacao agregada e mensagens de aviso.
// Os exports legados de lista/corte permanecem ate a remocao final (T32).

import {
  resolveCalendarWindow,
  weekEndOf,
  weekStartOf,
  type CalendarView,
  type CalendarWindowValue,
} from "../../bookings/domain/calendar";
import {
  addDays,
  studioDateTimeToInstant,
  todayInStudio,
} from "../../classes/domain/occurrences";
import { absenceCreditExpiresAt } from "../../credits/domain/credit-rules";
import { formatDayMonth, formatLongDate } from "./presentation";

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

// ---------------------------------------------------------------------------
// Contrato da agenda completa do aluno (Dia/Semana/Mes).

export type StudentCalendarView = CalendarView;
export type StudentCalendarWindow = CalendarWindowValue;

export type StudentCalendarStatus = CalendarStatus | "BLOQUEADA";

export type StudentCalendarOccupancy = {
  fixedCount: number;
  makeupCount: number;
  experimentalCount: number;
  singleCount: number;
  availableSpots: number;
  capacity: number;
  /** Tipo do proprio aluno quando ele esta incluido nos contadores. */
  ownType: CalendarBookingType | null;
};

export type StudentCalendarNotice = {
  status: "CANCELADA" | "FALTA";
  message: string;
};

export type StudentCalendarBookOption = {
  creditId: string;
  availableSpots: number;
  capacity: number;
};

export type StudentCalendarNoticeState = "can-notice" | "registered" | "none";

export type StudentCalendarOccurrence = {
  key: string;
  classSlotId: string;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
  capacity: number;
  own: boolean;
  ownTypeLabel: "Fixa" | "Aula extra" | null;
  status: StudentCalendarStatus;
  statusLabel: string;
  occupancy: StudentCalendarOccupancy;
  noticeState: StudentCalendarNoticeState;
  notice: StudentCalendarNotice | null;
  cancelMakeupBookingId: string | null;
  makeupOption: StudentCalendarBookOption | null;
};

export type StudentCalendarDay = {
  date: string;
  occurrences: StudentCalendarOccurrence[];
  ownCount: number;
  eligibleOptionCount: number;
};

export type StudentCalendarAgenda = {
  window: StudentCalendarWindow;
  days: StudentCalendarDay[];
};

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const STUDENT_MONTHS = [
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

function isValidCalendarDate(date: string): boolean {
  const match = DATE_PATTERN.exec(date);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day, 12));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function assertValidCalendarDate(date: string): void {
  if (!isValidCalendarDate(date)) {
    throw new RangeError(`Data invalida: ${date}`);
  }
}

/** Resolve `view`/`data` da URL; qualquer entrada invalida cai em Semana de hoje. */
export function resolveStudentCalendarParams(input: {
  view?: string;
  data?: string;
  today: string;
}): StudentCalendarWindow {
  const requested = resolveCalendarWindow({
    view: input.view,
    date: input.data,
    today: input.today,
  });
  if (requested.ok) return requested.value;

  const fallback = resolveCalendarWindow({
    view: "semana",
    date: input.today,
    today: input.today,
  });
  if (!fallback.ok) throw new RangeError("Data de hoje invalida");
  return fallback.value;
}

/** URL canonica do calendario do aluno, usada tambem no retry de erro. */
export function buildStudentCalendarHref(input: {
  view: StudentCalendarView;
  date: string;
}): string {
  const params = new URLSearchParams({
    view: input.view,
    data: input.date,
  });
  return `/aluno/calendario?${params.toString()}`;
}

function shiftMonthClamped(date: string, amount: number): string {
  const match = DATE_PATTERN.exec(date);
  assertValidCalendarDate(date);
  const year = Number(match![1]);
  const month = Number(match![2]);
  const day = Number(match![3]);

  const totalMonths = year * 12 + (month - 1) + amount;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12 + 1;
  const lastDay = new Date(
    Date.UTC(targetYear, targetMonth, 0, 12),
  ).getUTCDate();
  const clampedDay = Math.min(day, lastDay);
  return `${String(targetYear).padStart(4, "0")}-${String(targetMonth).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
}

/** ±1 dia, ±7 dias ou ±1 mes (com limite no ultimo dia do mes de destino). */
export function shiftStudentCalendarDate(
  date: string,
  view: StudentCalendarView,
  amount: number,
): string {
  assertValidCalendarDate(date);
  if (view === "dia") return addDays(date, amount);
  if (view === "semana") return addDays(date, amount * 7);
  return shiftMonthClamped(date, amount);
}

function capitalize(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/** Contexto do periodo exibido no cabecalho de cada vista. */
export function formatStudentCalendarPeriod(
  view: StudentCalendarView,
  date: string,
): string {
  assertValidCalendarDate(date);
  if (view === "dia") return formatLongDate(date);
  if (view === "semana") {
    const start = weekStartOf(date);
    const end = weekEndOf(date);
    const [startYear, startMonth, startDay] = start.split("-").map(Number);
    const [endYear, endMonth, endDay] = end.split("-").map(Number);
    if (startYear === endYear && startMonth === endMonth) {
      return `${startDay} a ${endDay} de ${STUDENT_MONTHS[startMonth - 1]} de ${startYear}`;
    }
    return `${formatDayMonth(start)} a ${formatDayMonth(end)} de ${endYear}`;
  }
  const [year, month] = date.split("-").map(Number);
  return `${capitalize(STUDENT_MONTHS[month - 1])} de ${year}`;
}

/** Rotulo visivel do tipo de aula propria: fixa ou qualquer aula extra. */
export function studentOwnTypeLabel(bookingType: CalendarBookingType): string {
  return bookingType === "FIXED" ? "Fixa" : "Aula extra";
}

const STUDENT_STATUS_LABELS: Record<StudentCalendarStatus, string> = {
  AGENDADA: "Agendada",
  PRESENCA: "Presença",
  CANCELADA: "Cancelada",
  FALTA: "Falta",
  BLOQUEADA: "Bloqueada",
};

/** Status do proprio aluno e das ocorrencias de terceiros. */
export function studentStatusLabel(status: StudentCalendarStatus): string {
  return STUDENT_STATUS_LABELS[status];
}

/** "1 turma com vaga" / "N turmas com vaga"; vazio quando nao ha opcoes. */
export function formatAvailabilityIndicator(count: number): string {
  if (count <= 0) return "";
  return `${count} ${count === 1 ? "turma" : "turmas"} com vaga`;
}

/** "1 sua aula" / "N suas aulas"; vazio quando nao ha aulas proprias. */
export function formatOwnClassIndicator(count: number): string {
  if (count <= 0) return "";
  return `${count} ${count === 1 ? "sua aula" : "suas aulas"}`;
}

/** "1 aula" / "N aulas" (contagem total do estudio no dia). */
export function formatStudioClassCount(count: number): string {
  return `${count} ${count === 1 ? "aula" : "aulas"}`;
}

export type OccupancyDuckProps = {
  fixed: number;
  makeup: number;
  experimental: number;
  single: number;
  own: boolean;
  capacity: number;
  label: string;
};

/**
 * Converte contadores agregados em props de `VacancyDucks` sem dobrar a vaga
 * propria: quando o aluno esta incluido, retira um do balde do proprio tipo e
 * aciona `own`; quando nao esta, mantem os agregados e `own=false`.
 */
export function occupancyDuckProps(
  occupancy: StudentCalendarOccupancy,
): OccupancyDuckProps {
  const counts = {
    fixed: occupancy.fixedCount,
    makeup: occupancy.makeupCount,
    experimental: occupancy.experimentalCount,
    single: occupancy.singleCount,
  };
  let own = false;
  if (occupancy.ownType === "FIXED" && counts.fixed > 0) {
    counts.fixed -= 1;
    own = true;
  } else if (occupancy.ownType === "MAKEUP" && counts.makeup > 0) {
    counts.makeup -= 1;
    own = true;
  } else if (
    occupancy.ownType === "EXPERIMENTAL" &&
    counts.experimental > 0
  ) {
    counts.experimental -= 1;
    own = true;
  } else if (occupancy.ownType === "SINGLE" && counts.single > 0) {
    counts.single -= 1;
    own = true;
  }

  const occupied =
    occupancy.fixedCount +
    occupancy.makeupCount +
    occupancy.experimentalCount +
    occupancy.singleCount;
  const free = Math.max(0, occupancy.capacity - occupied);
  const label =
    free === 1
      ? `1 vaga livre de ${occupancy.capacity}`
      : `${free} vagas livres de ${occupancy.capacity}`;

  return { ...counts, own, capacity: occupancy.capacity, label };
}

/** Mensagem de aviso registrado nas duas faixas de antecedencia. */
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
