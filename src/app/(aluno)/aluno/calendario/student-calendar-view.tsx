import {
  buildStudentCalendarHref,
  type StudentCalendarDay,
  type StudentCalendarSelection,
  type StudentCalendarWindow,
} from "../../../../modules/student-area/domain/calendar";
import {
  formatLongDate,
  formatWeekdayTime,
} from "../../../../modules/student-area/domain/presentation";
import { StatePanel } from "../../../../modules/ui/components/admin-primitives";
import { ResponsiveWorkflow } from "../../../../modules/ui/components/responsive-workflow";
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
  /** Selecao resolvida da URL; `none` preserva o overview sem painel. */
  selection?: StudentCalendarSelection;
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
  selectedKey,
}: {
  window: StudentCalendarWindow;
  days: StudentCalendarDay[];
  selectedKey: string | null;
}) {
  if (window.view === "dia") {
    const day =
      days.find((candidate) => candidate.date === window.date) ??
      emptyDay(window.date);
    return <CalendarDayView day={day} selectedKey={selectedKey} />;
  }

  if (window.view === "semana") {
    return (
      <CalendarWeekView
        window={window}
        days={days}
        selectedKey={selectedKey}
      />
    );
  }

  return <CalendarMonthView window={window} days={days} />;
}

export function StudentCalendarFrame({
  window,
  today,
  days,
  credits,
  selection = { kind: "none", occurrence: null },
}: StudentCalendarFrameProps) {
  const failed = days === undefined;
  const selectedOccurrence =
    !failed && selection.kind === "valid" ? selection.occurrence : null;
  const invalidSelection = !failed && selection.kind === "invalid";
  const closeHref = buildStudentCalendarHref({
    view: window.view,
    date: window.date,
  });

  const body =
    days === undefined ? (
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
      <CalendarBody
        window={window}
        days={days}
        selectedKey={selectedOccurrence?.key ?? null}
      />
    );

  return (
    <StudentPage>
      <div
        data-student-calendar-frame="true"
        data-calendar-state={failed ? "error" : "loaded"}
        className="flex min-w-0 flex-col gap-5"
      >
        {selectedOccurrence ? (
          <>
            {credits !== undefined ? (
              <StudentCreditsSummary summary={credits} />
            ) : null}
            <ResponsiveWorkflow
              title="Detalhe da aula"
              closeHref={closeHref}
              closeLabel="Voltar"
              detail
              overview={
                <div className="flex min-w-0 flex-col gap-5">
                  <StudentCalendarNav window={window} today={today} />
                  {body}
                </div>
              }
            >
              <div data-student-occurrence-detail="true">
                <h2 className="text-[24px] font-extrabold tracking-[-0.03em]">
                  {formatWeekdayTime(
                    selectedOccurrence.date,
                    selectedOccurrence.startTime,
                  )}
                </h2>
                <p className="mt-1 text-[14px] text-[color:var(--cinza)]">
                  {selectedOccurrence.classTypeName} ·{" "}
                  {formatLongDate(selectedOccurrence.date)}
                </p>
              </div>
            </ResponsiveWorkflow>
          </>
        ) : (
          <>
            <StudentCalendarNav window={window} today={today} />

            {credits !== undefined ? (
              <StudentCreditsSummary summary={credits} />
            ) : null}

            {invalidSelection ? (
              <StatePanel
                kind="empty"
                title="Aula não encontrada"
                body="Ela não existe ou não está mais disponível neste período. Escolha uma aula da agenda para continuar."
              />
            ) : null}

            {body}
          </>
        )}
      </div>
    </StudentPage>
  );
}
