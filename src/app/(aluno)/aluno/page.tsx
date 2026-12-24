import {
  getStudentHome,
  type StudentHome,
} from "../../../modules/student-area/services/home";
import { requireStudentPageActor } from "../../../modules/student-area/services/session";
import {
  PageHeader,
  StatePanel,
} from "../../../modules/ui/components/admin-primitives";
import { StudentHomeView } from "./student-home-view";
import { StudentPage } from "./student-page";

// Home do aluno (ALUV-29, ALUV-34, ALUV-35, ALUV-44, ALUV-45, ALUV-52): le os
// dados do aluno da sessao e delega a composicao visual. Falha de leitura vira
// estado de erro com tentativa, nunca uma tela quebrada ou vazia.

export const dynamic = "force-dynamic";

export default async function StudentHomePage() {
  const { db } = await import("../../../db");
  const actor = await requireStudentPageActor(db);
  if (!actor) return null;

  let home: StudentHome;
  try {
    home = await getStudentHome(db, actor.studentId);
  } catch {
    return (
      <StudentPage>
        <PageHeader
          title="Home"
          description="Suas aulas, créditos e aulas extras."
        />
        <StatePanel
          kind="error"
          title="Não foi possível carregar sua Home"
          retryHref="/aluno"
        />
      </StudentPage>
    );
  }

  return (
    <StudentHomeView
      home={{
        ...home,
        studentName: home.studentName || actor.name,
      }}
    />
  );
}
