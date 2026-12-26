import type { StudentCalendarDay } from "../../../../modules/student-area/domain/calendar";
import { StatePanel } from "../../../../modules/ui/components/admin-primitives";
import { StudentCalendarCard } from "./student-calendar-card";

/**
 * Vista Dia do calendario do aluno (ALUC-13, ALUC-18, ALUC-40): agenda
 * vertical completa do estudio ordenada por horario e chave; cada card e um
 * link para o painel de detalhe e nenhuma acao vive no card. Nao existe
 * lista de agendamento separada; dia sem aulas mostra estado vazio claro sem
 * esconder a navegacao do frame.
 */
export function CalendarDayView({
  day,
  selectedKey = null,
}: {
  day: StudentCalendarDay;
  selectedKey?: string | null;
}) {
  const occurrences = [...day.occurrences].sort(
    (a, b) =>
      a.startTime.localeCompare(b.startTime) || a.key.localeCompare(b.key),
  );

  if (occurrences.length === 0) {
    return (
      <div data-calendar-view="dia">
        <StatePanel
          kind="empty"
          title="Nenhuma aula neste dia"
          body="Escolha outra data ou navegue pelo período para encontrar a próxima turma."
        />
      </div>
    );
  }

  return (
    <div data-calendar-view="dia" data-calendar-day={day.date}>
      <section aria-label="Aulas do dia" className="flex flex-col gap-[10px]">
        {occurrences.map((occurrence) => (
          <StudentCalendarCard
            key={occurrence.key}
            occurrence={occurrence}
            variant="day"
            view="dia"
            date={day.date}
            selected={occurrence.key === selectedKey}
          />
        ))}
      </section>
    </div>
  );
}
