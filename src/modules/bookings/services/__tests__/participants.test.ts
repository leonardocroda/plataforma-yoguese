import { describe, expect, it } from "vitest";

import { occurrenceParticipants } from "../participants";

const SLOT_ID = "slot-a";
const DATE = "2026-11-17";

function enrollment(
  studentId: string,
  overrides: Partial<{
    classSlotId: string;
    startDate: string;
    endDate: string | null;
  }> = {},
) {
  return {
    studentId,
    classSlotId: SLOT_ID,
    startDate: "2026-01-01",
    endDate: null,
    ...overrides,
  };
}

function booking(
  id: string,
  studentId: string,
  bookingType: "FIXED" | "MAKEUP" | "EXPERIMENTAL" | "SINGLE",
  status: "ATIVA" | "CANCELADA" | "FALTA" = "ATIVA",
  accessChannel: "STUDIO" | "WELLHUB" | "TOTALPASS" | null = null,
) {
  return {
    id,
    studentId,
    bookingType,
    status,
    cancelledBy: status === "ATIVA" ? null : "ALUNO",
    accessChannel,
  };
}

function names(entries: Array<[string, string]>) {
  return new Map(entries);
}

describe("participants", () => {
  it("lists a fixed student whose enrollment covers the occurrence date", () => {
    const result = occurrenceParticipants({
      slotId: SLOT_ID,
      date: DATE,
      enrollments: [
        enrollment("fixed-student", { startDate: "2026-11-01" }),
        enrollment("other-slot-student", { classSlotId: "slot-b" }),
        enrollment("not-started-student", { startDate: "2026-11-18" }),
        enrollment("ended-student", {
          startDate: "2026-01-01",
          endDate: "2026-11-17",
        }),
      ],
      bookings: [],
      nameById: names([
        ["fixed-student", "Ana Fixa"],
        ["other-slot-student", "Outra Turma"],
        ["not-started-student", "AindaNao"],
        ["ended-student", "JaEncerrou"],
      ]),
      approvedExperimentals: [],
    });

    expect(result.participants).toEqual([
      {
        id: "fixed-student",
        name: "Ana Fixa",
        kind: "fixo",
        accessChannel: null,
        studentId: "fixed-student",
        bookingId: null,
      },
    ]);
    expect(result.fixed).toEqual([{ id: "fixed-student", name: "Ana Fixa" }]);
  });

  it("keeps a notified fixed student out of the participant list and records the notice", () => {
    const result = occurrenceParticipants({
      slotId: SLOT_ID,
      date: DATE,
      enrollments: [enrollment("notified-student")],
      bookings: [booking("notice-1", "notified-student", "FIXED", "FALTA")],
      nameById: names([["notified-student", "Ana Avisou"]]),
      approvedExperimentals: [],
    });

    expect(result.participants).toEqual([]);
    expect(result.fixed).toEqual([]);
    expect(result.notices).toEqual([
      {
        id: "notice-1",
        studentId: "notified-student",
        name: "Ana Avisou",
        status: "FALTA",
        bookingType: "FIXED",
        accessChannel: null,
        creditId: null,
        creditStatus: null,
        creditExpiresAt: null,
      },
    ]);
  });

  it("classifies active bookings as makeup, experimental or fixed", () => {
    const result = occurrenceParticipants({
      slotId: SLOT_ID,
      date: DATE,
      enrollments: [],
      bookings: [
        booking("booking-makeup", "makeup-student", "MAKEUP"),
        booking("booking-experimental", "experimental-student", "EXPERIMENTAL"),
        booking("booking-fixed", "booking-fixed-student", "FIXED"),
        booking("booking-cancelled", "cancelled-student", "MAKEUP", "CANCELADA"),
      ],
      nameById: names([
        ["makeup-student", "Ana Reposicao"],
        ["experimental-student", "Ana Experimental"],
        ["booking-fixed-student", "Ana Reserva Fixa"],
        ["cancelled-student", "Ana Cancelada"],
      ]),
      approvedExperimentals: [],
    });

    expect(result.participants).toEqual([
      {
        id: "makeup-student",
        name: "Ana Reposicao",
        kind: "reposição",
        accessChannel: null,
        studentId: "makeup-student",
        bookingId: "booking-makeup",
      },
      {
        id: "experimental-student",
        name: "Ana Experimental",
        kind: "experimental",
        accessChannel: null,
        studentId: "experimental-student",
        bookingId: "booking-experimental",
      },
      {
        id: "booking-fixed-student",
        name: "Ana Reserva Fixa",
        kind: "fixo",
        accessChannel: null,
        studentId: "booking-fixed-student",
        bookingId: "booking-fixed",
      },
    ]);
  });

  it("lists an approved experimental as an experimental participant", () => {
    const result = occurrenceParticipants({
      slotId: SLOT_ID,
      date: DATE,
      enrollments: [],
      bookings: [],
      nameById: names([]),
      approvedExperimentals: [
        { id: "experimental-1", name: "Ana Convidada" },
      ],
    });

    expect(result.participants).toEqual([
      {
        id: "experimental-1",
        name: "Ana Convidada",
        kind: "experimental",
        accessChannel: null,
        studentId: null,
        bookingId: null,
      },
    ]);
  });

  it("lists every participant with its link type and keeps the notices apart", () => {
    const result = occurrenceParticipants({
      slotId: SLOT_ID,
      date: DATE,
      enrollments: [
        enrollment("fixed-student"),
        enrollment("notified-student"),
        enrollment("cancelled-student"),
      ],
      bookings: [
        booking("booking-makeup", "makeup-student", "MAKEUP"),
        booking("booking-experimental", "experimental-student", "EXPERIMENTAL"),
        booking("notice-1", "notified-student", "FIXED", "FALTA"),
        booking("notice-2", "cancelled-student", "FIXED", "CANCELADA"),
      ],
      nameById: names([
        ["fixed-student", "Ana Fixa"],
        ["notified-student", "Ana Avisou"],
        ["cancelled-student", "Ana Cancelou"],
        ["makeup-student", "Ana Reposicao"],
        ["experimental-student", "Ana Experimental"],
      ]),
      approvedExperimentals: [
        { id: "experimental-1", name: "Ana Convidada" },
      ],
    });

    expect(result.participants).toEqual([
      {
        id: "fixed-student",
        name: "Ana Fixa",
        kind: "fixo",
        accessChannel: null,
        studentId: "fixed-student",
        bookingId: null,
      },
      {
        id: "makeup-student",
        name: "Ana Reposicao",
        kind: "reposição",
        accessChannel: null,
        studentId: "makeup-student",
        bookingId: "booking-makeup",
      },
      {
        id: "experimental-student",
        name: "Ana Experimental",
        kind: "experimental",
        accessChannel: null,
        studentId: "experimental-student",
        bookingId: "booking-experimental",
      },
      {
        id: "experimental-1",
        name: "Ana Convidada",
        kind: "experimental",
        accessChannel: null,
        studentId: null,
        bookingId: null,
      },
    ]);
    expect(result.fixed).toEqual([{ id: "fixed-student", name: "Ana Fixa" }]);
    expect(
      result.participants.filter((participant) => participant.kind === "reposição"),
    ).toEqual([
      {
        id: "makeup-student",
        name: "Ana Reposicao",
        kind: "reposição",
        accessChannel: null,
        studentId: "makeup-student",
        bookingId: "booking-makeup",
      },
    ]);
    expect(
      result.participants.filter(
        (participant) => participant.kind === "experimental",
      ),
    ).toEqual([
      {
        id: "experimental-student",
        name: "Ana Experimental",
        kind: "experimental",
        accessChannel: null,
        studentId: "experimental-student",
        bookingId: "booking-experimental",
      },
      {
        id: "experimental-1",
        name: "Ana Convidada",
        kind: "experimental",
        accessChannel: null,
        studentId: null,
        bookingId: null,
      },
    ]);
    // O aluno que avisou falta ou cancelamento nao vira participante: o
    // registro dele fica no aviso, com o tipo exato do aviso (CRD-09).
    expect(
      result.participants.some(
        (participant) => participant.name === "Ana Avisou",
      ),
    ).toBe(false);
    expect(
      result.participants.some(
        (participant) => participant.name === "Ana Cancelou",
      ),
    ).toBe(false);
    expect(result.notices).toEqual([
      {
        id: "notice-1",
        studentId: "notified-student",
        name: "Ana Avisou",
        status: "FALTA",
        bookingType: "FIXED",
        accessChannel: null,
        creditId: null,
        creditStatus: null,
        creditExpiresAt: null,
      },
      {
        id: "notice-2",
        studentId: "cancelled-student",
        name: "Ana Cancelou",
        status: "CANCELADA",
        bookingType: "FIXED",
        accessChannel: null,
        creditId: null,
        creditStatus: null,
        creditExpiresAt: null,
      },
    ]);
  });

  it("exposes booking ids and typed student notices while excluding studio cancellations", () => {
    const result = occurrenceParticipants({
      slotId: SLOT_ID,
      date: DATE,
      enrollments: [],
      bookings: [
        booking("active-makeup", "makeup-student", "MAKEUP"),
        booking("experimental-notice", "experimental-student", "EXPERIMENTAL", "CANCELADA"),
        {
          ...booking("studio-cancelled", "studio-student", "EXPERIMENTAL", "CANCELADA"),
          cancelledBy: "ESTUDIO",
        },
      ],
      nameById: names([
        ["makeup-student", "Ana Reposição"],
        ["experimental-student", "Clara Experimental"],
        ["studio-student", "Estúdio Cancelou"],
      ]),
      approvedExperimentals: [],
    });

    expect(result.participants).toEqual([
      {
        id: "makeup-student",
        name: "Ana Reposição",
        kind: "reposição",
        accessChannel: null,
        studentId: "makeup-student",
        bookingId: "active-makeup",
      },
    ]);
    expect(result.notices).toEqual([
      {
        id: "experimental-notice",
        studentId: "experimental-student",
        name: "Clara Experimental",
        status: "CANCELADA",
        bookingType: "EXPERIMENTAL",
        accessChannel: null,
        creditId: null,
        creditStatus: null,
        creditExpiresAt: null,
      },
    ]);
  });

  it("lists an active SINGLE as avulsa with its channel", () => {
    const result = occurrenceParticipants({
      slotId: SLOT_ID,
      date: DATE,
      enrollments: [],
      bookings: [
        booking("booking-avulsa", "avulsa-student", "SINGLE", "ATIVA", "WELLHUB"),
      ],
      nameById: names([["avulsa-student", "Ana Avulsa"]]),
      approvedExperimentals: [],
    });

    expect(result.participants).toEqual([
      {
        id: "avulsa-student",
        name: "Ana Avulsa",
        kind: "avulsa",
        accessChannel: "WELLHUB",
        studentId: "avulsa-student",
        bookingId: "booking-avulsa",
      },
    ]);
    expect(result.notices).toEqual([]);
  });

  it("includes an avulsa notice with status and channel", () => {
    const result = occurrenceParticipants({
      slotId: SLOT_ID,
      date: DATE,
      enrollments: [],
      bookings: [
        booking("notice-avulsa", "notified-avulsa", "SINGLE", "FALTA", "TOTALPASS"),
        {
          ...booking("studio-avulsa", "studio-avulsa", "SINGLE", "CANCELADA", "STUDIO"),
          cancelledBy: "ESTUDIO",
        },
      ],
      nameById: names([
        ["notified-avulsa", "Bia Avisou"],
        ["studio-avulsa", "Carla Estudio"],
      ]),
      approvedExperimentals: [],
    });

    expect(result.participants).toEqual([]);
    expect(result.notices).toEqual([
      {
        id: "notice-avulsa",
        studentId: "notified-avulsa",
        name: "Bia Avisou",
        status: "FALTA",
        bookingType: "SINGLE",
        accessChannel: "TOTALPASS",
        creditId: null,
        creditStatus: null,
        creditExpiresAt: null,
      },
    ]);
  });
});
