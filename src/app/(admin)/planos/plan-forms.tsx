"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import {
  createPlanAction,
  deactivatePlanAction,
  updatePlanAction,
} from "../../../modules/plans/actions";
import {
  formatPlanPrice,
  PLAN_PRICE_HELP,
} from "../../../modules/plans/domain/presentation";
import { ActionFeedback } from "../../../modules/ui/components/action-feedback";
import { Button, Field } from "../../../modules/ui/components/kit";

type ActionState = { ok: boolean; message: string; field?: string };
const INITIAL_STATE: ActionState = { ok: false, message: "" };
const NUMBER_CLASS =
  "w-full min-h-[50px] rounded-[var(--r-md)] border-2 border-[var(--preto)] bg-[var(--pena)] px-4";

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

function focusFirstError(state: ActionState, ids: Record<string, string>) {
  const first = Object.keys(ids).find((field) => fieldError(state, field));
  if (first) document.getElementById(ids[first])?.focus();
}

export function CreatePlanForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const fieldIds = {
    name: "plano-nome",
    price: "plano-valor",
    weeklyFrequency: "plano-aulas",
  };
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const result = await createPlanAction({
        name: String(formData.get("name") ?? ""),
        price: String(formData.get("price") ?? ""),
        weeklyFrequency: Number(formData.get("weeklyFrequency") ?? 0),
        description: String(formData.get("description") ?? "") || null,
      });
      return result.ok
        ? { ok: true, message: `Plano "${result.value.name}" criado.` }
        : { ok: false, message: result.error, field: result.field };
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
    // Os ids pertencem a este formulario durante toda a vida do painel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, router]);

  const hasFieldError = Object.keys(fieldIds).some((field) => fieldError(state, field));
  return (
    <form ref={formRef} action={formAction} aria-label="Criar plano" className="space-y-4">
      <Field label="Nome" id="plano-nome" error={fieldError(state, "name")}>
        <input id="plano-nome" name="name" type="text" required />
      </Field>
      <Field
        label="Valor mensal (R$)"
        id="plano-valor"
        error={fieldError(state, "price")}
        help={PLAN_PRICE_HELP}
      >
        <input
          id="plano-valor"
          name="price"
          type="text"
          inputMode="decimal"
          required
          placeholder="Ex.: 180.00"
        />
      </Field>
      <Field
        label="Aulas por semana"
        id="plano-aulas"
        error={fieldError(state, "weeklyFrequency")}
      >
        <input
          id="plano-aulas"
          name="weeklyFrequency"
          type="number"
          min={1}
          required
          className={NUMBER_CLASS}
        />
      </Field>
      <Field label="Descrição (opcional)" id="plano-descricao">
        <input id="plano-descricao" name="description" type="text" />
      </Field>
      <Button type="submit" variant="prim" disabled={pending} aria-disabled={pending}>
        {pending ? "Criando…" : "Criar plano"}
      </Button>
      <ActionFeedback state={hasFieldError ? { ...state, message: "" } : state} />
    </form>
  );
}

export function PlanCardForms({
  planId,
  name,
  price,
  weeklyFrequency,
  description,
  status,
}: {
  planId: string;
  name: string;
  price: string;
  weeklyFrequency: number;
  description: string | null;
  status: "ATIVO" | "INATIVO";
}) {
  const router = useRouter();
  const fieldIds = {
    name: `plano-nome-${planId}`,
    price: `plano-valor-${planId}`,
    weeklyFrequency: `plano-aulas-${planId}`,
  };
  const [edited, editAction, editPending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const result = await updatePlanAction({
        planId,
        name: String(formData.get("name") ?? ""),
        price: String(formData.get("price") ?? ""),
        weeklyFrequency: Number(formData.get("weeklyFrequency") ?? 0),
        description: String(formData.get("description") ?? ""),
      });
      return result.ok
        ? { ok: true, message: "Plano atualizado." }
        : { ok: false, message: result.error, field: result.field };
    },
    INITIAL_STATE,
  );
  const [deactivated, deactivateAction, deactivatePending] = useActionState<
    ActionState,
    FormData
  >(async () => {
    const result = await deactivatePlanAction(planId);
    return result.ok
      ? { ok: true, message: "Plano inativado." }
      : { ok: false, message: result.error, field: result.field };
  }, INITIAL_STATE);

  useEffect(() => {
    if (edited.ok || deactivated.ok) router.refresh();
  }, [edited, deactivated, router]);
  useEffect(() => {
    if (!edited.ok) focusFirstError(edited, fieldIds);
    // Os ids pertencem a este plano durante toda a vida do painel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edited]);

  const hasFieldError = Object.keys(fieldIds).some((field) => fieldError(edited, field));
  return (
    <div className="mt-3 space-y-4">
      <form action={editAction} aria-label="Editar plano" className="space-y-4">
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Field label="Nome" id={fieldIds.name} error={fieldError(edited, "name")}>
            <input id={fieldIds.name} name="name" type="text" defaultValue={name} required />
          </Field>
          <Field
            label="Valor mensal (R$)"
            id={fieldIds.price}
            error={fieldError(edited, "price")}
            help={`${PLAN_PRICE_HELP} Valor atual: ${formatPlanPrice(price)}.`}
          >
            <input
              id={fieldIds.price}
              name="price"
              type="text"
              inputMode="decimal"
              defaultValue={price}
              required
            />
          </Field>
          <Field
            label="Aulas por semana"
            id={fieldIds.weeklyFrequency}
            error={fieldError(edited, "weeklyFrequency")}
          >
            <input
              id={fieldIds.weeklyFrequency}
              name="weeklyFrequency"
              type="number"
              min={1}
              defaultValue={weeklyFrequency}
              required
              className={NUMBER_CLASS}
            />
          </Field>
          <Field label="Descrição" id={`plano-descricao-${planId}`}>
            <input
              id={`plano-descricao-${planId}`}
              name="description"
              type="text"
              defaultValue={description ?? ""}
            />
          </Field>
        </div>
        <Button type="submit" variant="sec" small disabled={editPending} aria-disabled={editPending}>
          {editPending ? "Salvando…" : "Salvar alterações"}
        </Button>
        <ActionFeedback state={hasFieldError ? { ...edited, message: "" } : edited} />
      </form>

      {status === "ATIVO" ? (
        <form action={deactivateAction} aria-label="Inativar plano">
          <Button
            type="submit"
            variant="sec"
            small
            disabled={deactivatePending}
            aria-disabled={deactivatePending}
          >
            {deactivatePending ? "Inativando…" : "Inativar plano"}
          </Button>
          <ActionFeedback state={deactivated} />
        </form>
      ) : null}
    </div>
  );
}
