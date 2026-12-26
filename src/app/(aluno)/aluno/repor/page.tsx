import { redirect } from "next/navigation";

// /aluno/repor virou redirect fino para a pagina unica do aluno; o agendamento
// acontece somente pelo painel de detalhe da aula.

export const dynamic = "force-dynamic";

export default function LegacyStudentMakeupRedirect() {
  redirect("/aluno");
}
