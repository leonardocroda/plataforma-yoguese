import { getStudentMakeupOptions } from "../../../../modules/student-area/services/makeups";
import { requireStudentPageActor } from "../../../../modules/student-area/services/session";
import {
  PageHeader,
  StatePanel,
} from "../../../../modules/ui/components/admin-primitives";
import { MakeupBookingView } from "./makeup-booking";
import { StudentPage } from "../student-page";

// Tela de agendar aula extra do aluno (ALUV-41 a ALUV-45, ALUV-52, ALUV-76):
// le as opcoes elegiveis para o aluno da sessao e mostra a lista ou o motivo
// claro do vazio. Falha de leitura vira estado de erro com tentativa, sem
// vazar erro interno.

export const dynamic = "force-dynamic";

export default async function StudentMakeupPage() {
  const { db } = await import("../../../../db");
  const actor = await requireStudentPageActor(db);
  if (!actor) return null;

  let flow;
  try {
    flow = await getStudentMakeupOptions(db, actor.studentId);
  } catch {
    return (
      <StudentPage>
        <PageHeader
          title="Agendar aula"
          description="Escolha uma aula com vaga livre para usar um crédito."
        />
        <StatePanel
          kind="error"
          title="Não foi possível carregar as aulas"
          retryHref="/aluno/repor"
        />
      </StudentPage>
    );
  }

  return (
    <StudentPage>
      <PageHeader
        title="Agendar aula"
        description="Escolha uma aula com vaga livre para usar um crédito."
      />

      <MakeupBookingView options={flow.options} emptyReason={flow.emptyReason} />

      <div>
        <a href="/aluno" className="btn btn-txt peq self-start">
          Voltar para a Home
        </a>
      </div>
    </StudentPage>
  );
}
