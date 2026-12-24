import { describe, expect, it } from "vitest";
import {
  buildCalendarLists,
  buildStudentCalendarHref,
  calendarStatusLabel,
  calendarTypeLabel,
  formatAvailabilityIndicator,
  formatOwnClassIndicator,
  formatStudentCalendarPeriod,
  formatStudioClassCount,
  noticeRegisteredMessage,
  occupancyDuckProps,
  resolveCalendarStatus,
  resolveStudentCalendarParams,
  shiftStudentCalendarDate,
  studentOwnTypeLabel,
  studentStatusLabel,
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

  it("resolves bare student calendar params to Semana of the studio week containing today", () => {
    const expected = resolveStudentCalendarParams({
      view: "semana",
      data: "2026-12-16",
      today: "2026-12-16",
    });

    expect(expected).toEqual({
      view: "semana",
      date: "2026-12-16",
      from: "2026-12-14",
      to: "2026-12-20",
    });
    expect(
      resolveStudentCalendarParams({ today: "2026-12-16" }),
    ).toEqual(expected);
    expect(
      resolveStudentCalendarParams({ view: "", data: "", today: "2026-12-16" }),
    ).toEqual(expected);

    expect(
      resolveStudentCalendarParams({
        view: "dia",
        data: "2026-12-18",
        today: "2026-12-16",
      }),
    ).toEqual({
      view: "dia",
      date: "2026-12-18",
      from: "2026-12-18",
      to: "2026-12-18",
    });
    expect(
      resolveStudentCalendarParams({
        view: "mes",
        data: "2026-02-10",
        today: "2026-12-16",
      }),
    ).toEqual({
      view: "mes",
      date: "2026-02-10",
      from: "2026-02-01",
      to: "2026-02-28",
    });
    expect(buildStudentCalendarHref({ view: "dia", date: "2026-12-16" })).toBe(
      "/aluno/calendario?view=dia&data=2026-12-16",
    );
  });

  it("falls back to Semana today for invalid view or malformed date without throwing", () => {
    const fallback = {
      view: "semana",
      date: "2026-12-16",
      from: "2026-12-14",
      to: "2026-12-20",
    };

    expect(
      resolveStudentCalendarParams({
        view: "ano",
        data: "2026-12-20",
        today: "2026-12-16",
      }),
    ).toEqual(fallback);
    expect(
      resolveStudentCalendarParams({
        view: "dia",
        data: "2026-02-30",
        today: "2026-12-16",
      }),
    ).toEqual(fallback);
    expect(
      resolveStudentCalendarParams({
        view: "mes",
        data: "16/12/2026",
        today: "2026-12-16",
      }),
    ).toEqual(fallback);
  });

  it("shifts day week and month dates and clamps the 31st to the target month", () => {
    expect(shiftStudentCalendarDate("2026-12-31", "dia", -1)).toBe(
      "2026-12-30",
    );
    expect(shiftStudentCalendarDate("2026-12-31", "semana", 1)).toBe(
      "2027-01-07",
    );
    expect(shiftStudentCalendarDate("2026-12-31", "mes", 1)).toBe(
      "2027-01-31",
    );
    expect(shiftStudentCalendarDate("2026-01-31", "mes", 1)).toBe(
      "2026-02-28",
    );
    expect(shiftStudentCalendarDate("2028-01-31", "mes", 1)).toBe(
      "2028-02-29",
    );
    expect(shiftStudentCalendarDate("2026-03-31", "mes", -1)).toBe(
      "2026-02-28",
    );
    expect(shiftStudentCalendarDate("2026-12-15", "mes", 1)).toBe(
      "2027-01-15",
    );
    expect(shiftStudentCalendarDate("2026-01-15", "mes", -1)).toBe(
      "2025-12-15",
    );
    expect(shiftStudentCalendarDate("2026-12-31", "mes", -12)).toBe(
      "2025-12-31",
    );
  });

  it("formats calendar periods for day week and month views", () => {
    expect(formatStudentCalendarPeriod("dia", "2026-12-16")).toBe(
      "Quarta, 16 de dezembro",
    );
    expect(formatStudentCalendarPeriod("semana", "2026-12-16")).toBe(
      "14 a 20 de dezembro de 2026",
    );
    expect(formatStudentCalendarPeriod("semana", "2026-12-31")).toBe(
      "28 dez a 3 jan de 2027",
    );
    expect(formatStudentCalendarPeriod("mes", "2026-12-16")).toBe(
      "Dezembro de 2026",
    );
  });

  it("labels own and third-party statuses, own types and count indicators", () => {
    expect(studentOwnTypeLabel("FIXED")).toBe("Fixa");
    expect(studentOwnTypeLabel("MAKEUP")).toBe("Aula extra");
    expect(studentOwnTypeLabel("EXPERIMENTAL")).toBe("Aula extra");
    expect(studentOwnTypeLabel("SINGLE")).toBe("Aula extra");

    expect(studentStatusLabel("AGENDADA")).toBe("Agendada");
    expect(studentStatusLabel("PRESENCA")).toBe("Presença");
    expect(studentStatusLabel("CANCELADA")).toBe("Cancelada");
    expect(studentStatusLabel("FALTA")).toBe("Falta");
    expect(studentStatusLabel("BLOQUEADA")).toBe("Bloqueada");

    expect(formatAvailabilityIndicator(0)).toBe("");
    expect(formatAvailabilityIndicator(1)).toBe("1 turma com vaga");
    expect(formatAvailabilityIndicator(3)).toBe("3 turmas com vaga");
    expect(formatOwnClassIndicator(0)).toBe("");
    expect(formatOwnClassIndicator(1)).toBe("1 sua aula");
    expect(formatOwnClassIndicator(2)).toBe("2 suas aulas");
    expect(formatStudioClassCount(0)).toBe("0 aulas");
    expect(formatStudioClassCount(1)).toBe("1 aula");
    expect(formatStudioClassCount(4)).toBe("4 aulas");
  });

  it("maps occupancy to duck props subtracting only an included own spot", () => {
    const base = {
      fixedCount: 2,
      makeupCount: 1,
      experimentalCount: 1,
      singleCount: 1,
      availableSpots: 3,
      capacity: 8,
    };

    expect(occupancyDuckProps({ ...base, ownType: "FIXED" })).toEqual({
      fixed: 1,
      makeup: 1,
      experimental: 1,
      single: 1,
      own: true,
      capacity: 8,
      label: "3 vagas livres de 8",
    });
    expect(occupancyDuckProps({ ...base, ownType: "MAKEUP" })).toMatchObject({
      fixed: 2,
      makeup: 0,
      experimental: 1,
      single: 1,
      own: true,
      label: "3 vagas livres de 8",
    });
    expect(
      occupancyDuckProps({ ...base, ownType: "EXPERIMENTAL" }),
    ).toMatchObject({
      experimental: 0,
      own: true,
    });
    expect(occupancyDuckProps({ ...base, ownType: "SINGLE" })).toMatchObject({
      single: 0,
      own: true,
    });

    expect(occupancyDuckProps({ ...base, ownType: null })).toEqual({
      fixed: 2,
      makeup: 1,
      experimental: 1,
      single: 1,
      own: false,
      capacity: 8,
      label: "3 vagas livres de 8",
    });

    expect(
      occupancyDuckProps({
        ...base,
        fixedCount: 0,
        makeupCount: 0,
        experimentalCount: 0,
        singleCount: 0,
        availableSpots: 8,
        ownType: null,
      }).label,
    ).toBe("8 vagas livres de 8");
    expect(
      occupancyDuckProps({
        ...base,
        fixedCount: 8,
        makeupCount: 0,
        experimentalCount: 0,
        singleCount: 0,
        ownType: "FIXED",
      }).label,
    ).toBe("0 vagas livres de 8");
  });

  it("builds the notice message for both credit and no-credit bands", () => {
    // 16/12 + 30 dias = 15/01/2027 (fim do 30o dia)
    expect(noticeRegisteredMessage("CANCELADA", "2026-12-16")).toBe(
      "Aviso registrado. Você ganhou 1 crédito de reposição, válido até 15 jan.",
    );
    expect(noticeRegisteredMessage("FALTA", "2026-12-16")).toBe(
      "Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.",
    );
  });
});
