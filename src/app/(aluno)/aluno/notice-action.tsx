"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { notifyFixedAbsenceAction } from "../../../modules/student-area/actions";
import {
  ActionFeedback,
  type ActionFeedbackState,
} from "../../../modules/ui/components/action-feedback";
import { ConfirmDialog } from "../../../modules/ui/components/confirm-dialog";
import { useStudentActionFeedback } from "./student-action-feedback";

// Aviso de nao comparecimento do aluno (ALU-42, ALU-45, ALU-48, ALU-50,
// ALU-53, ALU-55): o botao "Avisar que nao vou" abre a confirmacao exata
// antes de qualquer mutation; cancelar fecha sem submeter; confirmar chama a
// action com a aula e a data e atualiza a Home. A area do aluno nunca oferece
// retirada de aviso - isso continua exclusivo do admin.

const INITIAL_STATE: ActionFeedbackState = { ok: false };
const CONFIRMATION =
  "Você deseja avisar que não poderá comparecer a esta aula?";

export type NoticeActionViewProps = {
  classSlotId: string;
  date: string;
  state?: ActionFeedbackState;
  pending?: boolean;
  formAction?: (formData: FormData) => void;
  showFeedback?: boolean;
};

/** Parte visual pura do aviso, sem hooks, para testes de markup. */
export function NoticeActionView({
  classSlotId,
  date,
  state = INITIAL_STATE,
  pending = false,
  formAction,
  showFeedback = true,
}: NoticeActionViewProps) {
  const action = formAction ?? (() => undefined);
  const formId = `notice-${classSlotId}-${date}`;

  return (
    <div>
      <form id={formId} action={action}>
        <input type="hidden" name="classSlotId" value={classSlotId} />
        <input type="hidden" name="date" value={date} />
      </form>

      <ConfirmDialog
        formId={formId}
        trigger="Avisar que não vou"
        title="Avisar que não vou"
        consequence={CONFIRMATION}
        confirmLabel="Confirmar aviso"
        cancelLabel="Manter aula"
        confirmDisabled={pending}
      />

      {showFeedback ? <ActionFeedback state={state} /> : null}
    </div>
  );
}

/** Botao cliente do aviso: chama a action da sessao e atualiza a Home. */
export function NoticeAction({
  classSlotId,
  date,
}: {
  classSlotId: string;
  date: string;
}) {
  const router = useRouter();
  const report = useStudentActionFeedback();
  const [state, formAction, pending] = useActionState<
    ActionFeedbackState,
    FormData
  >(async (_previous, formData) => {
    const result = await notifyFixedAbsenceAction({
      classSlotId: String(formData.get("classSlotId") ?? classSlotId),
      date: String(formData.get("date") ?? date),
    });
    const next: ActionFeedbackState = !result.ok
      ? { ok: false, message: result.error, field: result.field }
      : {
          ok: true,
          message:
            result.value.status === "CANCELADA"
              ? "Aviso registrado. Você ganhou 1 crédito de reposição."
              : "Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.",
        };
    report?.(next);
    return next;
  }, INITIAL_STATE);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  return (
    <NoticeActionView
      classSlotId={classSlotId}
      date={date}
      state={state}
      pending={pending}
      formAction={formAction}
      showFeedback={report === null}
    />
  );
}
