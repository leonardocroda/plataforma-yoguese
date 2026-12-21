"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  generateNewTemporaryPasswordAction,
  releaseStudentAccessAction,
} from "../../../../modules/auth/student-access-actions";
import { ActionFeedback } from "../../../../modules/ui/components/action-feedback";
import { Button, Field } from "../../../../modules/ui/components/kit";

// Cartao de acesso do aluno (ALU-02, ALU-07, ALU-08): mostra o estado da
// conta, o e-mail de login e entrega a senha temporaria uma unica vez com
// confirmacao. A senha vive so no estado local da resposta - nunca em storage,
// URL ou cookie; recarregar a pagina perde a senha.

export type StudentAccessViewState = {
  ok: boolean;
  message: string;
  temporaryPassword?: string;
  loginEmail?: string;
};

const INITIAL_STATE: StudentAccessViewState = { ok: false, message: "" };

const INPUT_CLASS =
  "min-h-[50px] w-full rounded-[var(--r-md)] border-2 border-[var(--preto)] bg-[var(--pena)] px-3 text-[15px]";

export type StudentAccessViewProps = {
  hasAccess: boolean;
  loginEmail: string | null;
  state?: StudentAccessViewState;
  pending?: boolean;
  formAction?: (formData: FormData) => void;
};

/** Parte visual pura do cartao, sem hooks, para testes de markup. */
export function StudentAccessView({
  hasAccess,
  loginEmail,
  state = INITIAL_STATE,
  pending = false,
  formAction,
}: StudentAccessViewProps) {
  const action = formAction ?? (() => undefined);

  return (
    <section
      id="student-access"
      className="border-t-2 border-t-[var(--preto)] pt-4"
    >
      <h2 className="mb-2 text-[22px]">Acesso do aluno</h2>

      {hasAccess ? (
        <div className="mb-3">
          <Field
            label="E-mail de login"
            id="student-access-login-email"
            help="O aluno entra na área com este e-mail e a senha atual."
          >
            <input
              type="email"
              readOnly
              value={loginEmail ?? ""}
              className={INPUT_CLASS}
            />
          </Field>
        </div>
      ) : (
        <p className="m-0 mb-3 text-[15px] text-[color:var(--cinza)]">
          Este aluno ainda não tem conta de acesso.
        </p>
      )}

      <form action={action} className="mt-3">
        <Button
          type="submit"
          variant={hasAccess ? "sec" : "prim"}
          disabled={pending}
        >
          {hasAccess
            ? pending
              ? "Gerando…"
              : "Gerar nova senha temporária"
            : pending
              ? "Liberando…"
              : "Liberar acesso"}
        </Button>
      </form>

      {state.ok ? (
        <div
          role="status"
          className="mt-4 rounded-[var(--r-md)] border-2 border-[var(--preto)] bg-[var(--papel)] p-4 text-[15px]"
        >
          <p className="m-0 font-medium">{state.message}</p>
          {state.loginEmail ? (
            <p className="m-0 mt-2">
              E-mail de login: <code>{state.loginEmail}</code>
            </p>
          ) : null}
          {state.temporaryPassword ? (
            <p className="m-0 mt-2">
              Senha temporária: <code>{state.temporaryPassword}</code>
            </p>
          ) : null}
          <p className="m-0 mt-2 text-[14px] text-[color:var(--cinza)]">
            Copie a senha temporária agora: ela não aparece de novo depois de
            recarregar a página.
          </p>
        </div>
      ) : (
        <ActionFeedback state={state} />
      )}
    </section>
  );
}

/** Cartao cliente do detalhe: chama a action certa e atualiza o estado. */
export function StudentAccessCard({
  studentId,
  hasAccess,
  loginEmail,
}: {
  studentId: string;
  hasAccess: boolean;
  loginEmail: string | null;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<
    StudentAccessViewState,
    FormData
  >(
    async () => {
      const result = hasAccess
        ? await generateNewTemporaryPasswordAction(studentId)
        : await releaseStudentAccessAction(studentId);
      if (!result.ok) {
        return { ok: false, message: result.error };
      }
      return {
        ok: true,
        message: hasAccess
          ? "Nova senha temporária gerada."
          : "Acesso liberado.",
        temporaryPassword: result.value.temporaryPassword,
        loginEmail: result.value.loginEmail,
      };
    },
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  return (
    <StudentAccessView
      hasAccess={hasAccess}
      loginEmail={loginEmail}
      state={state}
      pending={pending}
      formAction={formAction}
    />
  );
}
