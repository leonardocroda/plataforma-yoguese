"use client";

import { useActionState, useEffect, type SelectHTMLAttributes } from "react";
import { useRouter } from "next/navigation";
import {
  cancelCreditAction,
  grantCreditAction,
  returnCreditAction,
} from "../../../modules/credits/actions";
import { getCreditActions } from "../../../modules/credits/domain/credit-actions";
import type { CreditStatus } from "../../../modules/credits/domain/credit-status";
import { creditStatusLabel } from "../../../modules/credits/domain/labels";
import { ActionFeedback } from "../../../modules/ui/components/action-feedback";
import { ConfirmDialog } from "../../../modules/ui/components/confirm-dialog";
import { Button, Field } from "../../../modules/ui/components/kit";

type ActionState = {
  ok: boolean;
  message: string;
  field?: string;
};

const INITIAL_STATE: ActionState = { ok: false, message: "" };

type CreditStudentSelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  students: Array<{ id: string; name: string }>;
};

/** Troca a aluna do contexto sem exigir um submit redundante. */
export function CreditStudentSelect({
  students,
  ...props
}: CreditStudentSelectProps) {
  return (
    <select
      {...props}
      name="aluna"
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
    >
      {students.map((student) => (
        <option key={student.id} value={student.id}>
          {student.name}
        </option>
      ))}
    </select>
  );
}

function useCreditActionEffects(
  state: ActionState,
  router: ReturnType<typeof useRouter>,
  reasonId: string,
) {
  useEffect(() => {
    if (state.ok) {
      router.refresh();
      return;
    }
    if (state.field === "reason") {
      document.getElementById(reasonId)?.focus();
    }
  }, [state, router, reasonId]);
}

function reasonError(state: ActionState): string | undefined {
  return state.field === "reason" ? state.message : undefined;
}

function feedbackWithoutFieldDuplication(state: ActionState): ActionState {
  return state.field === "reason" ? { ...state, message: "" } : state;
}

/** Concessao manual sob demanda; a rota decide quando o formulario entra. */
export function GrantCreditForm({ studentId }: { studentId: string }) {
  const router = useRouter();
  const reasonId = "credito-motivo";
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const result = await grantCreditAction({
        studentId,
        reason: String(formData.get("reason") ?? ""),
      });
      if (!result.ok) {
        return { ok: false, message: result.error, field: result.field };
      }
      return {
        ok: true,
        message: `Crédito concedido. Novo status: ${creditStatusLabel(result.value.credit.status)}.`,
      };
    },
    INITIAL_STATE,
  );

  useCreditActionEffects(state, router, reasonId);

  return (
    <form action={formAction} aria-label="Conceder crédito">
      <div className="mb-4">
        <Field
          label="Motivo da concessão"
          id={reasonId}
          error={reasonError(state)}
        >
          <input
            id={reasonId}
            name="reason"
            type="text"
            required
            disabled={pending}
            placeholder="Ex.: bonificação do estúdio"
          />
        </Field>
      </div>
      <Button
        type="submit"
        variant="prim"
        disabled={pending}
        aria-disabled={pending}
      >
        {pending ? "Concedendo…" : "Conceder crédito"}
      </Button>
      <ActionFeedback state={feedbackWithoutFieldDuplication(state)} />
    </form>
  );
}

/** Acoes derivadas do status efetivo; indisponiveis nem entram no DOM. */
export function CreditChangeForms({
  creditId,
  status,
}: {
  creditId: string;
  status: CreditStatus;
}) {
  const router = useRouter();
  const actions = getCreditActions(status);
  const returnView = actions.find((action) => action.action === "return");
  const cancelView = actions.find((action) => action.action === "cancel");
  const returnReasonId = `credito-devolucao-${creditId}`;
  const cancelReasonId = `credito-cancelamento-${creditId}`;
  const cancelFormId = `credito-cancelamento-form-${creditId}`;

  const [returned, returnAction, returnPending] = useActionState<
    ActionState,
    FormData
  >(async (_previous, formData) => {
    const result = await returnCreditAction({
      creditId,
      reason: String(formData.get("reason") ?? ""),
    });
    if (!result.ok) {
      return { ok: false, message: result.error, field: result.field };
    }
    return {
      ok: true,
      message: `Crédito devolvido. Novo status: ${creditStatusLabel(result.value.credit.status)}.`,
    };
  }, INITIAL_STATE);

  const [cancelled, cancelAction, cancelPending] = useActionState<
    ActionState,
    FormData
  >(async (_previous, formData) => {
    const result = await cancelCreditAction({
      creditId,
      reason: String(formData.get("reason") ?? ""),
    });
    if (!result.ok) {
      return { ok: false, message: result.error, field: result.field };
    }
    return {
      ok: true,
      message: `Crédito cancelado. Novo status: ${creditStatusLabel(result.value.credit.status)}.`,
    };
  }, INITIAL_STATE);

  useCreditActionEffects(returned, router, returnReasonId);
  useCreditActionEffects(cancelled, router, cancelReasonId);

  return (
    <div className="mt-3 flex flex-wrap items-start gap-x-5 gap-y-3">
      {returnView ? (
        <details data-credit-action="return" className="min-w-0">
          <summary className="btn btn-txt peq min-h-11 list-none">
            {returnPending ? "Devolvendo…" : returnView.label}
          </summary>
          <form action={returnAction} aria-label="Devolver crédito" className="mt-3">
            <Field
              label="Motivo da devolução"
              id={returnReasonId}
              error={reasonError(returned)}
            >
              <input
                id={returnReasonId}
                name="reason"
                type="text"
                required={returnView.reasonRequired}
                disabled={returnPending}
                placeholder="Ex.: ajuste do estúdio"
              />
            </Field>
            <Button
              type="submit"
              variant="txt"
              small
              disabled={returnPending}
              aria-disabled={returnPending}
            >
              {returnPending ? "Devolvendo…" : "Confirmar devolução"}
            </Button>
            <ActionFeedback state={feedbackWithoutFieldDuplication(returned)} />
          </form>
        </details>
      ) : null}

      {cancelView ? (
        <details data-credit-action="cancel" className="min-w-0">
          <summary className="btn btn-txt peq min-h-11 list-none">
            {cancelView.label}
          </summary>
          <form
            id={cancelFormId}
            action={cancelAction}
            aria-label="Cancelar crédito"
            className="mt-3"
          >
            <Field
              label="Motivo do cancelamento"
              id={cancelReasonId}
              error={reasonError(cancelled)}
            >
              <input
                id={cancelReasonId}
                name="reason"
                type="text"
                required={cancelView.reasonRequired}
                disabled={cancelPending}
                placeholder="Ex.: crédito indevido"
              />
            </Field>
            <ConfirmDialog
              formId={cancelFormId}
              trigger={cancelPending ? "Cancelando…" : "Revisar cancelamento"}
              title="Cancelar este crédito?"
              consequence="O crédito ficará cancelado e não poderá ser usado em novas reposições. O histórico será preservado."
              confirmLabel="Confirmar cancelamento"
              cancelLabel="Manter crédito"
              confirmDisabled={cancelPending}
            />
            <ActionFeedback state={feedbackWithoutFieldDuplication(cancelled)} />
          </form>
        </details>
      ) : null}
    </div>
  );
}
