"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import {
  createHolidayAction,
  createStudioClosureAction,
  deleteHolidayAction,
  deleteStudioClosureAction,
  updateHolidayAction,
  updateStudioClosureAction,
} from "../../../modules/classes/actions";
import { formatGradeDate } from "../../../modules/bookings/domain/presentation";
import { ActionFeedback } from "../../../modules/ui/components/action-feedback";
import { ConfirmDialog } from "../../../modules/ui/components/confirm-dialog";
import { Button, Field } from "../../../modules/ui/components/kit";

type ActionState = { ok: boolean; message: string; field?: string };
const INITIAL_STATE: ActionState = { ok: false, message: "" };
const FEEDBACK_EVENT = "feriados:feedback";

type Holiday = { id: string; date: string; name: string };
type Closure = { id: string; startDate: string; endDate: string; reason: string };

function fieldError(state: ActionState, field: string): string {
  if (state.ok) return "";
  const part = state.message
    .split("; ")
    .find((piece) => piece.startsWith(`${field}:`));
  if (part) return part.slice(field.length + 1).trim();
  return state.field === field && !state.message.includes(": ") ? state.message : "";
}

function focusFirstError(state: ActionState, ids: Record<string, string>) {
  const first = Object.keys(ids).find((field) => fieldError(state, field));
  if (first) document.getElementById(ids[first])?.focus();
}

/** Remocao faz a linha sair da lista; o host preserva o sucesso apos o refresh. */
export function FeedbackHost() {
  const [state, setState] = useState<ActionState>(INITIAL_STATE);
  useEffect(() => {
    function onFeedback(event: Event) {
      setState((event as CustomEvent<ActionState>).detail);
    }
    window.addEventListener(FEEDBACK_EVENT, onFeedback);
    return () => window.removeEventListener(FEEDBACK_EVENT, onFeedback);
  }, []);
  return <ActionFeedback state={state} />;
}

function showRemovalFeedback(message: string) {
  window.dispatchEvent(
    new CustomEvent<ActionState>(FEEDBACK_EVENT, {
      detail: { ok: true, message },
    }),
  );
}

export function CreateHolidayForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const fieldIds = { date: "feriado-data", name: "feriado-nome" };
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const result = await createHolidayAction({
        date: String(formData.get("date") ?? ""),
        name: String(formData.get("name") ?? ""),
      });
      if (!result.ok) return { ok: false, message: result.error, field: result.field };
      return {
        ok: true,
        message: `Feriado cadastrado para ${formatGradeDate(result.value.date)}. As ocorrências da data ficam bloqueadas e as reservas ativas foram canceladas.`,
      };
    },
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      router.refresh();
      return;
    }
    focusFirstError(state, fieldIds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, router]);

  const hasFieldError = Object.keys(fieldIds).some((field) => fieldError(state, field));
  return (
    <form ref={formRef} action={formAction} aria-label="Criar feriado" className="space-y-4">
      <Field label="Data" id={fieldIds.date} error={fieldError(state, "date")}>
        <input id={fieldIds.date} type="date" name="date" required />
      </Field>
      <Field label="Nome" id={fieldIds.name} error={fieldError(state, "name")}>
        <input id={fieldIds.name} name="name" type="text" required placeholder="Ex.: Natal" />
      </Field>
      <Button type="submit" variant="prim" small disabled={pending} aria-disabled={pending}>
        {pending ? "Cadastrando…" : "Cadastrar feriado"}
      </Button>
      <ActionFeedback state={hasFieldError ? { ...state, message: "" } : state} />
    </form>
  );
}

export function HolidayRowForms({ holiday }: { holiday: Holiday }) {
  const router = useRouter();
  const fieldIds = {
    date: `feriado-data-${holiday.id}`,
    name: `feriado-nome-${holiday.id}`,
  };
  const removeFormId = `remove-holiday-${holiday.id}`;
  const [updated, updateAction, updatePending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const result = await updateHolidayAction({
        id: holiday.id,
        date: String(formData.get("date") ?? ""),
        name: String(formData.get("name") ?? ""),
      });
      return result.ok
        ? { ok: true, message: "Feriado atualizado e bloqueios reprocessados." }
        : { ok: false, message: result.error, field: result.field };
    },
    INITIAL_STATE,
  );
  const [removed, removeAction, removePending] = useActionState<ActionState, FormData>(
    async () => {
      const result = await deleteHolidayAction(holiday.id);
      if (!result.ok) return { ok: false, message: result.error, field: result.field };
      const message = "Feriado removido e ocorrências desbloqueadas.";
      showRemovalFeedback(message);
      return { ok: true, message };
    },
    INITIAL_STATE,
  );

  useEffect(() => {
    if (updated.ok || removed.ok) router.refresh();
  }, [updated, removed, router]);
  useEffect(() => {
    if (!updated.ok) focusFirstError(updated, fieldIds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [updated]);

  const hasFieldError = Object.keys(fieldIds).some((field) => fieldError(updated, field));
  return (
    <div className="mt-3 space-y-4">
      <form action={updateAction} aria-label="Editar feriado" className="space-y-4">
        <Field label="Data" id={fieldIds.date} error={fieldError(updated, "date")}>
          <input id={fieldIds.date} type="date" name="date" defaultValue={holiday.date} required />
        </Field>
        <Field label="Nome" id={fieldIds.name} error={fieldError(updated, "name")}>
          <input id={fieldIds.name} name="name" type="text" defaultValue={holiday.name} required />
        </Field>
        <Button type="submit" variant="sec" small disabled={updatePending} aria-disabled={updatePending}>
          {updatePending ? "Salvando…" : "Salvar alterações"}
        </Button>
        <ActionFeedback state={hasFieldError ? { ...updated, message: "" } : updated} />
      </form>
      <form id={removeFormId} action={removeAction} aria-label="Remover feriado" />
      <ConfirmDialog
        formId={removeFormId}
        trigger="Remover feriado"
        title="Remover este feriado?"
        consequence={`O feriado de ${formatGradeDate(holiday.date)} será removido e as ocorrências futuras dessa data poderão ser desbloqueadas.`}
        confirmLabel="Remover feriado"
        cancelLabel="Manter feriado"
        confirmDisabled={removePending}
      />
      <ActionFeedback state={removed} />
    </div>
  );
}

export function CreateClosureForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const fieldIds = { startDate: "recesso-inicio", endDate: "recesso-fim", reason: "recesso-motivo" };
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const result = await createStudioClosureAction({
        startDate: String(formData.get("startDate") ?? ""),
        endDate: String(formData.get("endDate") ?? ""),
        reason: String(formData.get("reason") ?? ""),
      });
      if (!result.ok) return { ok: false, message: result.error, field: result.field };
      return {
        ok: true,
        message: `Recesso cadastrado de ${formatGradeDate(result.value.startDate)} a ${formatGradeDate(result.value.endDate)}. As ocorrências do período ficam bloqueadas e as reservas ativas foram canceladas.`,
      };
    },
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      router.refresh();
      return;
    }
    focusFirstError(state, fieldIds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, router]);

  const hasFieldError = Object.keys(fieldIds).some((field) => fieldError(state, field));
  return (
    <form ref={formRef} action={formAction} aria-label="Criar recesso" className="space-y-4">
      <Field label="Início" id={fieldIds.startDate} error={fieldError(state, "startDate")}>
        <input id={fieldIds.startDate} type="date" name="startDate" required />
      </Field>
      <Field label="Fim" id={fieldIds.endDate} error={fieldError(state, "endDate")}>
        <input id={fieldIds.endDate} type="date" name="endDate" required />
      </Field>
      <Field label="Motivo" id={fieldIds.reason} error={fieldError(state, "reason")}>
        <input id={fieldIds.reason} name="reason" type="text" required placeholder="Ex.: recesso de fim de ano" />
      </Field>
      <Button type="submit" variant="prim" small disabled={pending} aria-disabled={pending}>
        {pending ? "Cadastrando…" : "Cadastrar recesso"}
      </Button>
      <ActionFeedback state={hasFieldError ? { ...state, message: "" } : state} />
    </form>
  );
}

export function ClosureRowForms({ closure }: { closure: Closure }) {
  const router = useRouter();
  const fieldIds = {
    startDate: `recesso-inicio-${closure.id}`,
    endDate: `recesso-fim-${closure.id}`,
    reason: `recesso-motivo-${closure.id}`,
  };
  const removeFormId = `remove-closure-${closure.id}`;
  const [updated, updateAction, updatePending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const result = await updateStudioClosureAction({
        id: closure.id,
        startDate: String(formData.get("startDate") ?? ""),
        endDate: String(formData.get("endDate") ?? ""),
        reason: String(formData.get("reason") ?? ""),
      });
      return result.ok
        ? { ok: true, message: "Recesso atualizado e bloqueios reprocessados." }
        : { ok: false, message: result.error, field: result.field };
    },
    INITIAL_STATE,
  );
  const [removed, removeAction, removePending] = useActionState<ActionState, FormData>(
    async () => {
      const result = await deleteStudioClosureAction(closure.id);
      if (!result.ok) return { ok: false, message: result.error, field: result.field };
      const message = "Recesso removido e ocorrências desbloqueadas.";
      showRemovalFeedback(message);
      return { ok: true, message };
    },
    INITIAL_STATE,
  );

  useEffect(() => {
    if (updated.ok || removed.ok) router.refresh();
  }, [updated, removed, router]);
  useEffect(() => {
    if (!updated.ok) focusFirstError(updated, fieldIds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [updated]);

  const hasFieldError = Object.keys(fieldIds).some((field) => fieldError(updated, field));
  return (
    <div className="mt-3 space-y-4">
      <form action={updateAction} aria-label="Editar recesso" className="space-y-4">
        <Field label="Início" id={fieldIds.startDate} error={fieldError(updated, "startDate")}>
          <input id={fieldIds.startDate} type="date" name="startDate" defaultValue={closure.startDate} required />
        </Field>
        <Field label="Fim" id={fieldIds.endDate} error={fieldError(updated, "endDate")}>
          <input id={fieldIds.endDate} type="date" name="endDate" defaultValue={closure.endDate} required />
        </Field>
        <Field label="Motivo" id={fieldIds.reason} error={fieldError(updated, "reason")}>
          <input id={fieldIds.reason} name="reason" type="text" defaultValue={closure.reason} required />
        </Field>
        <Button type="submit" variant="sec" small disabled={updatePending} aria-disabled={updatePending}>
          {updatePending ? "Salvando…" : "Salvar alterações"}
        </Button>
        <ActionFeedback state={hasFieldError ? { ...updated, message: "" } : updated} />
      </form>
      <form id={removeFormId} action={removeAction} aria-label="Remover recesso" />
      <ConfirmDialog
        formId={removeFormId}
        trigger="Remover recesso"
        title="Remover este recesso?"
        consequence={`O recesso de ${formatGradeDate(closure.startDate)} a ${formatGradeDate(closure.endDate)} será removido e as ocorrências futuras do período poderão ser desbloqueadas.`}
        confirmLabel="Remover recesso"
        cancelLabel="Manter recesso"
        confirmDisabled={removePending}
      />
      <ActionFeedback state={removed} />
    </div>
  );
}
