// Regras puras do calendario do aluno: status efetivo, rotulos, janela da
// URL, navegacao, indicadores, ocupacao agregada e mensagens de aviso.

import {
  resolveCalendarWindow,
  weekEndOf,
  weekStartOf,
  type CalendarView,
  type CalendarWindowValue,
} from "../../bookings/domain/calendar";
import {
  ACCESS_CHANNEL_LABELS,
  type AccessChannel,
} from "../../bookings/domain/access-channel";
import { addDays, studioDateTimeToInstant } from "../../classes/domain/occurrences";
import { formatDayMonth, formatLongDate } from "./presentation";

export type CalendarBookingType =
  | "FIXED"
  | "MAKEUP"
  | "EXPERIMENTAL"
  | "SINGLE";

export type CalendarStatus = "AGENDADA" | "PRESENCA" | "CANCELADA" | "FALTA";

type CalendarBookingStatus = "ATIVA" | "CANCELADA" | "FALTA";

type CalendarSessionStatus = "AGENDADA" | "BLOQUEADA" | "CANCELADA";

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

export type StudentOwnTypeLabel =
  | "Fixa"
  | "Reposição"
  | "Experimental"
  | "Avulsa"
  | "Wellhub"
  | "TotalPass";

export type StudentCalendarOccurrence = {
  key: string;
  classSlotId: string;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
  capacity: number;
  own: boolean;
  ownTypeLabel: StudentOwnTypeLabel | null;
  status: StudentCalendarStatus;
  statusLabel: string | null;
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
  occurrence?: string | null;
}): string {
  const params = new URLSearchParams({
    view: input.view,
    data: input.date,
  });
  if (input.occurrence) params.set("ocorrencia", input.occurrence);
  return `/aluno?${params.toString()}`;
}

export type StudentCalendarSelection =
  | { kind: "none"; occurrence: null }
  | { kind: "valid"; occurrence: StudentCalendarOccurrence }
  | { kind: "invalid"; occurrence: null };

/**
 * Selecao de ocorrencia pedida pela URL (`ocorrencia`): ausente quando o
 * parametro nao veio, valida quando casa com uma ocorrencia da janela e
 * invalida (sem lancar erro) quando aponta para aula fora da janela ou
 * cancelada/filtrada.
 */
export function resolveStudentCalendarSelection(input: {
  occurrences: readonly StudentCalendarOccurrence[];
  ocorrencia?: string | null;
}): StudentCalendarSelection {
  if (!input.ocorrencia) return { kind: "none", occurrence: null };
  const occurrence = input.occurrences.find(
    (item) => item.key === input.ocorrencia,
  );
  return occurrence
    ? { kind: "valid", occurrence }
    : { kind: "invalid", occurrence: null };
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

/**
 * Rotulo visivel da aula propria por tipo de reserva (e canal da avulsa):
 * Fixa, Reposicao, Experimental, Avulsa, Wellhub ou TotalPass.
 */
export function studentOwnTypeLabel(
  bookingType: CalendarBookingType,
  accessChannel: AccessChannel | null = null,
): StudentOwnTypeLabel {
  if (bookingType === "FIXED") return "Fixa";
  if (bookingType === "MAKEUP") return "Reposição";
  if (bookingType === "EXPERIMENTAL") return "Experimental";
  if (accessChannel === "WELLHUB" || accessChannel === "TOTALPASS") {
    return ACCESS_CHANNEL_LABELS[accessChannel] as StudentOwnTypeLabel;
  }
  return "Avulsa";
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

export type StudentOccurrenceStatusLabel =
  | "Agendada"
  | "Presença"
  | "Bloqueada";

export type StudentStatusLabelInput = CalendarStatusInput & {
  own: boolean;
};

/**
 * Chip de status exibido no calendario do aluno: `Bloqueada` em sessao
 * bloqueada pelo estudio; `Agendada` so na aula propria ativa; `Presenca` na
 * propria passada sem aviso; `null` para aula de terceiros, propria com
 * aviso/reserva cancelada ou sessao cancelada (filtrada da leitura). Nunca
 * devolve `Cancelada`.
 */
export function studentOccurrenceStatusLabel(
  input: StudentStatusLabelInput,
): StudentOccurrenceStatusLabel | null {
  if (input.sessionStatus === "BLOQUEADA") return "Bloqueada";
  if (!input.own) return null;
  if (input.sessionStatus === "CANCELADA") return null;
  if (input.bookingStatus === "CANCELADA" || input.bookingStatus === "FALTA") {
    return null;
  }

  const endInstant = studioDateTimeToInstant(input.date, input.endTime);
  return endInstant.getTime() <= input.now.getTime() ? "Presença" : "Agendada";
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

/** Reexporta a mensagem unica de aviso usada por Home e calendario. */
export { noticeRegisteredMessage } from "./presentation";
