import { getStudentCreditsView } from "../../../../modules/student-area/services/credits";
import { requireStudentPageActor } from "../../../../modules/student-area/services/session";
import {
  PageHeader,
  StatePanel,
} from "../../../../modules/ui/components/admin-primitives";
import { StudentCreditsView } from "./student-credits-view";
import { StudentPage } from "../student-page";

// Meus creditos (ALUV-36, ALUV-37, ALUV-44, ALUV-45, ALUV-52): le os creditos
// do aluno da sessao e delega a composicao visual. Falha de leitura vira
// estado de erro distinto, com tentativa, sem vazar erro interno.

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
      <StudentPage>
        <PageHeader
          title="Meus créditos"
          description="Créditos de reposição, origem e histórico de uso."
        />
        <StatePanel
          kind="error"
          title="Não foi possível carregar os créditos"
          retryHref="/aluno/creditos"
        />
      </StudentPage>
    );
  }

  return <StudentCreditsView view={view} />;
}
