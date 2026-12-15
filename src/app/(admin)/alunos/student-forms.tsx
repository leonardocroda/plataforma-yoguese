"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createStudentAction,
  setStudentStatusAction,
  updateStudentAction,
} from "../../../modules/students/actions";
import { ActionFeedback } from "../../../modules/ui/components/action-feedback";
import { Button, Field } from "../../../modules/ui/components/kit";

type ActionState = {
  ok: boolean;
  message: string;
  field?: string;
};

const INITIAL_STATE: ActionState = { ok: false, message: "" };

export type PlanOption = {
  id: string;
  name: string;
};

// Os 5 status do PRD 4.4 e AD-052 (STUD-03)
const STATUS_OPTIONS = [
  { value: "EXPERIMENTAL", label: "Experimental" },
  { value: "AGUARDANDO_MATRICULA", label: "Aguardando matrícula" },
  { value: "ATIVO", label: "Ativo" },
  { value: "AVULSO", label: "Avulsa" },
  { value: "INATIVO", label: "Inativo" },
];

const FIELD_IDS: Record<string, string> = {
  name: "aluno-nome",
  phone: "aluno-telefone",
  email: "aluno-email",
  birthDate: "aluno-nascimento",
  enrollmentDate: "aluno-matricula",
  status: "aluno-status",
  planId: "aluno-plano",
  notes: "aluno-observacoes",
};

export type StudentFormData = {
  id: string;
  name: string;
  phone: string;
  email: string;
  birthDate: string;
  enrollmentDate: string;
  planId: string | null;
  status: "EXPERIMENTAL" | "AGUARDANDO_MATRICULA" | "ATIVO" | "AVULSO" | "INATIVO";
  notes: string | null;
};

function planIdOrNull(formData: FormData): string | null {
  const value = String(formData.get("planId") ?? "");
  return value === "" ? null : value;
}

function formDataOf(
  formData: FormData,
): Omit<Parameters<typeof createStudentAction>[0], never> {
  return {
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    birthDate: String(formData.get("birthDate") ?? ""),
    enrollmentDate: String(formData.get("enrollmentDate") ?? "") || undefined,
    planId: planIdOrNull(formData),
    status: String(formData.get("status") ?? "") as StudentFormData["status"],
    notes: String(formData.get("notes") ?? "") || null,
  };
}

function fieldError(state: ActionState, field: string): string | undefined {
  return state.field === field ? state.message : undefined;
}

function useStudentActionEffects(
  state: ActionState,
  router: ReturnType<typeof useRouter>,
) {
  // O objeto inteiro dispara o refresh: dois sucessos com ok=true atualizam
  // a lista duas vezes. Erros de campo mantêm os valores e focam o primeiro.
  useEffect(() => {
    if (state.ok) {
      router.refresh();
      return;
    }
    if (!state.field) return;
    const id = FIELD_IDS[state.field];
    if (id) document.getElementById(id)?.focus();
  }, [state, router]);
}

function feedbackWithoutFieldDuplication(state: ActionState): ActionState {
  return state.field ? { ...state, message: "" } : state;
}

function StudentFields({
  plans,
  student,
  state,
}: {
  plans: PlanOption[];
  student?: StudentFormData;
  state: ActionState;
}) {
  const [status, setStatus] = useState<StudentFormData["status"]>(
    student?.status ?? "EXPERIMENTAL",
  );
  const isAvulso = status === "AVULSO";

  return (
    <>
      <div className="mt-4 grid gap-x-4 sm:grid-cols-2">
        <Field label="Nome" id="aluno-nome" error={fieldError(state, "name")}>
          <input
            id="aluno-nome"
            name="name"
            type="text"
            required
            defaultValue={student?.name}
          />
        </Field>
        <Field label="Telefone" id="aluno-telefone" error={fieldError(state, "phone")}>
          <input
            id="aluno-telefone"
            name="phone"
            type="tel"
            required
            defaultValue={student?.phone}
            placeholder="Ex.: 11999990000"
          />
        </Field>
        <Field label="E-mail" id="aluno-email" error={fieldError(state, "email")}>
          <input
            id="aluno-email"
            name="email"
            type="email"
            required
            defaultValue={student?.email}
          />
        </Field>
        {!isAvulso ? (
          <>
            <Field
              label="Data de nascimento"
              id="aluno-nascimento"
              error={fieldError(state, "birthDate")}
            >
              <input
                id="aluno-nascimento"
                name="birthDate"
                type="date"
                required
                defaultValue={student?.birthDate}
              />
            </Field>
            <Field
              label="Data de matrícula"
              id="aluno-matricula"
              error={fieldError(state, "enrollmentDate")}
            >
              <input
                id="aluno-matricula"
                name="enrollmentDate"
                type="date"
                defaultValue={student?.enrollmentDate}
              />
            </Field>
          </>
        ) : null}
        <Field label="Status" id="aluno-status" error={fieldError(state, "status")}>
          <select
            id="aluno-status"
            name="status"
            required
            defaultValue={student?.status ?? "EXPERIMENTAL"}
            onChange={(event) =>
              setStatus(event.target.value as StudentFormData["status"])
            }
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {!isAvulso ? (
        <Field
          label="Plano (obrigatório quando o status é Ativo)"
          id="aluno-plano"
          error={fieldError(state, "planId")}
        >
          <select
            id="aluno-plano"
            name="planId"
            defaultValue={student?.planId ?? ""}
          >
            <option value="">Sem plano</option>
            {plans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name}
              </option>
            ))}
          </select>
        </Field>
      ) : null}
      <Field
        label="Observações"
        id="aluno-observacoes"
        error={fieldError(state, "notes")}
      >
        <input
          id="aluno-observacoes"
          name="notes"
          type="text"
          defaultValue={student?.notes ?? ""}
        />
      </Field>
    </>
  );
}

/** Cadastro sob demanda; a rota decide quando este componente entra na árvore. */
export function CreateStudentForm({ plans }: { plans: PlanOption[] }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const result = await createStudentAction(formDataOf(formData));
      return result.ok
        ? { ok: true, message: `Aluna "${result.value.name}" cadastrada.` }
        : { ok: false, message: result.error, field: result.field };
    },
    INITIAL_STATE,
  );

  useStudentActionEffects(state, router);

  return (
    <form action={formAction} aria-label="Cadastrar nova aluna">
      <StudentFields plans={plans} state={state} />
      <Button
        type="submit"
        variant="prim"
        disabled={pending}
        aria-disabled={pending}
      >
        {pending ? "Cadastrando…" : "Cadastrar aluna"}
      </Button>
      <ActionFeedback state={feedbackWithoutFieldDuplication(state)} />
    </form>
  );
}

/** Edição sob demanda da aluna escolhida por ?editar=<id>. */
export function EditStudentForm({
  student,
  plans,
}: {
  student: StudentFormData;
  plans: PlanOption[];
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const result = await updateStudentAction({
        studentId: student.id,
        ...formDataOf(formData),
      });
      return result.ok
        ? { ok: true, message: "Cadastro atualizado." }
        : { ok: false, message: result.error, field: result.field };
    },
    INITIAL_STATE,
  );

  useStudentActionEffects(state, router);

  return (
    <form action={formAction} aria-label="Editar cadastro da aluna">
      <StudentFields plans={plans} student={student} state={state} />
      <Button
        type="submit"
        variant="prim"
        disabled={pending}
        aria-disabled={pending}
      >
        {pending ? "Salvando…" : "Salvar alterações"}
      </Button>
      <ActionFeedback state={feedbackWithoutFieldDuplication(state)} />
    </form>
  );
}

/** Apenas inativação ou ativação com plano, regra aceita pelo servidor. */
export function StudentStatusButton({
  studentId,
  status,
  hasPlan,
}: {
  studentId: string;
  status: StudentFormData["status"];
  /** Ausente preserva o contrato antigo; as rotas novas sempre o informam. */
  hasPlan?: boolean;
}) {
  const router = useRouter();
  const nextStatus = status === "ATIVO" ? "INATIVO" : "ATIVO";
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async () => {
      const result = await setStudentStatusAction({
        studentId,
        status: nextStatus,
      });
      return result.ok
        ? { ok: true, message: "Status atualizado." }
        : { ok: false, message: result.error, field: result.field };
    },
    INITIAL_STATE,
  );

  useStudentActionEffects(state, router);

  if (status === "AVULSO") return null;
  if (nextStatus === "ATIVO" && hasPlan === false) return null;

  const label = status === "ATIVO"
    ? "Inativar"
    : status === "INATIVO"
      ? "Reativar"
      : "Ativar";

  return (
    <form action={formAction} aria-label="Alterar status da aluna">
      <Button
        type="submit"
        variant="sec"
        small
        className="min-h-11"
        disabled={pending}
        aria-disabled={pending}
      >
        {pending ? "Atualizando…" : label}
      </Button>
      <ActionFeedback state={state} />
    </form>
  );
}
