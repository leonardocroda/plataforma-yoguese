import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as calendarDomain from "../calendar";
import type { StudentCalendarOccurrence } from "../calendar";

const {
  buildStudentCalendarHref,
  formatAvailabilityIndicator,
  formatOwnClassIndicator,
  formatStudentCalendarPeriod,
  formatStudioClassCount,
  noticeRegisteredMessage,
  occupancyDuckProps,
  resolveCalendarStatus,
  resolveStudentCalendarParams,
  resolveStudentCalendarSelection,
  shiftStudentCalendarDate,
  studentOccurrenceStatusLabel,
  studentOwnTypeLabel,
  studentStatusLabel,
} = calendarDomain;

// Regras puras do calendario do aluno em Dia/Semana/Mes.

describe("student calendar domain", () => {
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
    expect(resolveStudentCalendarParams({ today: "2026-12-16" })).toEqual(
      expected,
    );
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
      "/aluno?view=dia&data=2026-12-16",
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
    expect(studentOwnTypeLabel("MAKEUP")).toBe("Reposição");
    expect(studentOwnTypeLabel("EXPERIMENTAL")).toBe("Experimental");
    expect(studentOwnTypeLabel("SINGLE")).toBe("Avulsa");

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

  it("exposes only the full agenda contract without the legacy cutoff or removed helpers", () => {
    const removedExports = [
      "CALENDAR_HISTORY_LIMIT",
      "buildCalendarLists",
      "calendarTypeLabel",
      "calendarStatusLabel",
      "CalendarSourceEntry",
      "CalendarEntry",
      "StudentCalendar",
    ];
    for (const name of removedExports) {
      expect(name in calendarDomain).toBe(false);
    }

    const domainSource = readFileSync(
      "src/modules/student-area/domain/calendar.ts",
      "utf8",
    );
    expect(domainSource).not.toContain("CALENDAR_HISTORY_LIMIT");
    expect(domainSource).not.toContain("buildCalendarLists");
    expect(domainSource).not.toContain("calendarTypeLabel");
    expect(domainSource).not.toContain("calendarStatusLabel");
    expect(domainSource).not.toContain("Aula extra");
    expect(domainSource).not.toContain("20 ultimas");

    const serviceSource = readFileSync(
      "src/modules/student-area/services/calendar.ts",
      "utf8",
    );
    expect(serviceSource).not.toMatch(/\bgetStudentCalendar\b/);
    expect(serviceSource).not.toContain("CALENDAR_HISTORY_LIMIT");
    expect(serviceSource).not.toContain("Compatibilidade temporaria");
  });
});

describe("rotulos por tipo de reserva", () => {
  it("rotula fixa reposicao experimental avulsa wellhub e totalpass", () => {
    expect(studentOwnTypeLabel("FIXED")).toBe("Fixa");
    expect(studentOwnTypeLabel("MAKEUP")).toBe("Reposição");
    expect(studentOwnTypeLabel("EXPERIMENTAL")).toBe("Experimental");

    // Avulsa: SINGLE do estudio ou sem canal; canais parceiros viram o proprio nome.
    expect(studentOwnTypeLabel("SINGLE")).toBe("Avulsa");
    expect(studentOwnTypeLabel("SINGLE", "STUDIO")).toBe("Avulsa");
    expect(studentOwnTypeLabel("SINGLE", null)).toBe("Avulsa");
    expect(studentOwnTypeLabel("SINGLE", "WELLHUB")).toBe("Wellhub");
    expect(studentOwnTypeLabel("SINGLE", "TOTALPASS")).toBe("TotalPass");

    // O canal so decide o rotulo da avulsa; os demais tipos preservam o rotulo do tipo.
    expect(studentOwnTypeLabel("FIXED", "WELLHUB")).toBe("Fixa");
    expect(studentOwnTypeLabel("MAKEUP", "TOTALPASS")).toBe("Reposição");
    expect(studentOwnTypeLabel("EXPERIMENTAL", "WELLHUB")).toBe("Experimental");
  });
});

describe("estados de status do aluno", () => {
  const now = new Date("2026-12-15T12:00:00Z");
  const future = { date: "2026-12-16", endTime: "20:00:00", now };
  const past = { date: "2026-12-14", endTime: "20:00:00", now };

  it("marca Agendada somente na aula propria ativa", () => {
    expect(
      studentOccurrenceStatusLabel({
        ...future,
        own: true,
        bookingStatus: "ATIVA",
      }),
    ).toBe("Agendada");
    // Vinculo fixo virtual, sem reserva gravada, tambem e aula propria ativa.
    expect(studentOccurrenceStatusLabel({ ...future, own: true })).toBe(
      "Agendada",
    );
    expect(
      studentOccurrenceStatusLabel({
        ...future,
        own: true,
        sessionStatus: "AGENDADA",
      }),
    ).toBe("Agendada");
    // Aula ainda em andamento (fim depois de agora) segue Agendada.
    expect(
      studentOccurrenceStatusLabel({
        date: "2026-12-15",
        endTime: "20:00:00",
        now: new Date("2026-12-15T22:00:00Z"),
        own: true,
      }),
    ).toBe("Agendada");
  });

  it("deixa aula de outra pessoa sem chip", () => {
    expect(
      studentOccurrenceStatusLabel({ ...future, own: false }),
    ).toBeNull();
    expect(
      studentOccurrenceStatusLabel({
        ...future,
        own: false,
        sessionStatus: "AGENDADA",
        bookingStatus: "ATIVA",
      }),
    ).toBeNull();
    expect(
      studentOccurrenceStatusLabel({
        ...past,
        own: false,
        bookingStatus: "ATIVA",
      }),
    ).toBeNull();
  });

  it("marca Presenca na propria passada sem aviso", () => {
    expect(
      studentOccurrenceStatusLabel({
        ...past,
        own: true,
        bookingStatus: "ATIVA",
      }),
    ).toBe("Presença");
    expect(studentOccurrenceStatusLabel({ ...past, own: true })).toBe(
      "Presença",
    );
    // Exatamente no fim da aula ja conta como presenca.
    expect(
      studentOccurrenceStatusLabel({
        date: "2026-12-15",
        endTime: "20:00:00",
        now: new Date("2026-12-15T23:00:00Z"),
        own: true,
      }),
    ).toBe("Presença");
  });

  it("marca Bloqueada em sessao bloqueada", () => {
    expect(
      studentOccurrenceStatusLabel({
        ...future,
        own: false,
        sessionStatus: "BLOQUEADA",
      }),
    ).toBe("Bloqueada");
    expect(
      studentOccurrenceStatusLabel({
        ...past,
        own: true,
        sessionStatus: "BLOQUEADA",
      }),
    ).toBe("Bloqueada");
  });

  it("deixa aula propria com aviso ou reserva cancelada sem chip", () => {
    expect(
      studentOccurrenceStatusLabel({
        ...future,
        own: true,
        bookingStatus: "CANCELADA",
      }),
    ).toBeNull();
    expect(
      studentOccurrenceStatusLabel({
        ...past,
        own: true,
        bookingStatus: "CANCELADA",
      }),
    ).toBeNull();
    expect(
      studentOccurrenceStatusLabel({
        ...future,
        own: true,
        bookingStatus: "FALTA",
      }),
    ).toBeNull();
    expect(
      studentOccurrenceStatusLabel({
        ...past,
        own: true,
        bookingStatus: "FALTA",
      }),
    ).toBeNull();
  });

  it("nunca devolve Cancelada como chip do aluno", () => {
    expect(
      studentOccurrenceStatusLabel({
        ...future,
        own: true,
        sessionStatus: "CANCELADA",
      }),
    ).toBeNull();
    expect(
      studentOccurrenceStatusLabel({
        ...past,
        own: false,
        sessionStatus: "CANCELADA",
      }),
    ).toBeNull();

    const ownStates = [true, false];
    const bookingStates = [null, "ATIVA", "CANCELADA", "FALTA"] as const;
    const sessionStates = [null, "AGENDADA", "BLOQUEADA", "CANCELADA"] as const;
    for (const own of ownStates) {
      for (const bookingStatus of bookingStates) {
        for (const sessionStatus of sessionStates) {
          for (const base of [future, past]) {
            const label = studentOccurrenceStatusLabel({
              ...base,
              own,
              bookingStatus,
              sessionStatus,
            });
            expect(
              label === null ||
                label === "Agendada" ||
                label === "Presença" ||
                label === "Bloqueada",
            ).toBe(true);
          }
        }
      }
    }
  });
});

describe("selecao de ocorrencia na url", () => {
  const occurrence: StudentCalendarOccurrence = {
    key: "slot-1|2026-12-16",
    classSlotId: "slot-1",
    date: "2026-12-16",
    startTime: "19:00:00",
    endTime: "20:00:00",
    classTypeName: "Yoga Noite",
    capacity: 8,
    own: true,
    ownTypeLabel: "Fixa",
    status: "AGENDADA",
    statusLabel: "Agendada",
    occupancy: {
      fixedCount: 1,
      makeupCount: 0,
      experimentalCount: 0,
      singleCount: 0,
      availableSpots: 7,
      capacity: 8,
      ownType: "FIXED",
    },
    noticeState: "none",
    notice: null,
    cancelMakeupBookingId: null,
    makeupOption: null,
  };

  it("builds /aluno links with view, date and optional occurrence", () => {
    expect(buildStudentCalendarHref({ view: "dia", date: "2026-12-16" })).toBe(
      "/aluno?view=dia&data=2026-12-16",
    );
    expect(
      buildStudentCalendarHref({
        view: "semana",
        date: "2026-12-16",
        occurrence: occurrence.key,
      }),
    ).toBe("/aluno?view=semana&data=2026-12-16&ocorrencia=slot-1%7C2026-12-16");
    expect(
      buildStudentCalendarHref({
        view: "mes",
        date: "2026-12-16",
        occurrence: null,
      }),
    ).toBe("/aluno?view=mes&data=2026-12-16");
  });

  it("resolves valid, absent and invalid selections without throwing", () => {
    expect(
      resolveStudentCalendarSelection({
        occurrences: [occurrence],
        ocorrencia: occurrence.key,
      }),
    ).toEqual({ kind: "valid", occurrence });

    for (const missing of [undefined, null, ""]) {
      expect(
        resolveStudentCalendarSelection({
          occurrences: [occurrence],
          ocorrencia: missing,
        }),
      ).toEqual({ kind: "none", occurrence: null });
    }

    for (const invalid of [
      "slot-2|2026-12-16",
      "SLOT-1|2026-12-16",
      "slot-1|2026-12-17",
      "slot-1|2026-12-16 ",
    ]) {
      expect(
        resolveStudentCalendarSelection({
          occurrences: [occurrence],
          ocorrencia: invalid,
        }),
      ).toEqual({ kind: "invalid", occurrence: null });
    }
    // Janela vazia (ex.: dia sem aulas) torna qualquer ocorrencia invalida.
    expect(
      resolveStudentCalendarSelection({
        occurrences: [],
        ocorrencia: occurrence.key,
      }),
    ).toEqual({ kind: "invalid", occurrence: null });
  });
});
