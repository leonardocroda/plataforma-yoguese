import Link from "next/link";

import type { CalendarView } from "../../../../modules/bookings/domain/calendar";
import { formatDayMonth } from "../../../../modules/student-area/domain/presentation";
import {
  buildStudentCalendarHref,
  formatStudentCalendarPeriod,
  shiftStudentCalendarDate,
  type StudentCalendarWindow,
} from "../../../../modules/student-area/domain/calendar";
import { PageHeader } from "../../../../modules/ui/components/admin-primitives";
import { Icon } from "../../../../modules/ui/components/icon";
import { StudentCalendarDatePicker } from "./student-calendar-date-picker";

// Navegacao do calendario do aluno (ALUV-11 a ALUV-16, ALUV-44, ALUV-47,
// ALUV-48): mesmo cabecalho e desenho de controles do admin, com abas
// Dia/Semana/Mes, Hoje, setas de periodo e seletor de data nativo. Toda
// mudanca e um link/GET canonico, sem estado de cliente divergente da URL.

const TABS: Array<{ view: CalendarView; label: string }> = [
  { view: "dia", label: "Dia" },
  { view: "semana", label: "Semana" },
  { view: "mes", label: "Mês" },
];

/** Cabecalho e controles do calendario, derivados apenas da janela resolvida. */
export function StudentCalendarNav({
  window,
  today,
}: {
  window: StudentCalendarWindow;
  today: string;
}) {
  const { view, date } = window;
  const href = (nextView: CalendarView, nextDate: string) =>
    buildStudentCalendarHref({ view: nextView, date: nextDate });
  const previousDate = shiftStudentCalendarDate(date, view, -1);
  const nextDate = shiftStudentCalendarDate(date, view, 1);

  return (
    <section data-student-calendar-nav="true" className="flex flex-col gap-5">
      <PageHeader
        title="Meu calendário"
        description={formatStudentCalendarPeriod(view, date)}
        action={
          <Link
            href={href(view, today)}
            className="btn btn-sec peq min-h-11 flex-none"
          >
            Hoje
          </Link>
        }
      />

      <nav
        aria-label="Navegação do calendário"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div
          role="group"
          aria-label="Visualização"
          className="inline-flex rounded-[13px] border border-[var(--linha)] bg-[var(--papel-2)] p-[3px]"
        >
          {TABS.map((tab) => (
            <Link
              key={tab.view}
              href={href(tab.view, date)}
              aria-current={view === tab.view ? "page" : undefined}
              className={`inline-flex min-h-11 min-w-[66px] items-center justify-center rounded-[10px] px-3 text-[14px] font-semibold focus-visible:shadow-[var(--foco)] focus-visible:outline-none ${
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
            aria-label="Período anterior"
            className="inline-flex size-11 flex-none items-center justify-center rounded-[12px] border border-[var(--linha)] bg-[var(--pena)] focus-visible:shadow-[var(--foco)] focus-visible:outline-none"
          >
            <Icon name="anterior" />
          </Link>
          <StudentCalendarDatePicker
            view={view}
            date={date}
            label={formatDayMonth(date)}
          />
          <Link
            href={href(view, nextDate)}
            aria-label="Próximo período"
            className="inline-flex size-11 flex-none items-center justify-center rounded-[12px] border border-[var(--linha)] bg-[var(--pena)] focus-visible:shadow-[var(--foco)] focus-visible:outline-none"
          >
            <Icon name="proximo" />
          </Link>
        </div>
      </nav>
    </section>
  );
}
