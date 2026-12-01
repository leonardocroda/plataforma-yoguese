import Link from "next/link";

import {
  buildGradeHref,
  type CalendarView,
} from "../../../modules/bookings/domain/calendar";
import { addDays } from "../../../modules/classes/domain/occurrences";
import { Icon } from "../../../modules/ui/components/icon";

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
    <section className="mb-6">
      <header className="mb-5">
        <h1
          id="agenda-titulo"
          tabIndex={-1}
          className="text-[30px] font-extrabold tracking-[-0.04em] lg:text-[34px]"
        >
          Agenda
        </h1>
        <p className="mt-1 text-[15px] text-[color:var(--cinza)]">
          O dia vem primeiro; Semana e Mês ajudam a escolher a próxima data.
        </p>
      </header>

      <nav
        aria-label="Navegação do calendário"
        className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between"
      >
        <div aria-label="Visualização" className="flex flex-wrap items-center gap-2">
          {TABS.map((tab) => (
            <Link
              key={tab.view}
              href={href(tab.view, date)}
              aria-current={view === tab.view ? "page" : undefined}
              className={`btn peq min-h-11 ${view === tab.view ? "btn-pes" : "btn-sec"}`}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <Link
            href={href(view, previousDate)}
            className="btn btn-sec peq min-h-11"
            aria-label="Período anterior"
          >
            <Icon name="anterior" /> Anterior
          </Link>
          <Link
            href={href(view, nextDate)}
            className="btn btn-sec peq min-h-11"
            aria-label="Próximo período"
          >
            Próxima <Icon name="proximo" />
          </Link>

          <form method="get" action="/grade" className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="view" value={view} />
            <label className="grid gap-1 text-[13.5px] font-semibold">
              <span>Data</span>
              <input
                type="date"
                name="data"
                defaultValue={date}
                className="min-h-11 rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)] px-3 py-2"
              />
            </label>
            <button type="submit" className="btn btn-sec peq min-h-11">
              Ir
            </button>
          </form>

          <Link href={href(view, today)} className="btn btn-sec peq min-h-11">
            Hoje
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
