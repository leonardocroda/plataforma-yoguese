import Link from "next/link";

import { MONTH_WEEKDAY_LABELS } from "../../../../modules/bookings/domain/calendar";
import { addDays, weekdayOf } from "../../../../modules/classes/domain/occurrences";
import {
  buildStudentCalendarHref,
  formatAvailabilityIndicator,
  formatOwnClassIndicator,
  formatStudioClassCount,
  type StudentCalendarDay,
  type StudentCalendarWindow,
} from "../../../../modules/student-area/domain/calendar";
import { StudentCalendarCard } from "./student-calendar-card";

// Vista Semana do calendario do aluno (ALUC-13, ALUC-18, ALUC-19, ALUC-32,
// ALUC-40): grade de sete colunas no desktop e seletor de sete dias no
// mobile, ambos abrindo o Dia da data. Indicadores sao discretos e so
// aparecem quando ha aulas proprias ou turmas com vaga. Os cards sao links
// brancos para o painel; nenhum controle de aviso, cancelamento ou
// agendamento aparece nesta vista.

function weekdayLabel(date: string): string {
  const weekday = weekdayOf(date);
  const mondayIndex = weekday === 1 ? 6 : weekday - 2;
  return MONTH_WEEKDAY_LABELS[mondayIndex] ?? "Dia";
}

function slashDate(date: string): string {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}`;
}

function sortedOccurrences(day: StudentCalendarDay) {
  return [...day.occurrences].sort(
    (a, b) =>
      a.startTime.localeCompare(b.startTime) || a.key.localeCompare(b.key),
  );
}

const TAG_BASE =
  "inline-flex items-center rounded-[var(--r-pill)] px-[9px] py-[3px] text-[12px] leading-tight";

/** Semana completa do estudio com navegacao para Dia em cada data. */
export function CalendarWeekView({
  window,
  days,
  selectedKey = null,
}: {
  window: StudentCalendarWindow;
  days: StudentCalendarDay[];
  selectedKey?: string | null;
}) {
  const dayByDate = new Map(days.map((day) => [day.date, day]));
  const weekDates = Array.from({ length: 7 }, (_, index) =>
    addDays(window.from, index),
  );

  return (
    <div data-calendar-view="semana" className="flex min-w-0 flex-col">
      <section
        aria-label="Escolha um dia da semana"
        data-week-picker="true"
        className="flex flex-col gap-3 lg:hidden"
      >
        {weekDates.map((date) => {
          const day = dayByDate.get(date) ?? {
            date,
            occurrences: [],
            ownCount: 0,
            eligibleOptionCount: 0,
          };
          const availability = formatAvailabilityIndicator(
            day.eligibleOptionCount,
          );
          const own = formatOwnClassIndicator(day.ownCount);

          return (
            <Link
              key={date}
              href={buildStudentCalendarHref({ view: "dia", date })}
              data-week-picker-day={date}
              className="flex min-h-16 items-center justify-between gap-4 rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)] p-4 focus-visible:shadow-[var(--foco)] focus-visible:outline-none"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="block min-w-0 break-words font-bold">
                  {weekdayLabel(date)} · {slashDate(date)}
                </span>
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[13px] leading-tight text-[color:var(--cinza)]">
                    {formatStudioClassCount(day.occurrences.length)}
                  </span>
                  {own ? (
                    <span
                      className={`${TAG_BASE} border border-[var(--preto)] bg-[var(--pessego)] font-bold text-[color:var(--preto)]`}
                    >
                      {own}
                    </span>
                  ) : null}
                  {availability ? (
                    <span
                      className={`${TAG_BASE} border border-[var(--linha)] bg-[var(--papel-2)] font-semibold text-[color:var(--grafite)]`}
                    >
                      {availability}
                    </span>
                  ) : null}
                </span>
              </span>
              <span className="flex-none text-[14px] text-[color:var(--cinza)]">
                Abrir dia
              </span>
            </Link>
          );
        })}
      </section>

      <section
        aria-label="Grade da semana"
        data-week-grid="true"
        className="hidden min-w-0 grid-cols-7 gap-2 lg:grid"
      >
        {weekDates.map((date) => {
          const day = dayByDate.get(date) ?? {
            date,
            occurrences: [],
            ownCount: 0,
            eligibleOptionCount: 0,
          };
          const availability = formatAvailabilityIndicator(
            day.eligibleOptionCount,
          );

          return (
            <div
              key={date}
              data-week-day={date}
              className="min-w-0"
            >
              <Link
                href={buildStudentCalendarHref({ view: "dia", date })}
                className="flex min-h-11 items-center justify-center rounded-[var(--r-md)] focus-visible:shadow-[var(--foco)] focus-visible:outline-none"
              >
                <h2 className="text-center text-[13px] font-bold leading-tight">
                  {weekdayLabel(date)}
                  <br />
                  {slashDate(date)}
                </h2>
              </Link>
              <p
                aria-hidden={availability ? undefined : "true"}
                className="mb-2 mt-0.5 min-h-[14px] break-words text-center text-[11.5px] font-semibold leading-tight text-[color:var(--grafite)]"
              >
                {availability}
              </p>
              <div className="flex min-w-0 flex-col gap-2">
                {sortedOccurrences(day).map((occurrence) => (
                  <StudentCalendarCard
                    key={occurrence.key}
                    occurrence={occurrence}
                    variant="week"
                    view="semana"
                    date={window.date}
                    selected={occurrence.key === selectedKey}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
