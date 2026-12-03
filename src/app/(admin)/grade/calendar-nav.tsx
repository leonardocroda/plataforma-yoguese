import Link from "next/link";

import {
  buildGradeHref,
  type CalendarView,
} from "../../../modules/bookings/domain/calendar";
import {
  formatCalendarDayMonth,
  formatCalendarLongDate,
} from "../../../modules/bookings/domain/presentation";
import { addDays } from "../../../modules/classes/domain/occurrences";
import { Icon } from "../../../modules/ui/components/icon";
import { CalendarDatePicker } from "./calendar-date-picker";

const TABS: Array<{ view: CalendarView; label: string }> = [
  { view: "dia", label: "Dia" },
  { view: "semana", label: "Semana" },
  { view: "mes", label: "Mês" },
];

/** Toda mudanca de vista, periodo ou data e um link/GET sem `ocorrencia`.
 * A selecao so volta por um clique explicito em uma aula da nova janela. */
export function CalendarNav({
  view,
  date,
  today,
}: {
  view: CalendarView;
  date: string;
  today: string;
  /** Aceito ate a T22 retirar o consumo legado; nunca entra nos links. */
  selection?: string;
}) {
  const previousDate = shiftDate(date, view, -1);
  const nextDate = shiftDate(date, view, 1);
  const href = (nextView: CalendarView, nextDate: string) =>
    `${buildGradeHref({ view: nextView, date: nextDate })}#agenda-titulo`;

  return (
    <section className="mb-[22px]">
      <header className="mb-[22px] flex items-start justify-between gap-4">
        <div>
          <h1
            id="agenda-titulo"
            tabIndex={-1}
            className="text-[30px] font-extrabold tracking-[-0.04em] lg:text-[34px]"
          >
            Agenda
          </h1>
          <p className="mt-1 text-[14px] text-[color:var(--cinza)]">
            {formatCalendarLongDate(date)}
          </p>
        </div>
        <Link href={href(view, today)} className="btn btn-sec peq min-h-11 flex-none">
          Hoje
        </Link>
      </header>

      <nav
        aria-label="Navegação do calendário"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div
          aria-label="Visualização"
          className="inline-flex rounded-[13px] border border-[var(--linha)] bg-[var(--papel-2)] p-[3px]"
        >
          {TABS.map((tab) => (
            <Link
              key={tab.view}
              href={href(tab.view, date)}
              aria-current={view === tab.view ? "page" : undefined}
              className={`inline-flex min-h-11 min-w-[60px] items-center justify-center rounded-[10px] px-3 text-[14px] font-semibold sm:min-w-[66px] ${
                view === tab.view
                  ? "bg-[var(--pena)] text-[color:var(--preto)]"
                  : "text-[color:var(--cinza)]"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={href(view, previousDate)}
            className="inline-flex size-11 items-center justify-center rounded-[12px] border border-[var(--linha)] bg-[var(--pena)]"
            aria-label="Período anterior"
          >
            <Icon name="anterior" />
          </Link>
          <CalendarDatePicker
            view={view}
            date={date}
            label={formatCalendarDayMonth(date)}
          />
          <Link
            href={href(view, nextDate)}
            className="inline-flex size-11 items-center justify-center rounded-[12px] border border-[var(--linha)] bg-[var(--pena)]"
            aria-label="Próximo período"
          >
            <Icon name="proximo" />
          </Link>
        </div>
      </nav>
    </section>
  );
}

function shiftDate(date: string, view: CalendarView, amount: number): string {
  if (view === "dia") return addDays(date, amount);
  if (view === "semana") return addDays(date, amount * 7);
  return shiftMonth(date, amount);
}

function shiftMonth(date: string, amount: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 + amount, 1));
  const targetYear = target.getUTCFullYear();
  const targetMonth = target.getUTCMonth() + 1;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
  const targetDay = Math.min(day, lastDay);
  return `${targetYear}-${String(targetMonth).padStart(2, "0")}-${String(targetDay).padStart(2, "0")}`;
}
