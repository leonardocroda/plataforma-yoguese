import { getStudentCreditsView } from "../../../../modules/student-area/services/credits";
import { requireStudentPageActor } from "../../../../modules/student-area/services/session";
import { StatePanel } from "../../../../modules/ui/components/admin-primitives";
import { StudentCreditsView } from "./student-credits-view";

// Meus creditos (ALU-87 a ALU-94): le os creditos do aluno da sessao e
// delega a composicao visual. Falha de leitura vira estado de erro com
// tentativa.

export const dynamic = "force-dynamic";

export default async function StudentCreditsPage() {
  const { db } = await import("../../../../db");
  const actor = await requireStudentPageActor(db);
  if (!actor) return null;

  let view;
  try {
    view = await getStudentCreditsView(db, actor.studentId);
  } catch {
    return (
      <StatePanel
        kind="error"
        title="Não foi possível carregar os créditos"
        retryHref="/aluno/creditos"
      />
    );
  }

  return <StudentCreditsView view={view} />;
}
