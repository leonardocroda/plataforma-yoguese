import { redirect } from "next/navigation";
import Image from "next/image";
import { logoutAction } from "../../modules/auth/actions";
import { resolveStudentAreaAccess } from "../../modules/student-area/services/session";
import { ChangePasswordForm } from "./change-password-form";

/**
 * Pagina de criacao de nova senha do aluno (ALU-09 a ALU-11): fora do layout
 * da area do aluno. Resolve o estado de acesso no servidor e so renderiza o
 * formulario quando a troca esta realmente pendente; os demais estados
 * seguem para a rota que os atende, sem loop.
 */
export default async function NewPasswordPage() {
  const { db } = await import("../../db");
  const access = await resolveStudentAreaAccess(db);

  if (access.kind === "no-session") redirect("/login");
  if (access.kind === "admin") redirect("/grade");
  if (access.kind === "no-student" || access.kind === "student") {
    redirect("/aluno");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--papel)] px-5 py-10">
      <div className="w-full max-w-[380px] rounded-[var(--r-lg)] border-2 border-[var(--preto)] bg-[var(--pena)] p-7">
        <Image
          src="/assets/logo.png"
          alt="Yogue-se"
          width={343}
          height={72}
          className="mb-5 h-[34px] w-auto"
        />
        <h1 className="mb-1 text-[26px] tracking-[-0.03em]">Yogue-se</h1>
        <p className="mb-5 text-[15px] text-[color:var(--cinza)]">
          Crie sua nova senha. A senha temporária deixa de valer assim que você
          salvar a nova.
        </p>
        <ChangePasswordForm logoutAction={logoutAction} />
      </div>
    </main>
  );
}
