import Link from "next/link";

import { getStudentMakeupOptions } from "../../../../modules/student-area/services/makeups";
import { requireStudentPageActor } from "../../../../modules/student-area/services/session";
import { StatePanel } from "../../../../modules/ui/components/admin-primitives";
import { MakeupBookingFlow } from "./makeup-booking";

// Pagina de reposicao do aluno (ALU-56, ALU-60, ALU-66, ALU-69): le as
// opcoes elegiveis para o aluno da sessao e mostra o fluxo ou o motivo claro
// do vazio. Falha de leitura vira estado de erro com tentativa.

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
      <StatePanel
        kind="error"
        title="Não foi possível carregar as reposições"
        retryHref="/aluno/repor"
      />
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[760px] min-w-0 flex-col gap-6 pb-4">
      <header>
        <h1 className="text-[34px] font-extrabold leading-[0.95] tracking-[-0.04em]">
          Agendar reposição
        </h1>
        <p className="mt-2 text-[15px] text-[color:var(--cinza)]">
          Escolha a aula em que você quer repor. Cada agendamento usa 1 crédito.
        </p>
      </header>

      <MakeupBookingFlow
        options={flow.options}
        emptyReason={flow.emptyReason}
      />

      <Link href="/aluno" className="btn btn-sec peq self-start">
        Voltar para a Home
      </Link>
    </div>
  );
}
