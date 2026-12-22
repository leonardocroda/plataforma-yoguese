"use client";

import { useActionState } from "react";
import {
  changePasswordAction,
  type ChangePasswordState,
} from "../../modules/auth/student-password-actions";
import { ActionFeedback } from "../../modules/ui/components/action-feedback";
import { Button, Field } from "../../modules/ui/components/kit";

/**
 * Formulario de criacao de nova senha do aluno (ALU-10, ALU-11, ALU-19):
 * dois campos no estilo do guia, erro da action em ActionFeedback, botao de
 * salvar e acao de sair fora do formulario principal.
 */

const INITIAL_STATE: ChangePasswordState = {};

export function ChangePasswordFormView({
  state = INITIAL_STATE,
  pending = false,
  formAction,
  logoutAction,
}: {
  state?: ChangePasswordState;
  pending?: boolean;
  formAction?: (formData: FormData) => void;
  logoutAction: () => void | Promise<void>;
}) {
  const action = formAction ?? (() => undefined);
  const feedback = {
    ok: false,
    message: state.error,
    field: state.field,
  };

  return (
    <div>
      <form action={action}>
        <Field label="Nova senha" id="nova-senha-input">
          <input
            id="nova-senha-input"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
          />
        </Field>

        <Field label="Confirme a nova senha" id="nova-senha-confirmacao">
          <input
            id="nova-senha-confirmacao"
            name="confirmation"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
          />
        </Field>

        <ActionFeedback state={feedback} />

        <Button type="submit" variant="prim" disabled={pending}>
          {pending ? "Salvando…" : "Salvar nova senha"}
        </Button>
      </form>

      <form action={logoutAction} className="mt-4 text-center">
        <Button type="submit" variant="txt" small>
          Sair
        </Button>
      </form>
    </div>
  );
}

export function ChangePasswordForm({
  logoutAction,
}: {
  logoutAction: () => void | Promise<void>;
}) {
  const [state, formAction, pending] = useActionState<
    ChangePasswordState,
    FormData
  >(changePasswordAction, INITIAL_STATE);

  return (
    <ChangePasswordFormView
      state={state}
      pending={pending}
      formAction={formAction}
      logoutAction={logoutAction}
    />
  );
}
