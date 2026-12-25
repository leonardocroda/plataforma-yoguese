import { getStudentProfile } from "../../../../modules/students/services/students";
import { requireStudentPageActor } from "../../../../modules/student-area/services/session";
import {
  PageHeader,
  StatePanel,
} from "../../../../modules/ui/components/admin-primitives";
import { StudentProfileView } from "./student-profile-view";
import { StudentPage } from "../student-page";

// Meu perfil somente leitura (ALUV-38 a ALUV-40, ALUV-44, ALUV-45, ALUV-52):
// le o perfil do aluno da sessao e delega a composicao visual, sem nenhum
// controle de edicao ou acao de escrita. Falha de leitura ou resultado
// invalido vira estado de erro distinto, com tentativa, sem vazar erro interno.

export const dynamic = "force-dynamic";

export default async function StudentProfilePage() {
  const { db } = await import("../../../../db");
  const actor = await requireStudentPageActor(db);
  if (!actor) return null;

  let result;
  try {
    result = await getStudentProfile(db, actor.studentId);
  } catch {
    return (
      <StudentPage>
        <PageHeader
          title="Meu perfil"
          description="Seus dados e aulas fixas ativas."
        />
        <StatePanel
          kind="error"
          title="Não foi possível carregar o perfil"
          retryHref="/aluno/perfil"
        />
      </StudentPage>
    );
  }

  if (!result.ok) {
    return (
      <StudentPage>
        <PageHeader
          title="Meu perfil"
          description="Seus dados e aulas fixas ativas."
        />
        <StatePanel
          kind="error"
          title="Não foi possível carregar o perfil"
          retryHref="/aluno/perfil"
        />
      </StudentPage>
    );
  }

  const profile = result.value;
  return (
    <StudentProfileView
      data={{
        student: profile.student,
        plan: profile.plan,
        fixedEnrollments: profile.fixedEnrollments,
      }}
    />
  );
}
