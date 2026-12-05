import { describe, expect, it } from "vitest";
import type { OccurrenceParticipant } from "../../../bookings/services/participants";
import { buildAttendanceOptions } from "../attendance-options";

function participant(
  overrides: Partial<OccurrenceParticipant> = {},
): OccurrenceParticipant {
  return {
    id: "participant-1",
    name: "Ana",
    kind: "reposição",
    studentId: "student-1",
    bookingId: "booking-1",
    ...overrides,
  };
}

describe("attendance options", () => {
  it("lists fixed makeup and registered experimental participants with their kinds", () => {
    const options = buildAttendanceOptions(
      [{ id: "fixed-student", name: "Ana Fixa" }],
      [
        participant({ name: "Bia Reposição" }),
        participant({
          id: "experimental-booking",
          name: "Clara Experimental",
          kind: "experimental",
          studentId: "experimental-student",
          bookingId: "experimental-booking",
        }),
      ],
    );

    expect(options.map((option) => option.label)).toEqual([
      "Ana Fixa — Fixa",
      "Bia Reposição — Reposição",
      "Clara Experimental — Experimental",
    ]);
    expect(options.map((option) => option.value)).toEqual([
      "FIXED:fixed-student",
      "BOOKING_ID:booking-1",
      "BOOKING_ID:experimental-booking",
    ]);
    expect(options.map((option) => option.studentId)).toEqual([
      "fixed-student",
      "student-1",
      "experimental-student",
    ]);
  });

  it("excludes the public experimental without a student", () => {
    const options = buildAttendanceOptions([], [
      participant({
        id: "public-experimental",
        name: "Visitante Pública",
        kind: "experimental",
        studentId: null,
        bookingId: null,
      }),
      participant({
        id: "experimental-without-booking-reference",
        kind: "experimental",
        bookingId: null,
      }),
    ]);

    expect(options).toEqual([]);
  });
});
