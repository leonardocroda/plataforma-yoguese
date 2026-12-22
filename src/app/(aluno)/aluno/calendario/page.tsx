import { hourLabel } from "../../../../modules/bookings/domain/presentation";
import {
  formatLongDate,
  formatWeekdayTime,
} from "../../../../modules/student-area/domain/presentation";
import { getStudentCalendar } from "../../../../modules/student-area/services/calendar";
import { requireStudentPageActor } from "../../../../modules/student-area/services/session";
import { StatePanel } from "../../../../modules/ui/components/admin-primitives";

// Calendario do aluno (ALU-81 a ALU-86): proximas aulas em ordem cronologica
// e historico do mais recente ao mais antigo, com data, hora, modalidade,
// tipo e status prontos do servico. Falha de leitura vira estado de erro.

export const dynamic = "force-dynamic";

/** Composicao visual do calendario, separada da leitura para testes. */
export function StudentCalendarView({ calendar }: { calendar: {
  upcoming: Array<{
    key: string;
    date: string;
    startTime: string;
    classTypeName: string;
    typeLabel: string;
    statusLabel: string;
  }>;
  history: Array<{
    key: string;
    date: string;
    startTime: string;
    classTypeName: string;
    typeLabel: string;
    statusLabel: string;
  }>;
} }) {
  const empty = calendar.upcoming.length === 0 && calendar.history.length === 0;

  return (
    <div className="mx-auto flex w-full max-w-[760px] min-w-0 flex-col gap-8 pb-4">
      <header>
        <h1 className="text-[34px] font-extrabold leading-[0.95] tracking-[-0.04em]">
          Meu calendário
        </h1>
      </header>

      {empty ? (
        <section data-state="empty" className="rounded-[var(--r-lg)] border-2 border-dashed border-[var(--grafite)] p-5 sm:p-6">
          <h2 className="text-[22px] font-extrabold tracking-[-0.02em]">
            Nenhuma aula no seu calendário
          </h2>
          <p className="mt-2 text-[15px] text-[color:var(--grafite)]">
            Suas aulas fixas e reposições aparecem aqui.
          </p>
        </section>
      ) : null}

      <section aria-labelledby="calendar-upcoming-heading">
        <h2
          id="calendar-upcoming-heading"
          className="border-b-2 border-[var(--preto)] pb-3 text-[28px] font-extrabold tracking-[-0.03em]"
        >
          Próximas aulas
        </h2>
        {calendar.upcoming.length === 0 ? (
          <p className="mt-4 text-[15px] text-[color:var(--cinza)]">
            Nenhuma aula marcada para os próximos dias.
          </p>
        ) : (
          <ul className="divide-y-2 divide-[var(--preto)]">
            {calendar.upcoming.map((item) => (
              <li key={item.key} className="py-4">
                <p className="text-[20px] font-extrabold tracking-[-0.02em]">
                  {formatWeekdayTime(item.date, item.startTime)}
                </p>
                <p className="mt-1 text-[15px] text-[color:var(--cinza)]">
                  {item.classTypeName}
                </p>
                <p className="mt-1 text-[15px]">
                  <span>{item.typeLabel}</span>
                  <span aria-hidden="true"> • </span>
                  <span>{item.statusLabel}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="calendar-history-heading">
        <h2
          id="calendar-history-heading"
          className="border-b-2 border-[var(--preto)] pb-3 text-[28px] font-extrabold tracking-[-0.03em]"
        >
          Histórico
        </h2>
        {calendar.history.length === 0 ? (
          <p className="mt-4 text-[15px] text-[color:var(--cinza)]">
            Nenhuma aula passada ainda.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--linha)]">
            {calendar.history.map((item) => (
              <li key={item.key} className="py-4">
                <p className="text-[19px] font-extrabold tracking-[-0.02em]">
                  {formatLongDate(item.date)}, {hourLabel(item.startTime)}
                </p>
                <p className="mt-1 text-[15px] text-[color:var(--cinza)]">
                  {item.classTypeName}
                </p>
                <p className="mt-1 text-[15px]">
                  <span>{item.typeLabel}</span>
                  <span aria-hidden="true"> • </span>
                  <span>{item.statusLabel}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default async function StudentCalendarPage() {
  const { db } = await import("../../../../db");
  const actor = await requireStudentPageActor(db);
  if (!actor) return null;

  let calendar;
  try {
    calendar = await getStudentCalendar(db, actor.studentId);
  } catch {
    return (
      <StatePanel
        kind="error"
        title="Não foi possível carregar o calendário"
        retryHref="/aluno/calendario"
      />
    );
  }

  return <StudentCalendarView calendar={calendar} />;
}
