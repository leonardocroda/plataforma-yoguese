"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { createEnrollmentAction } from "../../../modules/classes/actions";
import { ActionFeedback } from "../../../modules/ui/components/action-feedback";
import { Button, Field } from "../../../modules/ui/components/kit";
import type { StudentOption } from "./agenda-overview";

type ActionState = { ok: boolean; message: string; field?: string };
const INITIAL_STATE: ActionState = { ok: false, message: "" };

export function FixedEnrollmentForm({
  students,
  classSlotId,
  date,
  quando,
}: {
  students: StudentOption[];
  classSlotId: string;
  date: string;
  quando: string;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const result = await createEnrollmentAction({
        studentId: String(formData.get("studentId")),
        classSlotId,
        startDate: String(formData.get("startDate")),
      });
      if (!result.ok) return { ok: false, message: result.error, field: result.field };
      return { ok: true, message: `Horário fixo vinculado para ${quando.toLowerCase()}.` };
    },
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  const studentError = state.field === "studentId" ? state.message : undefined;
  const dateError = state.field === "startDate" || state.field === "date" ? state.message : undefined;

  return (
    <form action={formAction} aria-label="Vincular horário fixo" className="space-y-4">
      <h3 className="text-[20px] font-extrabold">Vincular horário fixo</h3>
      <p className="text-[14px] text-[color:var(--cinza)]">Turma escolhida: {quando}.</p>
      <Field label="Aluna" id="fixed-student" error={studentError}>
        <select id="fixed-student" name="studentId" required defaultValue="">
          <option value="">Selecione a aluna</option>
          {students.map((student) => (
            <option key={student.id} value={student.id}>{student.name}</option>
          ))}
        </select>
      </Field>
      <Field label="Início do vínculo" id="fixed-start" error={dateError}>
        <input id="fixed-start" name="startDate" type="date" required defaultValue={date} />
      </Field>
      <Button type="submit" variant="prim" small disabled={pending} aria-disabled={pending}>
        {pending ? "Vinculando…" : "Vincular horário fixo"}
      </Button>
      <ActionFeedback
        state={studentError || dateError ? { ...state, message: "" } : state}
      />
    </form>
  );
}
