"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  registerNonAttendanceAction,
  withdrawNonAttendanceAction,
} from "../../../modules/credits/actions";
import { formatGradeDate } from "../../../modules/bookings/domain/presentation";
import { ActionFeedback } from "../../../modules/ui/components/action-feedback";
import { Button, Field } from "../../../modules/ui/components/kit";
import type { GradeNotice, StudentOption } from "./agenda-overview";

type ActionState = { ok: boolean; message: string; field?: string };
const INITIAL_STATE: ActionState = { ok: false, message: "" };

function WithdrawNoticeForm({
  bookingId,
  onResult,
}: {
  bookingId: string;
  onResult: (state: ActionState) => void;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async () => {
      const result = await withdrawNonAttendanceAction({ bookingId });
      return result.ok
        ? { ok: true, message: "Aviso retirado: a aluna volta para a turma." }
        : { ok: false, message: result.error };
    },
    INITIAL_STATE,
  );

  useEffect(() => {
    if (!state.message) return;
    onResult(state);
    if (state.ok) router.refresh();
  }, [state, onResult, router]);

  return (
    <form action={formAction}>
      <Button type="submit" variant="sec" small disabled={pending} aria-disabled={pending}>
        {pending ? "Retirando…" : "Retirar aviso"}
      </Button>
    </form>
  );
}

export function AttendanceActions({
  fixedStudents,
  classSessionId,
  notices,
  started,
  sessionStatus,
  studioCancelled,
  studioCredits,
}: {
  fixedStudents: StudentOption[];
  classSessionId: string;
  notices: GradeNotice[];
  started: boolean;
  sessionStatus: "AGENDADA" | "BLOQUEADA" | "CANCELADA";
  studioCancelled: number;
  studioCredits: number;
}) {
  const router = useRouter();
  const [studentId, setStudentId] = useState(fixedStudents[0]?.id ?? "");
  const [withdrawFeedback, setWithdrawFeedback] = useState<ActionState>(INITIAL_STATE);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const result = await registerNonAttendanceAction({
        studentId: String(formData.get("studentId")),
        classSessionId,
      });
      if (!result.ok) return { ok: false, message: result.error, field: result.field };
      const { status, credit, noticeHours } = result.value;
      const hours = Math.floor(noticeHours);
      const outcome = status === "CANCELADA" ? "Cancelamento" : "Falta";
      return credit
        ? {
            ok: true,
            message: `${outcome} registrado (${hours}h de antecedência): crédito gerado, vence em ${formatGradeDate(credit.expiresAt)}.`,
          }
        : { ok: true, message: `${outcome} registrado (${hours}h de antecedência): sem crédito.` };
    },
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  const studentError = state.field === "studentId" ? state.message : undefined;

  return (
    <section aria-label="Presença e avisos" className="space-y-5">
      {notices.length > 0 || studioCancelled > 0 || studioCredits > 0 ? (
        <div>
          <h3 className="text-[20px] font-extrabold">Avisos desta aula</h3>
          <ul className="m-0 mt-2 list-none divide-y divide-[var(--linha)] p-0">
            {notices.map((notice) => (
              <li key={notice.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-[14px]">
                <p>
                  {notice.name}: {notice.status === "FALTA" ? "falta" : "cancelamento"},{" "}
                  {notice.creditExpiresAt
                    ? `crédito gerado, vence em ${notice.creditExpiresAt}`
                    : "sem crédito"}.
                </p>
                {!started && sessionStatus !== "CANCELADA" ? (
                  <WithdrawNoticeForm bookingId={notice.id} onResult={setWithdrawFeedback} />
                ) : null}
              </li>
            ))}
          </ul>
          {studioCancelled > 0 ? <p className="text-[14px]">{studioCancelled} reservas canceladas pelo estúdio.</p> : null}
          {studioCredits > 0 ? <p className="text-[14px]">{studioCredits} créditos do estúdio gerados.</p> : null}
          <ActionFeedback state={withdrawFeedback} />
        </div>
      ) : null}

      <form action={formAction} aria-label="Avisar que não vou" className="space-y-4">
        <h3 className="text-[20px] font-extrabold">Avisar que não vou</h3>
        <Field
          label="Aluna fixa"
          id="grade-aviso"
          error={studentError}
          help="Com 24 horas ou mais de antecedência, o aviso gera crédito; abaixo disso, registra falta sem crédito."
        >
          <select
            id="grade-aviso"
            name="studentId"
            required
            value={studentId}
            onChange={(event) => setStudentId(event.target.value)}
          >
            <option value="">Selecione a aluna fixa</option>
            {fixedStudents.map((student) => (
              <option key={student.id} value={student.id}>{student.name}</option>
            ))}
          </select>
        </Field>
        <Button type="submit" variant="sec" small disabled={pending} aria-disabled={pending}>
          {pending ? "Registrando…" : "Registrar aviso"}
        </Button>
        <ActionFeedback state={studentError ? { ...state, message: "" } : state} />
      </form>
    </section>
  );
}
