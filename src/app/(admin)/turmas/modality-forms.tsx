"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import {
  createClassTypeAction,
  updateClassTypeAction,
} from "../../../modules/classes/actions";
import { ActionFeedback } from "../../../modules/ui/components/action-feedback";
import { Button, Field } from "../../../modules/ui/components/kit";

type ActionState = {
  ok: boolean;
  message: string;
  field?: string;
};

const INITIAL_STATE: ActionState = { ok: false, message: "" };

/** Cadastro sob demanda (TURM-03): o servidor mantem a validacao do nome. */
export function CreateModalityForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const result = await createClassTypeAction({
        name: String(formData.get("name") ?? ""),
      });
      return result.ok
        ? { ok: true, message: `Modalidade "${result.value.name}" criada.` }
        : { ok: false, message: result.error, field: result.field };
    },
    INITIAL_STATE,
  );

  // A resposta inteira dispara o refresh: duas criacoes seguidas atualizam a
  // lista duas vezes, sem trocar `recurso=modalidades` nem fechar o painel.
  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      router.refresh();
    }
  }, [state, router]);

  const fieldError = !state.ok && state.field === "name" ? state.message : "";

  return (
    <form ref={formRef} action={formAction} aria-label="Criar modalidade" className="mt-4 space-y-4">
      <Field label="Nome da modalidade" id="modalidade-nome" error={fieldError}>
        <input
          id="modalidade-nome"
          name="name"
          type="text"
          required
          placeholder="Ex.: Superioga Clássico"
        />
      </Field>
      <Button type="submit" variant="prim" disabled={pending} aria-disabled={pending}>
        {pending ? "Criando…" : "Criar modalidade"}
      </Button>
      <ActionFeedback state={fieldError ? { ...state, message: "" } : state} />
    </form>
  );
}

/** Edicao e transicoes ATIVA/INATIVA aceitas pelo servidor (TURM-05/06). */
export function ModalityCardForms({
  classTypeId,
  name,
  status,
}: {
  classTypeId: string;
  name: string;
  status: "ATIVA" | "INATIVA";
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const result = await updateClassTypeAction(classTypeId, {
        name: String(formData.get("name") ?? ""),
        status: formData.get("status") === "INATIVA" ? "INATIVA" : "ATIVA",
      });
      return result.ok
        ? { ok: true, message: "Modalidade atualizada." }
        : { ok: false, message: result.error, field: result.field };
    },
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  const fieldError = !state.ok && state.field === "name" ? state.message : "";

  return (
    <form action={formAction} aria-label="Editar modalidade" className="mt-3 space-y-4">
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Field label="Nome" id={`modalidade-nome-${classTypeId}`} error={fieldError}>
          <input
            id={`modalidade-nome-${classTypeId}`}
            name="name"
            type="text"
            defaultValue={name}
            required
          />
        </Field>
        <Field label="Status" id={`modalidade-status-${classTypeId}`}>
          <select
            id={`modalidade-status-${classTypeId}`}
            name="status"
            defaultValue={status}
          >
            <option value="ATIVA">Ativa</option>
            <option value="INATIVA">Inativa</option>
          </select>
        </Field>
      </div>
      <Button type="submit" variant="sec" small disabled={pending} aria-disabled={pending}>
        {pending ? "Salvando…" : "Salvar alterações"}
      </Button>
      <ActionFeedback state={fieldError ? { ...state, message: "" } : state} />
    </form>
  );
}
