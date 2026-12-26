import { todayInStudio } from "../../../modules/classes/domain/occurrences";
import {
  resolveStudentCalendarParams,
  resolveStudentCalendarSelection,
  type StudentCalendarAgenda,
} from "../../../modules/student-area/domain/calendar";
import { getStudentCalendarAgenda } from "../../../modules/student-area/services/calendar";
import {
  getStudentCreditsView,
  type StudentCreditsView,
} from "../../../modules/student-area/services/credits";
import { requireStudentPageActor } from "../../../modules/student-area/services/session";
import { StudentCalendarFrame } from "./calendario/student-calendar-view";

// Pagina unica do aluno em /aluno: a URL escolhe a janela Dia/Semana/Mes com
// fallback seguro para Semana de hoje; a leitura usa somente o aluno da sessao
// e falhas viram erro com tentativa preservando view/data resolvidos. O resumo
// de creditos e a agenda sao lidos em paralelo com falhas independentes.

export const dynamic = "force-dynamic";

type StudentCalendarSearchParams = {
  view?: string | string[];
  data?: string | string[];
  ocorrencia?: string | string[];
};

function singleValue(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

async function readCredits(
  db: Parameters<typeof getStudentCreditsView>[0],
  studentId: string,
): Promise<StudentCreditsView | null> {
  try {
    return await getStudentCreditsView(db, studentId);
  } catch {
    return null;
  }
}

async function readAgenda(
  db: Parameters<typeof getStudentCalendarAgenda>[0],
  studentId: string,
  window: Parameters<typeof getStudentCalendarAgenda>[2],
): Promise<StudentCalendarAgenda | null> {
  try {
    return await getStudentCalendarAgenda(db, studentId, window);
  } catch {
    return null;
  }
}

export default async function StudentCalendarPage({
  searchParams,
}: {
  searchParams: Promise<StudentCalendarSearchParams>;
}) {
  const { db } = await import("../../../db");
  const params = await searchParams;
  const today = todayInStudio();
  const window = resolveStudentCalendarParams({
    view: singleValue(params.view),
    data: singleValue(params.data),
    today,
  });

  const actor = await requireStudentPageActor(db);
  if (!actor) return null;

  const [credits, agenda] = await Promise.all([
    readCredits(db, actor.studentId),
    readAgenda(db, actor.studentId, window),
  ]);
  const occurrences = (agenda?.days ?? []).flatMap((day) => day.occurrences);
  const selection = resolveStudentCalendarSelection({
    occurrences,
    ocorrencia: singleValue(params.ocorrencia),
  });

  return (
    <StudentCalendarFrame
      window={agenda?.window ?? window}
      today={today}
      days={agenda?.days}
      credits={
        credits ? { count: credits.count, expiryHint: credits.expiryHint } : null
      }
      selection={selection}
    />
  );
}
