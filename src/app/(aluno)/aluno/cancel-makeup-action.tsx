"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { cancelMakeupAction } from "../../../modules/student-area/actions";
import {
  ActionFeedback,
  type ActionFeedbackState,
} from "../../../modules/ui/components/action-feedback";
import { ConfirmDialog } from "../../../modules/ui/components/confirm-dialog";
import { useStudentActionFeedback } from "./student-action-feedback";

// Cancelamento de reposicao marcada (ALU-70, ALU-76, ALU-77, ALU-80): so
// aparece nas reservas de reposicao do aluno; pede confirmacao antes de
// cancelar, explica a consequencia no credito com 24h ou mais e abaixo de
// 24h, mostra o feedback devolvido pela action e atualiza a tela.

const INITIAL_STATE: ActionFeedbackState = { ok: false };
const CONSEQUENCE =
  "Com 24 horas ou mais de antecedência, a aula extra é cancelada e o crédito volta para Disponível com o vencimento original. Abaixo de 24 horas, a aula fica como falta e o crédito é cancelado.";

export type CancelMakeupActionViewProps = {
  bookingId: string;
  state?: ActionFeedbackState;
  pending?: boolean;
  formAction?: (formData: FormData) => void;
  showFeedback?: boolean;
};

/** Parte visual pura do cancelamento, sem hooks, para testes de markup. */
export function CancelMakeupActionView({
  bookingId,
  state = INITIAL_STATE,
  pending = false,
  formAction,
  showFeedback = true,
}: CancelMakeupActionViewProps) {
  const action = formAction ?? (() => undefined);
  const formId = `cancel-makeup-${bookingId}`;

  return (
    <div>
      <form id={formId} action={action}>
        <input type="hidden" name="bookingId" value={bookingId} />
      </form>

      <ConfirmDialog
        formId={formId}
        trigger="Cancelar aula extra"
        title="Cancelar aula extra"
        consequence={CONSEQUENCE}
        confirmLabel="Confirmar cancelamento"
        cancelLabel="Manter aula extra"
        confirmDisabled={pending}
      />

      {showFeedback ? <ActionFeedback state={state} /> : null}
    </div>
  );
}

/** Botao cliente do cancelamento: chama a action e atualiza a Home. */
export function CancelMakeupAction({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const report = useStudentActionFeedback();
  const [state, formAction, pending] = useActionState<
    ActionFeedbackState,
    FormData
  >(async (_previous, formData) => {
    const result = await cancelMakeupAction({
      bookingId: String(formData.get("bookingId") ?? bookingId),
    });
    const next: ActionFeedbackState = !result.ok
      ? { ok: false, message: result.error, field: result.field }
      : { ok: true, message: result.value.feedback };
    report?.(next);
    return next;
  }, INITIAL_STATE);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  return (
    <CancelMakeupActionView
      bookingId={bookingId}
      state={state}
      pending={pending}
      formAction={formAction}
      showFeedback={report === null}
    />
  );
}
