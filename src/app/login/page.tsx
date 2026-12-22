import { redirect } from "next/navigation";
import Image from "next/image";
import { getSession } from "../../modules/auth/services/session";
import { resolveStudentLoginDestination } from "../../modules/student-area/services/session";
import { LoginForm } from "./login-form";

/**
 * Tela de login (AUTH-02, AUTH-07, ALU-19 a ALU-21): fora dos route groups,
 * o guard do (admin) nao a alcanca. Sessao existente segue por papel e
 * pendencia; sem sessao, o cartao neutro atende aos dois papeis.
 */
export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    const { db } = await import("../../db");
    redirect(await resolveStudentLoginDestination(db, session));
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-10">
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
          Entre com seu e-mail e senha. Se você ainda não tem acesso, fale com o
          estúdio.
        </p>
        <LoginForm />
      </div>
    </main>
  );
}
