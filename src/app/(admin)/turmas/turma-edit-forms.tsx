"use client";

import {
  useActionState,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";

import {
  deactivateSlotAction,
  updateSlotAction,
} from "../../../modules/classes/actions";
import { ActionFeedback } from "../../../modules/ui/components/action-feedback";
import { ConfirmDialog } from "../../../modules/ui/components/confirm-dialog";
import { Button, Field } from "../../../modules/ui/components/kit";

type ActionState = {
  ok: boolean;
  message: string;
  field?: string;
};

const INITIAL_STATE: ActionState = { ok: false, message: "" };

const WEEKDAYS = [
  { value: 1, label: "Domingo" },
  { value: 2, label: "Segunda" },
  { value: 3, label: "Terça" },
  { value: 4, label: "Quarta" },
  { value: 5, label: "Quinta" },
  { value: 6, label: "Sexta" },
  { value: 7, label: "Sábado" },
];

const NUMBER_CLASS =
  "w-full min-h-[50px] rounded-[var(--r-md)] border-2 border-[var(--preto)] bg-[var(--pena)] px-4";

function plural(count: number, singular: string, many: string): string {
  return `${count} ${count === 1 ? singular : many}`;
}

function fieldError(state: ActionState, field: string): string {
  if (state.ok) return "";
  const part = state.message
    .split("; ")
    .find((piece) => piece.startsWith(`${field}:`));
  if (part) return part.slice(field.length + 1).trim();
  return state.field === field && !state.message.includes(": ")
    ? state.message
    : "";
}

/** Edição e somente as transições de status aceitas pelo servidor. */
export function ClassCardForms({
  slotId,
  weekday,
  startTime,
  endTime,
  capacity,
  status,
}: {
  slotId: string;
  weekday: number;
  startTime: string;
  endTime: string;
  capacity: number;
  status: "ATIVA" | "INATIVA";
}) {
  const router = useRouter();
  const [scheduleChanged, setScheduleChanged] = useState(false);
  const editFormId = `turma-edit-form-${slotId}`;
  const fieldIds: Record<string, string> = {
    weekday: `turma-dia-${slotId}`,
    startTime: `turma-inicio-${slotId}`,
    endTime: `turma-fim-${slotId}`,
    capacity: `turma-capacidade-${slotId}`,
  };

  const [edited, editAction, editPending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const result = await updateSlotAction(slotId, {
        weekday: Number(formData.get("weekday") ?? 0),
        startTime: String(formData.get("startTime") ?? ""),
        endTime: String(formData.get("endTime") ?? ""),
        capacity: Number(formData.get("capacity") ?? 0),
      });
      if (!result.ok) {
        return { ok: false, message: result.error, field: result.field };
      }
      const summary = result.value.scheduleEdit;
      if (!summary) return { ok: true, message: "Turma atualizada." };
      return {
        ok: true,
        message: `Turma atualizada. ${plural(summary.cancelledOccurrences, "ocorrência cancelada", "ocorrências canceladas")} na grade antiga e ${plural(summary.grantedCredits, "crédito gerado", "créditos gerados")}.`,
      };
    },
    INITIAL_STATE,
  );

  const [deactivated, deactivateAction, deactivatePending] = useActionState<
    ActionState,
    FormData
  >(async () => {
    const result = await deactivateSlotAction(slotId);
    return result.ok
      ? { ok: true, message: "Turma desativada. O histórico foi preservado." }
      : { ok: false, message: result.error, field: result.field };
  }, INITIAL_STATE);

  const [reactivated, reactivateAction, reactivatePending] = useActionState<
    ActionState,
    FormData
  >(async () => {
    const result = await updateSlotAction(slotId, { status: "ATIVA" });
    return result.ok
      ? { ok: true, message: "Turma reativada." }
      : { ok: false, message: result.error, field: result.field };
  }, INITIAL_STATE);

  useEffect(() => {
    if (edited.ok || deactivated.ok || reactivated.ok) router.refresh();
  }, [edited, deactivated, reactivated, router]);

  useEffect(() => {
    if (edited.ok) {
      setScheduleChanged(false);
      return;
    }
    const firstInvalid = Object.keys(fieldIds).find((field) =>
      fieldError(edited, field),
    );
    if (firstInvalid) document.getElementById(fieldIds[firstInvalid])?.focus();
    // Os ids pertencem a esta turma durante toda a vida do painel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edited]);

  function handleEditChange(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    setScheduleChanged(
      Number(data.get("weekday")) !== weekday ||
        String(data.get("startTime")).slice(0, 5) !== startTime.slice(0, 5) ||
        String(data.get("endTime")).slice(0, 5) !== endTime.slice(0, 5),
    );
  }

  const editError = edited.ok ? "" : edited.message;
  const hasFieldError = Object.keys(fieldIds).some((field) =>
    fieldError(edited, field),
  );

  return (
    <div className="mt-3 space-y-4">
      <form
        id={editFormId}
        action={editAction}
        aria-label="Editar turma"
        onChange={handleEditChange}
      >
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Field
            label="Dia da semana"
            id={`turma-dia-${slotId}`}
            error={fieldError(edited, "weekday")}
          >
            <select
              id={`turma-dia-${slotId}`}
              name="weekday"
              defaultValue={weekday}
              required
            >
              {WEEKDAYS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Capacidade"
            id={`turma-capacidade-${slotId}`}
            error={fieldError(edited, "capacity")}
          >
            <input
              id={`turma-capacidade-${slotId}`}
              name="capacity"
              type="number"
              min={1}
              defaultValue={capacity}
              required
              className={NUMBER_CLASS}
            />
          </Field>

          <Field
            label="Horário de início"
            id={`turma-inicio-${slotId}`}
            error={fieldError(edited, "startTime")}
          >
            <input
              id={`turma-inicio-${slotId}`}
              name="startTime"
              type="time"
              defaultValue={startTime}
              required
            />
          </Field>

          <Field
            label="Horário de término"
            id={`turma-fim-${slotId}`}
            error={fieldError(edited, "endTime")}
          >
            <input
              id={`turma-fim-${slotId}`}
              name="endTime"
              type="time"
              defaultValue={endTime}
              required
            />
          </Field>
        </div>

        {scheduleChanged && !editPending ? (
          <ConfirmDialog
            formId={editFormId}
            trigger="Revisar alterações"
            title="Alterar dia ou horário da turma?"
            consequence="As próximas ocorrências da grade antiga poderão ser canceladas. As alunas fixas afetadas poderão receber créditos, conforme as regras do estúdio."
            confirmLabel="Sim, alterar horário"
            cancelLabel="Manter horário atual"
            confirmDisabled={editPending}
          />
        ) : (
          <Button
            type="submit"
            variant="sec"
            small
            disabled={editPending}
            aria-disabled={editPending}
          >
            {editPending ? "Salvando…" : "Salvar alterações"}
          </Button>
        )}
        <ActionFeedback
          state={hasFieldError && editError
            ? { ...edited, message: "" }
            : edited}
        />
      </form>

      {status === "ATIVA" ? (
        <form action={deactivateAction} aria-label="Desativar turma">
          <Button
            type="submit"
            variant="sec"
            small
            disabled={deactivatePending}
            aria-disabled={deactivatePending}
          >
            {deactivatePending ? "Desativando…" : "Desativar turma"}
          </Button>
          <ActionFeedback state={deactivated} />
        </form>
      ) : (
        <form action={reactivateAction} aria-label="Reativar turma">
          <Button
            type="submit"
            variant="sec"
            small
            disabled={reactivatePending}
            aria-disabled={reactivatePending}
          >
            {reactivatePending ? "Reativando…" : "Reativar turma"}
          </Button>
          <ActionFeedback state={reactivated} />
        </form>
      )}
    </div>
  );
}
