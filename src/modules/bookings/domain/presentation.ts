import {
  STUDIO_TIMEZONE,
  weekdayOf,
} from "../../classes/domain/occurrences";

const WEEKDAYS = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
] as const;

function calendarDate(value: string): Date {
  return new Date(`${value}T12:00:00Z`);
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function formatCalendarLongDate(value: string): string {
  const formatted = calendarDate(value).toLocaleDateString("pt-BR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return capitalize(formatted);
}

export function formatCalendarDayMonth(value: string): string {
  return calendarDate(value).toLocaleDateString("pt-BR", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
  });
}

/** Horario armazenado como HH:MM:SS aparece sempre como HH:MM. */
export function formatGradeTime(time: string): string {
  return time.slice(0, 5);
}

/** Datas de calendario usam meio-dia UTC para nao virar o dia no fuso do studio. */
export function formatGradeDate(value: string | Date): string {
  const date =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T12:00:00Z`)
      : new Date(value);
  return date.toLocaleDateString("pt-BR", {
    timeZone: STUDIO_TIMEZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** "19:00" vira "19h"; "19:30" vira "19h30" (voz do guia). */
export function hourLabel(time: string): string {
  const [hour, minute] = formatGradeTime(time).split(":");
  return minute && minute !== "00" ? `${hour}h${minute}` : `${hour}h`;
}

/** O slot do guia mostra o tipo curto, sem mudar nomes fora desse padrao. */
export function shortClassName(name: string): string {
  const match = name.match(/(cl[áa]ssico|intenso)$/i);
  if (!match) return name;
  const kind = match[1].toLowerCase();
  return kind.charAt(0).toUpperCase() + kind.slice(1);
}

export function formatOccurrenceTitle(occurrence: {
  classTypeName: string;
  date: string;
  startTime: string;
}): string {
  return `${occurrence.classTypeName} · ${WEEKDAYS[weekdayOf(occurrence.date) - 1]}, ${hourLabel(occurrence.startTime)}`;
}

export function formatMonthDaySummary(date: string, count: number): string {
  const day = `${date.slice(8, 10)}/${date.slice(5, 7)}`;
  return `${day} · ${count} ${count === 1 ? "aula" : "aulas"}`;
}
