"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  bookMakeupByAdminAction,
} from "../../../modules/credits/actions";
import { createBookingAction } from "../../../modules/classes/actions";
import type { AccessChannel } from "../../../modules/bookings/services/bookings";
import { ActionFeedback } from "../../../modules/ui/components/action-feedback";
import { Button, Field } from "../../../modules/ui/components/kit";
import type { CreditOption, StudentOption } from "./agenda-overview";

type BookingType = "FIXED" | "MAKEUP" | "EXPERIMENTAL" | "SINGLE";
type ActionState = { ok: boolean; message: string; field?: string };
const INITIAL_STATE: ActionState = { ok: false, message: "" };

export function BookingForm({
  students,
  classSlotId,
  date,
  creditsByStudent,
  quando,
  availableSpots,
  initialType = "MAKEUP",
}: {
  students: StudentOption[];
  classSlotId: string;
  date: string;
  creditsByStudent: Record<string, CreditOption[]>;
  quando: string;
  availableSpots?: number;
  initialType?: BookingType;
}) {
  const router = useRouter();
  const [studentId, setStudentId] = useState("");
  const [type, setType] = useState<BookingType>(initialType);
  const [creditId, setCreditId] = useState("");
  const [accessChannel, setAccessChannel] = useState<AccessChannel | "">("");
  const credits = studentId ? (creditsByStudent[studentId] ?? []) : [];
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      const selectedStudent = String(formData.get("studentId"));
      const selectedType = String(formData.get("type")) as BookingType;
      const selectedCredit = String(formData.get("creditId") ?? "");
      const selectedChannel = String(formData.get("accessChannel") ?? "");
      if (selectedType === "MAKEUP" && !selectedCredit) {
        return {
          ok: false,
          message: "Escolha o crédito da aluna para a reposição.",
          field: "creditId",
        };
      }
      if (
        selectedType === "SINGLE" &&
        !["STUDIO", "WELLHUB", "TOTALPASS"].includes(selectedChannel)
      ) {
        return {
          ok: false,
          message: "Escolha o canal da avulsa.",
          field: "accessChannel",
        };
      }

      const result = selectedType === "MAKEUP"
        ? await bookMakeupByAdminAction({
            studentId: selectedStudent,
            classSlotId,
            date,
            creditId: selectedCredit,
          })
        : await createBookingAction({
            studentId: selectedStudent,
            classSlotId,
            date,
            type: selectedType,
            accessChannel: selectedType === "SINGLE"
              ? (selectedChannel as AccessChannel)
              : null,
          });
      if (!result.ok) return { ok: false, message: result.error, field: result.field };
      return {
        ok: true,
        message: selectedType === "MAKEUP"
          ? "Reposição manual confirmada."
          : `Reserva confirmada para ${quando.toLowerCase()}.`,
      };
    },
    INITIAL_STATE,
  );

  // O objeto inteiro entra na dependencia: duas reservas seguidas atualizam a
  // lista duas vezes, mesmo quando `ok` continua true.
  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  const studentError = state.field === "studentId" ? state.message : undefined;
  const creditError = state.field === "creditId" ? state.message : undefined;
  const accessChannelError = state.field === "accessChannel" ? state.message : undefined;
  const feedbackState = studentError || creditError || accessChannelError
    ? { ...state, message: "" }
    : state;

  return (
    <form action={formAction} aria-label="Adicionar agendamento" className="space-y-4">
      <h3 className="text-[20px] font-extrabold">Adicionar agendamento</h3>
      {availableSpots !== undefined ? (
        <p className="text-[14px] text-[color:var(--cinza)]">
          {availableSpots} {availableSpots === 1 ? "vaga livre" : "vagas livres"} nesta aula.
        </p>
      ) : null}
      <Field label="Aluna" id="grade-aluno" error={studentError}>
        <select
          id="grade-aluno"
          name="studentId"
          required
          value={studentId}
          onChange={(event) => {
            setStudentId(event.target.value);
            setCreditId("");
          }}
        >
          <option value="">Selecione a aluna</option>
          {students.map((student) => (
            <option key={student.id} value={student.id}>{student.name}</option>
          ))}
        </select>
      </Field>
      <Field label="Tipo de agendamento" id="grade-tipo">
        <select
          id="grade-tipo"
          name="type"
          value={type}
          onChange={(event) => setType(event.target.value as BookingType)}
        >
          <option value="FIXED">Aula fixa</option>
          <option value="MAKEUP">Reposição</option>
          <option value="EXPERIMENTAL">Experimental</option>
          <option value="SINGLE">Avulsa</option>
        </select>
      </Field>
      {type === "SINGLE" ? (
        <Field
          label="Canal de acesso"
          id="grade-canal"
          error={accessChannelError}
        >
          <select
            id="grade-canal"
            name="accessChannel"
            required
            value={accessChannel}
            onChange={(event) =>
              setAccessChannel(event.target.value as AccessChannel)
            }
          >
            <option value="">Selecione o canal</option>
            <option value="STUDIO">Estúdio</option>
            <option value="WELLHUB">Wellhub</option>
            <option value="TOTALPASS">TotalPass</option>
          </select>
        </Field>
      ) : null}
      {type === "MAKEUP" ? (
        <Field
          label="Crédito da reposição"
          id="grade-credito"
          error={creditError}
          help="A reposição usa o crédito disponível que você escolher."
        >
          <select
            id="grade-credito"
            name="creditId"
            required
            value={creditId}
            onChange={(event) => setCreditId(event.target.value)}
          >
            <option value="">Selecione o crédito</option>
            {credits.map((credit) => (
              <option key={credit.id} value={credit.id}>{credit.label}</option>
            ))}
          </select>
        </Field>
      ) : null}
      <Button type="submit" variant="prim" small disabled={pending} aria-disabled={pending}>
        {pending ? "Reservando…" : "Confirmar agendamento"}
      </Button>
      <ActionFeedback state={feedbackState} />
    </form>
  );
}
