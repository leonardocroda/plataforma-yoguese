import { getStudentCalendar } from "../../../../modules/student-area/services/calendar";
import { requireStudentPageActor } from "../../../../modules/student-area/services/session";
import { StatePanel } from "../../../../modules/ui/components/admin-primitives";
import { StudentCalendarView } from "./student-calendar-view";

// Calendario do aluno (ALU-81 a ALU-86): le proximas aulas e historico do
// aluno da sessao e delega a composicao visual. Falha de leitura vira estado
// de erro com tentativa.

export const dynamic = "force-dynamic";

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
