import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  usePathname: () => "/aluno/calendario",
}));
vi.mock("../../modules/student-area/actions", () => ({
  notifyFixedAbsenceAction: vi.fn(),
  cancelMakeupAction: vi.fn(),
  bookMakeupAction: vi.fn(),
}));

import { StudentCalendarCard } from "../(aluno)/aluno/calendario/student-calendar-card";
import type { StudentCalendarOccurrence } from "../../modules/student-area/domain/calendar";

// ALUV-18 a ALUV-21, ALUV-28, ALUV-30 a ALUV-35, ALUV-59 a ALUV-75: variantes
// Dia e Semana, acento proprio vs neutro, rotulos/status, patinhos agregados
// com resumo acessivel, acoes apenas no Dia e nenhum dado de participante.

const baseOccurrence: StudentCalendarOccurrence = {
  key: "slot-1:2026-12-24",
  classSlotId: "slot-1",
  date: "2026-12-24",
  startTime: "19:00:00",
  endTime: "20:00:00",
  classTypeName: "Yoga clássico",
  capacity: 8,
  own: true,
  ownTypeLabel: "Fixa",
  status: "AGENDADA",
  statusLabel: "Agendada",
  occupancy: {
    fixedCount: 3,
    makeupCount: 1,
    experimentalCount: 0,
    singleCount: 0,
    availableSpots: 4,
    capacity: 8,
    ownType: "FIXED",
  },
  noticeState: "none",
  notice: null,
  cancelMakeupBookingId: null,
  makeupOption: null,
};

function occurrence(
  overrides: Partial<StudentCalendarOccurrence> = {},
): StudentCalendarOccurrence {
  return {
    ...baseOccurrence,
    ...overrides,
    occupancy: {
      ...baseOccurrence.occupancy,
      ...(overrides.occupancy ?? {}),
    },
  };
}

function renderCard(
  occ: StudentCalendarOccurrence,
  variant: "day" | "week" = "day",
): string {
  return renderToStaticMarkup(
    createElement(StudentCalendarCard, { occurrence: occ, variant }),
  );
}

function buttonMarkup(html: string, label: string): string {
  const match = html.match(
    new RegExp(`<button[^>]*>[^<]*${label}[^<]*</button>`),
  );
  expect(match, `botão ausente: ${label}`).not.toBeNull();
  return match![0];
}

describe("student calendar card", () => {
  it("renders an own Day card with accent tone, type, date, status and aggregate ducks", () => {
    const html = renderCard(occurrence({ noticeState: "can-notice" }));

    expect(html).toContain('data-calendar-card="day"');
    expect(html).toContain('data-own="true"');
    expect(html).toContain("border-[var(--preto)] bg-[var(--pessego)]");
    expect(html).toContain("19h");
    expect(html).toContain("Yoga clássico");
    expect(html).toContain("Quinta, 24 de dezembro");
    expect(html).toContain("Fixa · Quinta, 24 de dezembro");
    expect(html).toContain("Agendada");
    expect(html).toContain("chip cl");
    expect(html).toContain('role="img" aria-label="4 vagas livres de 8"');
    expect(html).not.toContain("fictício");
  });

  it("renders a neutral non-own Day card with all studio statuses and no own type", () => {
    const agendada = renderCard(
      occurrence({
        own: false,
        ownTypeLabel: null,
        status: "AGENDADA",
        statusLabel: "Agendada",
        occupancy: {
          ownType: null,
          fixedCount: 2,
          makeupCount: 0,
          experimentalCount: 1,
          singleCount: 1,
        },
      }),
    );
    const bloqueada = renderCard(
      occurrence({
        own: false,
        ownTypeLabel: null,
        status: "BLOQUEADA",
        statusLabel: "Bloqueada",
      }),
    );
    const cancelada = renderCard(
      occurrence({
        own: false,
        ownTypeLabel: null,
        status: "CANCELADA",
        statusLabel: "Cancelada",
      }),
    );

    expect(agendada).toContain('data-own="false"');
    expect(agendada).toContain("border-[var(--linha)] bg-[var(--pena)]");
    expect(agendada).not.toContain("Fixa ·");
    expect(agendada).not.toContain("Aula extra ·");
    expect(agendada).toContain("chip cl");
    expect(agendada).toContain('aria-label="4 vagas livres de 8"');

    expect(bloqueada).toContain("Bloqueada");
    expect(bloqueada).toContain("chip pes");
    expect(cancelada).toContain("Cancelada");
    expect(cancelada).toContain("chip erro");
  });

  it("renders the four own statuses with the expected distinct chip treatments", () => {
    const statuses = [
      ["AGENDADA", "Agendada", "chip cl"],
      ["PRESENCA", "Presença", "chip"],
      ["CANCELADA", "Cancelada", "chip erro"],
      ["FALTA", "Falta", "chip pes"],
    ] as const;

    for (const [status, label, chip] of statuses) {
      const html = renderCard(occurrence({ status, statusLabel: label }));
      expect(html).toContain(label);
      expect(html).toContain(chip);
    }
  });

  it("shows Avisar que não vou with confirmation for eligible own fixed cards", () => {
    const html = renderCard(occurrence({ noticeState: "can-notice" }));

    expect(html).toContain("Avisar que não vou");
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain("<dialog");
    expect(html).toContain(
      "Você deseja avisar que não poderá comparecer a esta aula?",
    );
    expect(html).toContain('name="classSlotId" value="slot-1"');
    expect(html).toContain('name="date" value="2026-12-24"');
  });

  it("shows disabled Aviso registrado and the stored message for both notice bands", () => {
    const cancelada = renderCard(
      occurrence({
        noticeState: "registered",
        notice: {
          status: "CANCELADA",
          message:
            "Aviso registrado. Você ganhou 1 crédito de reposição.",
        },
      }),
    );
    const falta = renderCard(
      occurrence({
        noticeState: "registered",
        notice: {
          status: "FALTA",
          message:
            "Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.",
        },
      }),
    );

    const canceladaButton = buttonMarkup(cancelada, "Aviso registrado");
    const faltaButton = buttonMarkup(falta, "Aviso registrado");
    expect(canceladaButton).toContain("disabled");
    expect(canceladaButton).toContain('aria-disabled="true"');
    expect(faltaButton).toContain("disabled");
    expect(cancelada).toContain(
      "Aviso registrado. Você ganhou 1 crédito de reposição.",
    );
    expect(falta).toContain(
      "Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.",
    );
    expect(cancelada).not.toContain("Avisar que não vou");
    expect(falta).not.toContain("Avisar que não vou");
  });

  it("renders in-card Agendar with the shared exact confirmation only when eligible", () => {
    const html = renderCard(
      occurrence({
        own: false,
        ownTypeLabel: null,
        occupancy: { ownType: null },
        makeupOption: {
          creditId: "credit-1",
          availableSpots: 4,
          capacity: 8,
        },
      }),
    );

    expect(html).toContain(">Agendar</button>");
    expect(html).toContain("Agendar aula");
    expect(html).toContain(
      "Você usará 1 crédito para agendar esta aula. Deseja confirmar?",
    );
    expect(html).toContain("Confirmar agendamento");
    expect(html).toContain("Voltar");
    expect(html).toContain('name="creditId" value="credit-1"');
    expect(html).toContain('name="classSlotId" value="slot-1"');
    expect(html).toContain('name="date" value="2026-12-24"');

    const ineligible = renderCard(occurrence({ makeupOption: null }));
    expect(ineligible).not.toContain(">Agendar</button>");
    expect(ineligible).not.toContain("Agendar aula");
  });

  it("renders Cancelar reposição with existing confirmation only for eligible MAKEUP cards", () => {
    const html = renderCard(
      occurrence({
        ownTypeLabel: "Reposição",
        status: "AGENDADA",
        statusLabel: "Agendada",
        cancelMakeupBookingId: "booking-1",
        occupancy: { ownType: "MAKEUP" },
      }),
    );

    expect(html).toContain("Reposição");
    expect(html).toContain(">Cancelar reposição</button>");
    expect(html).toContain("Cancelar reposição");
    expect(html).toContain(
      "Com 24 horas ou mais de antecedência, a reposição é cancelada e o crédito volta para Disponível com o vencimento original. Abaixo de 24 horas, a aula fica como falta e o crédito é cancelado.",
    );
    expect(html).toContain("Manter aula");
    expect(html).toContain('name="bookingId" value="booking-1"');

    const experimental = renderCard(
      occurrence({
        ownTypeLabel: "Experimental",
        cancelMakeupBookingId: null,
        occupancy: { ownType: "EXPERIMENTAL", experimentalCount: 1 },
      }),
    );
    const single = renderCard(
      occurrence({
        ownTypeLabel: "Avulsa",
        cancelMakeupBookingId: null,
        occupancy: { ownType: "SINGLE", singleCount: 1 },
      }),
    );
    expect(experimental).not.toContain("Cancelar reposição");
    expect(single).not.toContain("Cancelar reposição");
    expect(experimental).toContain("Experimental");
    expect(single).toContain("Avulsa");
  });

  it("renders no action control for ineligible own, past, blocked or cancelled cards", () => {
    for (const occ of [
      occurrence({ noticeState: "none" }),
      occurrence({
        status: "CANCELADA",
        statusLabel: "Cancelada",
        noticeState: "none",
      }),
      occurrence({
        status: "BLOQUEADA",
        statusLabel: "Bloqueada",
        noticeState: "none",
      }),
      occurrence({
        status: "PRESENCA",
        statusLabel: "Presença",
        noticeState: "none",
      }),
      occurrence({ own: false, ownTypeLabel: null, occupancy: { ownType: null } }),
    ]) {
      const html = renderCard(occ);
      expect(html).not.toContain("Avisar que não vou");
      expect(html).not.toContain("Aviso registrado");
      expect(html).not.toContain("Cancelar reposição");
      expect(html).not.toContain(">Agendar</button>");
    }
  });

  it("renders the compact Week card with no action controls even when actions are eligible", () => {
    const html = renderCard(
      occurrence({
        ownTypeLabel: "Reposição",
        noticeState: "can-notice",
        cancelMakeupBookingId: "booking-1",
        makeupOption: {
          creditId: "credit-1",
          availableSpots: 4,
          capacity: 8,
        },
        occupancy: { ownType: "MAKEUP" },
      }),
      "week",
    );

    expect(html).toContain('data-calendar-card="week"');
    expect(html).toContain('data-own="true"');
    expect(html).toContain("border-[var(--preto)] bg-[var(--pessego)]");
    expect(html).toContain("19h");
    expect(html).toContain("Yoga clássico");
    expect(html).toContain("Agendada");
    expect(html).toContain("Reposição");
    expect(html).toContain('role="img" aria-label="4 vagas livres de 8"');
    expect(html).not.toContain("Avisar que não vou");
    expect(html).not.toContain("Aviso registrado");
    expect(html).not.toContain("Cancelar reposição");
    expect(html).not.toContain(">Agendar</button>");
    expect(html).not.toContain("<form");
  });

  it("never doubles the own duck and exposes only aggregate occupancy", () => {
    const ownFixed = renderCard(occurrence());
    const ownMakeup = renderCard(
      occurrence({
        ownTypeLabel: "Reposição",
        occupancy: { ownType: "MAKEUP" },
      }),
    );
    const sourceCode = readFileSync(
      "src/app/(aluno)/aluno/calendario/student-calendar-card.tsx",
      "utf8",
    )
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");

    expect(ownFixed).toContain('aria-label="4 vagas livres de 8"');
    expect(ownMakeup).toContain('aria-label="4 vagas livres de 8"');
    expect(sourceCode).toContain("occupancyDuckProps");
    expect(sourceCode).not.toContain("studentName");
    expect(sourceCode).not.toContain("participant");
    expect(sourceCode).not.toMatch(/nomeDoAluno|alunoNome/);
  });
});
