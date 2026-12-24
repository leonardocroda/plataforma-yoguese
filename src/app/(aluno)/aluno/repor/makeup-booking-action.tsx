"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { bookMakeupAction } from "../../../../modules/student-area/actions";
import { makeupBookedMessage } from "../../../../modules/student-area/domain/presentation";
import {
  ActionFeedback,
  type ActionFeedbackState,
} from "../../../../modules/ui/components/action-feedback";
import { ConfirmDialog } from "../../../../modules/ui/components/confirm-dialog";
import { useStudentActionFeedback } from "../student-action-feedback";

// Confirmacao compartilhada do agendamento de aula extra (ALUV-28, ALUV-30,
// ALUV-31, ALUV-32, ALUV-68, ALUV-70, ALUV-71, ALUV-72): usada pela lista de
// /aluno/repor e pelos cards elegiveis da vista Dia, sem alterar a action nem
// a URL atual.

const INITIAL_STATE: ActionFeedbackState = { ok: false };
const CONSEQUENCE =
  "Você usará 1 crédito para agendar esta aula. Deseja confirmar?";

export type MakeupBookingActionViewProps = {
  classSlotId: string;
  date: string;
  creditId: string;
  state?: ActionFeedbackState;
  pending?: boolean;
  formAction?: (formData: FormData) => void;
  hideFeedback?: boolean;
};

/** Parte visual pura da confirmacao, sem hooks, para testes de markup. */
export function MakeupBookingActionView({
  classSlotId,
  date,
  creditId,
  state = INITIAL_STATE,
  pending = false,
  formAction,
  hideFeedback = false,
}: MakeupBookingActionViewProps) {
  const action = formAction ?? (() => undefined);
  const formId = `makeup-${classSlotId}-${date}-${creditId}`;

  return (
    <div>
      <form id={formId} action={action}>
        <input type="hidden" name="classSlotId" value={classSlotId} />
        <input type="hidden" name="date" value={date} />
        <input type="hidden" name="creditId" value={creditId} />
      </form>

      <ConfirmDialog
        formId={formId}
        trigger="Agendar"
        title="Agendar aula"
        consequence={CONSEQUENCE}
        confirmLabel="Confirmar agendamento"
        cancelLabel="Voltar"
        confirmDisabled={pending}
      />

      {hideFeedback ? null : <ActionFeedback state={state} />}
    </div>
  );
}

/** Botao cliente do agendamento: chama a action e atualiza a tela atual. */
export function MakeupBookingAction({
  classSlotId,
  date,
  creditId,
}: {
  classSlotId: string;
  date: string;
  creditId: string;
}) {
  const router = useRouter();
  const report = useStudentActionFeedback();
  const [state, formAction, pending] = useActionState<
    ActionFeedbackState,
    FormData
  >(async (_previous, formData) => {
    const result = await bookMakeupAction({
      classSlotId: String(formData.get("classSlotId") ?? classSlotId),
      date: String(formData.get("date") ?? date),
      creditId: String(formData.get("creditId") ?? creditId),
    });
    const next: ActionFeedbackState = !result.ok
      ? { ok: false, message: result.error, field: result.field }
      : {
          ok: true,
          message: result.value.message || makeupBookedMessage(result.value),
        };
    report?.(next);
    return next;
  }, INITIAL_STATE);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  return (
    <MakeupBookingActionView
      classSlotId={classSlotId}
      date={date}
      creditId={creditId}
      state={state}
      pending={pending}
      formAction={formAction}
      hideFeedback={report !== null}
    />
  );
}
