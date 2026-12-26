import {
  buildStudentCalendarHref,
  type StudentCalendarDay,
  type StudentCalendarWindow,
} from "../../../../modules/student-area/domain/calendar";
import { StatePanel } from "../../../../modules/ui/components/admin-primitives";
import { StudentPage } from "../student-page";
import {
  StudentCreditsSummary,
  type StudentCreditsSummaryData,
} from "../student-credits-summary";
import { CalendarDayView } from "./student-calendar-day";
import { CalendarMonthView } from "./student-calendar-month";
import { StudentCalendarNav } from "./student-calendar-nav";
import { CalendarWeekView } from "./student-calendar-week";

// Moldura compartilhada do calendario do aluno (ALUV-23, ALUV-27, ALUV-28,
// ALUV-44, ALUV-45, ALUV-47, ALUV-48, ALUV-54, ALUV-66, ALUV-67): cabecalho e
// navegacao sempre visiveis, corpo carregado da vista ativa (Dia/Semana/Mes) ou
// erro com tentativa preservando view/data resolvidos. A falha nunca e exibida
// como estado vazio e nenhuma mensagem interna entra no frame.

type StudentCalendarFrameProps = {
  window: StudentCalendarWindow;
  today: string;
  /** Dias sanitizados do servico; ausente significa falha de leitura. */
  days?: StudentCalendarDay[];
  /** Resumo de creditos; `null` e falha e `undefined` omite a secao. */
  credits?: StudentCreditsSummaryData | null;
};

function emptyDay(date: string): StudentCalendarDay {
  return {
    date,
    occurrences: [],
    ownCount: 0,
    eligibleOptionCount: 0,
  };
}

/** Corpo da vista ativa; recebe somente janela/dias ja sanitizados. */
function CalendarBody({
  window,
  days,
}: {
  window: StudentCalendarWindow;
  days: StudentCalendarDay[];
}) {
  if (window.view === "dia") {
    const day =
      days.find((candidate) => candidate.date === window.date) ??
      emptyDay(window.date);
    return <CalendarDayView day={day} />;
  }

  if (window.view === "semana") {
    return <CalendarWeekView window={window} days={days} />;
  }

  return <CalendarMonthView window={window} days={days} />;
}

export function StudentCalendarFrame({
  window,
  today,
  days,
  credits,
}: StudentCalendarFrameProps) {
  const failed = days === undefined;

  return (
    <StudentPage>
      <div
        data-student-calendar-frame="true"
        data-calendar-state={failed ? "error" : "loaded"}
        className="flex min-w-0 flex-col gap-5"
      >
        <StudentCalendarNav window={window} today={today} />

        {credits !== undefined ? (
          <StudentCreditsSummary summary={credits} />
        ) : null}

        {failed ? (
          <StatePanel
            kind="error"
            title="Não foi possível carregar o calendário"
            body="A leitura da agenda falhou. Tente de novo em instantes."
            retryHref={buildStudentCalendarHref({
              view: window.view,
              date: window.date,
            })}
          />
        ) : (
          <CalendarBody window={window} days={days} />
        )}
      </div>
    </StudentPage>
  );
}
