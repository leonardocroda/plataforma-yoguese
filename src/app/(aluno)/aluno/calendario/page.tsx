import { todayInStudio } from "../../../../modules/classes/domain/occurrences";
import {
  resolveStudentCalendarParams,
  type StudentCalendarAgenda,
} from "../../../../modules/student-area/domain/calendar";
import { getStudentCalendarAgenda } from "../../../../modules/student-area/services/calendar";
import { requireStudentPageActor } from "../../../../modules/student-area/services/session";
import { StudentCalendarFrame } from "./student-calendar-view";

// Calendario do aluno (ALUV-11 a ALUV-16, ALUV-22, ALUV-28, ALUV-44,
// ALUV-45, ALUV-52, ALUV-57): a URL escolhe a janela Dia/Semana/Mes com
// fallback seguro para Semana de hoje; a leitura usa somente o aluno da sessao
// e falhas viram erro com tentativa preservando view/data resolvidos.

export const dynamic = "force-dynamic";

type StudentCalendarSearchParams = {
  view?: string | string[];
  data?: string | string[];
};

function singleValue(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export default async function StudentCalendarPage({
  searchParams,
}: {
  searchParams: Promise<StudentCalendarSearchParams>;
}) {
  const { db } = await import("../../../../db");
  const params = await searchParams;
  const today = todayInStudio();
  const window = resolveStudentCalendarParams({
    view: singleValue(params.view),
    data: singleValue(params.data),
    today,
  });

  const actor = await requireStudentPageActor(db);
  if (!actor) return null;

  let agenda: StudentCalendarAgenda | null = null;
  try {
    agenda = await getStudentCalendarAgenda(db, actor.studentId, window);
  } catch {
    agenda = null;
  }

  return (
    <StudentCalendarFrame
      window={agenda?.window ?? window}
      today={today}
      days={agenda?.days}
    />
  );
}
