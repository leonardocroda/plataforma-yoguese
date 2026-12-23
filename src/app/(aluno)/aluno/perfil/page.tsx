import { getStudentProfile } from "../../../../modules/students/services/students";
import { requireStudentPageActor } from "../../../../modules/student-area/services/session";
import { StatePanel } from "../../../../modules/ui/components/admin-primitives";
import { StudentProfileView } from "./student-profile-view";

// Meu perfil somente leitura (ALU-95 a ALU-97): le o perfil do aluno da
// sessao e delega a composicao visual, sem nenhum controle de edicao ou
// acao de escrita.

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
      <StatePanel
        kind="error"
        title="Não foi possível carregar o perfil"
        retryHref="/aluno/perfil"
      />
    );
  }

  if (!result.ok) {
    return (
      <StatePanel
        kind="error"
        title="Não foi possível carregar o perfil"
        retryHref="/aluno/perfil"
      />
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
