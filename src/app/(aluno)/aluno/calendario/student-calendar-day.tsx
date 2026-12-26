import type { StudentCalendarDay } from "../../../../modules/student-area/domain/calendar";
import { StatePanel } from "../../../../modules/ui/components/admin-primitives";
import { StudentCalendarCard } from "./student-calendar-card";

/**
 * Vista Dia do calendario do aluno (ALUV-18 a ALUV-23, ALUV-27 a ALUV-35,
 * ALUV-59 a ALUV-72, ALUV-74, ALUV-75): agenda vertical completa do estudio
 * ordenada por horario e chave, com as acoes elegiveis dentro de cada card.
 * Nao existe lista de agendamento separada; dia sem aulas mostra estado vazio
 * claro sem esconder a navegacao do frame.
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
            selected={occurrence.key === selectedKey}
          />
        ))}
      </section>
    </div>
  );
}
