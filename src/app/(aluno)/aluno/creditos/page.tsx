import { redirect } from "next/navigation";

// /aluno/creditos virou redirect fino para a pagina unica do aluno; o layout
// existente continua aplicando as guardas antes de chegar aqui.

export const dynamic = "force-dynamic";

export default function LegacyStudentCreditsRedirect() {
  redirect("/aluno");
}
