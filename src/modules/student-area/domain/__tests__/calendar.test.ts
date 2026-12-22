import { describe, expect, it } from "vitest";
import {
  buildCalendarLists,
  calendarStatusLabel,
  calendarTypeLabel,
  resolveCalendarStatus,
  type CalendarSourceEntry,
} from "../calendar";

// Regras puras do calendario do aluno (ALU-81 a ALU-86).

function entry(
  overrides: Partial<CalendarSourceEntry> & Pick<CalendarSourceEntry, "key" | "date">,
): CalendarSourceEntry {
  return {
    bookingId: `booking-${overrides.key}`,
    startTime: "19:00:00",
    endTime: "20:00:00",
    classTypeName: "Superioga clássico",
    bookingType: "FIXED",
    bookingStatus: "ATIVA",
    sessionStatus: "AGENDADA",
    ...overrides,
  };
}

describe("student calendar domain", () => {
  it("orders upcoming ascending and history descending with labels", () => {
    const now = new Date("2026-12-15T12:00:00Z");

    const calendar = buildCalendarLists(
      [
        entry({
          key: "future-late",
          bookingId: "b-late",
          date: "2026-12-22",
          startTime: "19:00:00",
          bookingType: "MAKEUP",
          classTypeName: "Yoga intenso",
        }),
        entry({
          key: "future-tie-b",
          date: "2026-12-18",
          startTime: "18:00:00",
          bookingType: "EXPERIMENTAL",
        }),
        entry({
          key: "future-tie-a",
          date: "2026-12-18",
          startTime: "18:00:00",
          bookingType: "SINGLE",
        }),
        entry({
          key: "future-early",
          date: "2026-12-16",
          startTime: "08:00:00",
          bookingType: "FIXED",
        }),
        entry({
          key: "past-older",
          date: "2026-12-10",
          startTime: "19:00:00",
          bookingStatus: "CANCELADA",
          sessionStatus: "AGENDADA",
          bookingType: "FIXED",
        }),
        entry({
          key: "past-newer",
          date: "2026-12-14",
          startTime: "19:00:00",
          bookingStatus: "ATIVA",
          sessionStatus: "AGENDADA",
          bookingType: "MAKEUP",
        }),
      ],
      now,
    );

    expect(calendar.upcoming.map((item) => item.key)).toEqual([
      "future-early",
      "future-tie-a",
      "future-tie-b",
      "future-late",
    ]);
    expect(calendar.upcoming.map((item) => item.typeLabel)).toEqual([
      "Fixa",
      "Avulsa",
      "Experimental",
      "Reposição",
    ]);
    expect(calendar.upcoming[0]).toMatchObject({
      bookingId: "booking-future-early",
      date: "2026-12-16",
      startTime: "08:00:00",
      endTime: "20:00:00",
      classTypeName: "Superioga clássico",
      bookingType: "FIXED",
      status: "AGENDADA",
      statusLabel: "Agendada",
    });
    expect(calendar.upcoming[3].statusLabel).toBe("Agendada");

    expect(calendar.history.map((item) => item.key)).toEqual([
      "past-newer",
      "past-older",
    ]);
    expect(calendar.history[0]).toMatchObject({
      status: "PRESENCA",
      statusLabel: "Presença",
      typeLabel: "Reposição",
    });
    expect(calendar.history[1]).toMatchObject({
      status: "CANCELADA",
      statusLabel: "Cancelada",
    });

    // Sem aulas: listas vazias
    expect(buildCalendarLists([], now)).toEqual({ upcoming: [], history: [] });
  });

  it("resolves cancelled, absent, presence and scheduled statuses", () => {
    const now = new Date("2026-12-15T12:00:00Z");
    const pastBase = { date: "2026-12-14", endTime: "20:00:00", now };
    const futureBase = { date: "2026-12-16", endTime: "20:00:00", now };

    expect(
      resolveCalendarStatus({ ...futureBase, bookingStatus: "ATIVA" }),
    ).toBe("AGENDADA");
    // Ocorrencia virtual de vinculo fixo sem reserva tambem agenda/presenca
    expect(resolveCalendarStatus({ ...futureBase })).toBe("AGENDADA");
    expect(
      resolveCalendarStatus({
        ...futureBase,
        sessionStatus: "AGENDADA",
        bookingStatus: "ATIVA",
      }),
    ).toBe("AGENDADA");

    // Aula ainda em andamento (fim depois de agora) segue AGENDADA
    expect(
      resolveCalendarStatus({
        date: "2026-12-15",
        endTime: "20:00:00",
        now: new Date("2026-12-15T22:00:00Z"), // 19h no estudio
        bookingStatus: "ATIVA",
      }),
    ).toBe("AGENDADA");
    // Exatamente no fim da aula ja conta como presenca
    expect(
      resolveCalendarStatus({
        date: "2026-12-15",
        endTime: "20:00:00",
        now: new Date("2026-12-15T23:00:00Z"), // 20h no estudio
        bookingStatus: "ATIVA",
      }),
    ).toBe("PRESENCA");

    expect(
      resolveCalendarStatus({ ...pastBase, bookingStatus: "ATIVA" }),
    ).toBe("PRESENCA");
    expect(resolveCalendarStatus({ ...pastBase })).toBe("PRESENCA");

    // Aviso/cancelamento gravado na reserva
    expect(
      resolveCalendarStatus({ ...futureBase, bookingStatus: "CANCELADA" }),
    ).toBe("CANCELADA");
    expect(
      resolveCalendarStatus({ ...futureBase, bookingStatus: "FALTA" }),
    ).toBe("FALTA");

    // Ocorrencia cancelada ou bloqueada pelo estudio vence a reserva ativa
    expect(
      resolveCalendarStatus({
        ...futureBase,
        bookingStatus: "ATIVA",
        sessionStatus: "CANCELADA",
      }),
    ).toBe("CANCELADA");
    expect(
      resolveCalendarStatus({
        ...pastBase,
        bookingStatus: "ATIVA",
        sessionStatus: "CANCELADA",
      }),
    ).toBe("CANCELADA");
    expect(
      resolveCalendarStatus({
        ...futureBase,
        bookingStatus: "ATIVA",
        sessionStatus: "BLOQUEADA",
      }),
    ).toBe("CANCELADA");

    // Os quatro rotulos de status e de tipo
    expect(calendarStatusLabel("AGENDADA")).toBe("Agendada");
    expect(calendarStatusLabel("PRESENCA")).toBe("Presença");
    expect(calendarStatusLabel("CANCELADA")).toBe("Cancelada");
    expect(calendarStatusLabel("FALTA")).toBe("Falta");
    expect(calendarTypeLabel("FIXED")).toBe("Fixa");
    expect(calendarTypeLabel("MAKEUP")).toBe("Reposição");
    expect(calendarTypeLabel("EXPERIMENTAL")).toBe("Experimental");
    expect(calendarTypeLabel("SINGLE")).toBe("Avulsa");
  });

  it("caps history at the 20 most recent past classes", () => {
    const now = new Date("2026-12-31T12:00:00Z");
    const entries: CalendarSourceEntry[] = [];
    // 25 aulas passadas, de 1 a 25 de dezembro (a mais recente e 25/12)
    for (let day = 1; day <= 25; day++) {
      const date = `2026-12-${String(day).padStart(2, "0")}`;
      entries.push(
        entry({
          key: `past-${day}`,
          date,
          bookingStatus: "ATIVA",
        }),
      );
    }
    // Uma aula futura nao entra no corte do historico
    entries.push(entry({ key: "future", date: "2027-01-05" }));

    const calendar = buildCalendarLists(entries, now);

    expect(calendar.upcoming.map((item) => item.key)).toEqual(["future"]);
    expect(calendar.history).toHaveLength(20);
    expect(calendar.history[0].key).toBe("past-25");
    expect(calendar.history[19].key).toBe("past-6");
    expect(calendar.history.map((item) => item.key)).toEqual(
      Array.from({ length: 20 }, (_, index) => `past-${25 - index}`),
    );
  });
});
