import Link from "next/link";

import {
  MONTH_WEEKDAY_LABELS,
  monthGridDates,
} from "../../../../modules/bookings/domain/calendar";
import { weekdayOf } from "../../../../modules/classes/domain/occurrences";
import {
  buildStudentCalendarHref,
  formatAvailabilityIndicator,
  formatOwnClassIndicator,
  formatStudioClassCount,
  type StudentCalendarDay,
  type StudentCalendarWindow,
} from "../../../../modules/student-area/domain/calendar";
import { formatLongDate } from "../../../../modules/student-area/domain/presentation";
import { StatePanel } from "../../../../modules/ui/components/admin-primitives";

// Vista Mes do calendario do aluno (ALUV-19, ALUV-21, ALUV-22, ALUV-26,
// ALUV-27, ALUV-66, ALUV-73 a ALUV-75): grade de segunda a domingo no desktop
// com celulas do mes ligando ao Dia e celulas de fora mudas e nao navegaveis;
// abaixo de 1024px lista compacta apenas dos dias com aulas ou turmas com vaga,
// ou estado vazio claro. Nenhum controle de aviso, cancelamento ou agendamento
// aparece nesta vista.

const WEEKDAY_NAMES = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
] as const;

const TAG_BASE =
  "inline-flex items-center rounded-[var(--r-pill)] px-[9px] py-[3px] text-[12px] leading-tight";

function weekdayName(date: string): string {
  return WEEKDAY_NAMES[weekdayOf(date) - 1] ?? "Dia";
}

function slashDate(date: string): string {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}`;
}

function dayNumber(date: string): number {
  return Number(date.slice(8, 10));
}

function emptyDay(date: string): StudentCalendarDay {
  return {
    date,
    occurrences: [],
    ownCount: 0,
    eligibleOptionCount: 0,
  };
}

/** Mes completo do estudio com grade desktop e lista compacta mobile. */
export function CalendarMonthView({
  window,
  days,
}: {
  window: StudentCalendarWindow;
  days: StudentCalendarDay[];
}) {
  const dayByDate = new Map(days.map((day) => [day.date, day]));
  const gridDates = monthGridDates(window.from, window.to);
  const inMonth = (date: string) =>
    date >= window.from && date <= window.to;
  const qualifyingDays = days.filter(
    (day) =>
      inMonth(day.date) &&
      (day.occurrences.length > 0 || day.eligibleOptionCount > 0),
  );

  return (
    <div data-calendar-view="mes" className="flex min-w-0 flex-col">
      <div
        data-month-list="true"
        className="flex flex-col gap-3 lg:hidden"
      >
        {qualifyingDays.length === 0 ? (
          <StatePanel
            kind="empty"
            title="Nenhuma aula neste mês"
            body="Navegue para outro mês ou escolha uma data no seletor."
          />
        ) : (
          qualifyingDays.map((day) => {
            const countLabel = formatStudioClassCount(
              day.occurrences.length,
            );
            const own = formatOwnClassIndicator(day.ownCount);
            const availability = formatAvailabilityIndicator(
              day.eligibleOptionCount,
            );

            return (
              <Link
                key={day.date}
                href={buildStudentCalendarHref({
                  view: "dia",
                  date: day.date,
                })}
                data-month-list-day={day.date}
                className="flex min-h-16 min-w-0 items-center justify-between gap-4 rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)] p-4 focus-visible:shadow-[var(--foco)] focus-visible:outline-none"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="block min-w-0 break-words font-bold">
                    {weekdayName(day.date)} · {slashDate(day.date)}
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[13px] leading-tight text-[color:var(--cinza)]">
                      {countLabel}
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
          })
        )}
      </div>

      <section
        aria-label="Grade do mês"
        data-month-grid="true"
        className="hidden min-w-0 lg:block"
      >
        <div className="grid grid-cols-7 gap-2">
          {MONTH_WEEKDAY_LABELS.map((label) => (
            <h2
              key={label}
              className="text-center text-[13px] font-bold leading-tight"
            >
              {label}
            </h2>
          ))}

          {gridDates.map((date) => {
            if (!inMonth(date)) {
              return (
                <div
                  key={date}
                  data-month-cell={date}
                  data-month-outside="true"
                  aria-hidden="true"
                  className="flex min-h-[96px] min-w-0 flex-col items-start gap-1 rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--papel-2)] p-2.5 text-[color:var(--cinza)]"
                >
                  <span className="text-[13px] font-bold">
                    {dayNumber(date)}
                  </span>
                </div>
              );
            }

            const day = dayByDate.get(date) ?? emptyDay(date);
            const countLabel = formatStudioClassCount(
              day.occurrences.length,
            );
            const own = formatOwnClassIndicator(day.ownCount);
            const availability = formatAvailabilityIndicator(
              day.eligibleOptionCount,
            );
            const ariaLabel = `${formatLongDate(date)}, ${countLabel}${
              own ? `, ${own}` : ""
            }${availability ? `, ${availability}` : ""}`;

            return (
              <Link
                key={date}
                href={buildStudentCalendarHref({ view: "dia", date })}
                aria-label={ariaLabel}
                data-month-cell={date}
                className="flex min-h-[96px] min-w-0 flex-col items-start gap-1 rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)] p-2.5 text-left focus-visible:shadow-[var(--foco)] focus-visible:outline-none hover:bg-[var(--pessego-claro)]"
              >
                <span className="text-[13px] font-extrabold">
                  {dayNumber(date)}
                </span>
                <span className="text-[12px] leading-tight text-[color:var(--cinza)]">
                  {countLabel}
                </span>
                {own ? (
                  <span
                    className={`${TAG_BASE} border border-[var(--preto)] bg-[var(--pessego)] font-bold text-[color:var(--preto)]`}
                  >
                    {own}
                  </span>
                ) : null}
                {availability ? (
                  <span className="break-words text-[11.5px] font-semibold leading-tight text-[color:var(--grafite)]">
                    {availability}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
