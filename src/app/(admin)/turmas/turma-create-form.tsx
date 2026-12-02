"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import { createSlotAction } from "../../../modules/classes/actions";
import { ActionFeedback } from "../../../modules/ui/components/action-feedback";
import { Button, Field } from "../../../modules/ui/components/kit";

type ActionState = {
  ok: boolean;
  message: string;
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

const FIELD_IDS: Record<string, string> = {
  classTypeId: "turma-modalidade",
  weekday: "turma-dia",
  startTime: "turma-inicio",
  endTime: "turma-fim",
  capacity: "turma-capacidade",
};

const NUMBER_CLASS =
  "w-full min-h-[50px] rounded-[var(--r-md)] border-2 border-[var(--preto)] bg-[var(--pena)] px-4";

function fieldError(message: string, field: string): string {
  const part = message
    .split("; ")
    .find((piece) => piece.startsWith(`${field}:`));
  return part ? part.slice(field.length + 1).trim() : "";
}

/** Criação sob demanda, com oito vagas explícitas e refresh por resposta inteira. */
export function CreateClassForm({
  classTypes,
}: {
  classTypes: { id: string; name: string }[];
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const result = await createSlotAction({
        classTypeId: String(formData.get("classTypeId") ?? ""),
        weekday: Number(formData.get("weekday") ?? 0),
        startTime: String(formData.get("startTime") ?? ""),
        endTime: String(formData.get("endTime") ?? ""),
        capacity: Number(formData.get("capacity") ?? 8),
      });
      return result.ok
        ? { ok: true, message: "Turma criada." }
        : { ok: false, message: result.error };
    },
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      router.refresh();
      return;
    }
    const firstInvalid = Object.keys(FIELD_IDS).find((field) =>
      fieldError(state.message, field),
    );
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
    }
  }, [state, router]);

  const error = state.ok ? "" : state.message;
  const hasFieldError = Object.keys(FIELD_IDS).some((field) =>
    fieldError(error, field),
  );

  return (
    <form ref={formRef} action={formAction} aria-label="Criar nova turma">
      <div className="mt-4 grid gap-x-4 sm:grid-cols-2">
        <Field
          label="Modalidade"
          id="turma-modalidade"
          error={fieldError(error, "classTypeId")}
        >
          <select
            id="turma-modalidade"
            name="classTypeId"
            required
            disabled={classTypes.length === 0}
          >
            {classTypes.length === 0 ? (
              <option value="">Nenhuma modalidade ativa</option>
            ) : (
              classTypes.map((classType) => (
                <option key={classType.id} value={classType.id}>
                  {classType.name}
                </option>
              ))
            )}
          </select>
        </Field>

        <Field
          label="Dia da semana"
          id="turma-dia"
          error={fieldError(error, "weekday")}
        >
          <select id="turma-dia" name="weekday" required>
            {WEEKDAYS.map((weekday) => (
              <option key={weekday.value} value={weekday.value}>
                {weekday.label}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Horário de início"
          id="turma-inicio"
          error={fieldError(error, "startTime")}
        >
          <input id="turma-inicio" name="startTime" type="time" required />
        </Field>

        <Field
          label="Horário de término"
          id="turma-fim"
          error={fieldError(error, "endTime")}
        >
          <input id="turma-fim" name="endTime" type="time" required />
        </Field>

        <Field
          label="Capacidade"
          id="turma-capacidade"
          error={fieldError(error, "capacity")}
          help="O padrão é 8 vagas por horário."
        >
          <input
            id="turma-capacidade"
            name="capacity"
            type="number"
            min={1}
            defaultValue={8}
            required
            className={NUMBER_CLASS}
          />
        </Field>
      </div>

      <Button
        type="submit"
        variant="prim"
        disabled={pending || classTypes.length === 0}
        aria-disabled={pending || classTypes.length === 0}
      >
        {pending ? "Criando…" : "Criar turma"}
      </Button>
      <ActionFeedback
        state={hasFieldError && !state.ok ? { ...state, message: "" } : state}
      />
    </form>
  );
}
