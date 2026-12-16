"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  registerBookingNonAttendanceAction,
  registerNonAttendanceAction,
  withdrawBookingNonAttendanceAction,
  withdrawNonAttendanceAction,
} from "../../../modules/credits/actions";
import { ACCESS_CHANNEL_LABELS } from "../../../modules/bookings/domain/access-channel";
import { formatGradeDate } from "../../../modules/bookings/domain/presentation";
import type { AttendanceOption } from "../../../modules/credits/domain/attendance-options";
import { ActionFeedback } from "../../../modules/ui/components/action-feedback";
import { Button, Field } from "../../../modules/ui/components/kit";
import type { GradeNotice } from "./agenda-overview";

type ActionState = { ok: boolean; message: string; field?: string };
const INITIAL_STATE: ActionState = { ok: false, message: "" };

const KIND_LABELS = {
  FIXED: "Fixa",
  MAKEUP: "Reposição",
  EXPERIMENTAL: "Experimental",
  SINGLE: "Avulsa",
} as const;

function WithdrawNoticeForm({
  bookingId,
  bookingType,
  onResult,
}: {
  bookingId: string;
  bookingType: GradeNotice["bookingType"];
  onResult: (state: ActionState) => void;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async () => {
      const result = bookingType === "FIXED"
        ? await withdrawNonAttendanceAction({ bookingId })
        : await withdrawBookingNonAttendanceAction({ bookingId });
      if (!result.ok) return { ok: false, message: result.error };
      return {
        ok: true,
        message: bookingType === "SINGLE"
          ? "Aviso retirado: a aluna volta para a turma (sem crédito). Tipo: Avulsa."
          : "Aviso retirado: a aluna volta para a turma.",
      };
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

function noticeConsequence(notice: GradeNotice): string {
  if (notice.bookingType === "SINGLE") return "sem crédito";
  if (notice.bookingType === "MAKEUP") {
    if (notice.status === "FALTA") return "crédito cancelado, sem novo crédito";
    return notice.creditExpiresAt
      ? `crédito devolvido, vence em ${notice.creditExpiresAt}`
      : "crédito devolvido";
  }
  if (notice.creditExpiresAt) {
    return `crédito gerado, vence em ${notice.creditExpiresAt}`;
  }
  return "sem crédito";
}

function noticeChannel(notice: GradeNotice): string {
  if (notice.bookingType !== "SINGLE" || !notice.accessChannel) return "";
  return ` (${ACCESS_CHANNEL_LABELS[notice.accessChannel]})`;
}

function optionHelp(option: AttendanceOption | undefined): string {
  if (option?.kind === "reposição") {
    return "Na reposição, com 24 horas ou mais, o crédito usado volta com a mesma validade; abaixo disso, é cancelado.";
  }
  if (option?.kind === "experimental") {
    return "Na experimental, o aviso sempre gera um crédito de reposição que vence 30 dias após a aula.";
  }
  if (option?.kind === "avulsa") {
    return "Na avulsa, o aviso nunca gera, devolve nem cancela crédito, independentemente da antecedência.";
  }
  return "Com 24 horas ou mais de antecedência, o aviso gera crédito; abaixo disso, registra falta sem crédito.";
}

export function AttendanceActions({
  options,
  classSessionId,
  notices,
  started,
  sessionStatus,
  studioCancelled,
  studioCredits,
}: {
  options: AttendanceOption[];
  classSessionId: string;
  notices: GradeNotice[];
  started: boolean;
  sessionStatus: "AGENDADA" | "BLOQUEADA" | "CANCELADA";
  studioCancelled: number;
  studioCredits: number;
}) {
  const router = useRouter();
  const [selection, setSelection] = useState(options[0]?.value ?? "");
  const [withdrawFeedback, setWithdrawFeedback] = useState<ActionState>(INITIAL_STATE);
  const selectedOption = options.find((option) => option.value === selection);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const selected = String(formData.get("participant") ?? "");
      if (!selected) {
        return { ok: false, message: "Selecione uma participante.", field: "participant" };
      }
      const separator = selected.indexOf(":");
      const referenceType = selected.slice(0, separator);
      const referenceId = selected.slice(separator + 1);
      const result = referenceType === "FIXED"
        ? await registerNonAttendanceAction({
            studentId: referenceId,
            classSessionId,
          })
        : await registerBookingNonAttendanceAction({ bookingId: referenceId });

      if (!result.ok) return { ok: false, message: result.error, field: result.field };
      const { booking, status, credit, noticeHours } = result.value;
      const outcome = status === "CANCELADA" ? "Cancelamento" : "Falta";
      const effect = "creditEffect" in result.value ? result.value.creditEffect : null;
      let consequence = "sem crédito";
      if (effect === "RETURNED") {
        consequence = credit
          ? `crédito devolvido, vence em ${formatGradeDate(credit.expiresAt)}`
          : "crédito devolvido";
      } else if (effect === "CANCELLED") {
        consequence = "crédito cancelado, sem novo crédito";
      } else if (credit) {
        consequence = `crédito gerado, vence em ${formatGradeDate(credit.expiresAt)}`;
      }
      const channel = booking.accessChannel
        ? ` · ${ACCESS_CHANNEL_LABELS[booking.accessChannel]}`
        : "";
      return {
        ok: true,
        message: `${outcome} registrado (${Math.floor(noticeHours)}h de antecedência): ${consequence}. Tipo: ${KIND_LABELS[booking.bookingType]}${channel}.`,
      };
    },
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  const participantError = state.field === "participant" || state.field === "studentId" || state.field === "bookingId"
    ? state.message
    : undefined;

  return (
    <section aria-label="Presença e avisos" className="space-y-5">
      {notices.length > 0 || studioCancelled > 0 || studioCredits > 0 ? (
        <div>
          <h3 className="text-[20px] font-extrabold">Avisos desta aula</h3>
          <ul className="m-0 mt-2 list-none divide-y divide-[var(--linha)] p-0">
            {notices.map((notice) => (
              <li key={notice.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-[14px]">
                <p>
                  {notice.name} — {KIND_LABELS[notice.bookingType]}{noticeChannel(notice)}: {notice.status === "FALTA" ? "falta" : "cancelamento"},{" "}
                  {noticeConsequence(notice)}.
                </p>
                {!started && sessionStatus !== "CANCELADA" ? (
                  <WithdrawNoticeForm
                    bookingId={notice.id}
                    bookingType={notice.bookingType}
                    onResult={setWithdrawFeedback}
                  />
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
          label="Participante"
          id="grade-aviso"
          error={participantError}
          help={optionHelp(selectedOption)}
        >
          <select
            id="grade-aviso"
            name="participant"
            required
            value={selection}
            disabled={options.length === 0}
            onChange={(event) => setSelection(event.target.value)}
          >
            <option value="">
              {options.length === 0 ? "Nenhuma participante elegível" : "Selecione a participante"}
            </option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </Field>
        <Button
          type="submit"
          variant="sec"
          small
          disabled={pending || options.length === 0}
          aria-disabled={pending || options.length === 0}
        >
          {pending ? "Registrando…" : "Registrar aviso"}
        </Button>
        <ActionFeedback state={participantError ? { ...state, message: "" } : state} />
      </form>
    </section>
  );
}
