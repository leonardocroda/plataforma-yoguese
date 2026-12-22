import { redirect } from "next/navigation";

import { logoutAction } from "../../../modules/auth/actions";
import { resolveStudentAreaAccess } from "../../../modules/student-area/services/session";
import { Button } from "../../../modules/ui/components/kit";
import { StudentShell } from "./student-shell";

/**
 * Layout guardado da area do aluno (ALU-09, ALU-22, ALU-23, ALU-26, ALU-30):
 * resolve o acesso antes de renderizar qualquer dado. Anonimo, ADMIN e troca
 * pendente seguem para a rota que os atende; ALUNO sem vinculo ve a recusa
 * com "Sair", sem dados de aluno; vinculado recebe a casca com navegacao.
 */
export default async function StudentLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { db } = await import("../../../db");
  const access = await resolveStudentAreaAccess(db);

  if (access.kind === "no-session") redirect("/login");
  if (access.kind === "admin") redirect("/grade");
  if (access.kind === "password-change") redirect("/nova-senha");

  if (access.kind === "no-student") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--papel)] px-5 py-10">
        <div className="w-full max-w-[380px] rounded-[var(--r-lg)] border-2 border-[var(--preto)] bg-[var(--pena)] p-7 text-center">
          <h1 className="mb-2 text-[24px]">Acesso indisponível</h1>
          <p className="mb-5 text-[15px] text-[color:var(--cinza)]">
            Este acesso ainda não está ligado a um aluno. Fale com o estúdio.
          </p>
          <form action={logoutAction}>
            <Button type="submit" variant="sec" small>
              Sair
            </Button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <StudentShell studentName={access.actor.name} logoutAction={logoutAction}>
      {children}
    </StudentShell>
  );
}
