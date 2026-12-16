import {
  ACCESS_CHANNEL_LABELS,
} from "../../bookings/domain/access-channel";
import type {
  FixedParticipant,
  OccurrenceParticipant,
} from "../../bookings/services/participants";

export type AttendanceOption = {
  value: string;
  referenceType: "FIXED" | "BOOKING_ID";
  referenceId: string;
  studentId: string;
  bookingId: string | null;
  name: string;
  kind: OccurrenceParticipant["kind"];
  label: string;
};

const KIND_LABELS: Record<OccurrenceParticipant["kind"], string> = {
  fixo: "Fixa",
  "reposição": "Reposição",
  experimental: "Experimental",
  avulsa: "Avulsa",
};

function optionLabel(participant: OccurrenceParticipant): string {
  const base = `${participant.name} — ${KIND_LABELS[participant.kind]}`;
  if (participant.kind === "avulsa" && participant.accessChannel) {
    return `${base} · ${ACCESS_CHANNEL_LABELS[participant.accessChannel]}`;
  }
  return base;
}

/** Participantes que o aviso administrativo consegue identificar no servidor. */
export function buildAttendanceOptions(
  fixed: FixedParticipant[],
  participants: OccurrenceParticipant[],
): AttendanceOption[] {
  const fixedOptions: AttendanceOption[] = fixed.map((student) => ({
    value: `FIXED:${student.id}`,
    referenceType: "FIXED",
    referenceId: student.id,
    studentId: student.id,
    bookingId: null,
    name: student.name,
    kind: "fixo",
    label: `${student.name} — Fixa`,
  }));

  const bookingOptions = participants
    .filter(
      (participant) =>
        participant.studentId !== null &&
        participant.bookingId !== null &&
        (participant.kind === "reposição" ||
          participant.kind === "experimental" ||
          participant.kind === "avulsa"),
    )
    .map((participant): AttendanceOption => {
      const bookingId = participant.bookingId!;
      const studentId = participant.studentId!;
      return {
        value: `BOOKING_ID:${bookingId}`,
        referenceType: "BOOKING_ID",
        referenceId: bookingId,
        studentId,
        bookingId,
        name: participant.name,
        kind: participant.kind,
        label: optionLabel(participant),
      };
    });

  return [...fixedOptions, ...bookingOptions];
}
