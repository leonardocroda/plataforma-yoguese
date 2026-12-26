import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  usePathname: () => "/aluno",
}));

import { StudentCalendarCard } from "../(aluno)/aluno/calendario/student-calendar-card";
import type { StudentCalendarOccurrence } from "../../modules/student-area/domain/calendar";

// ALUC-13, ALUC-18, ALUC-23, ALUC-32, ALUC-40: variantes Dia e Semana sao
// links brancos de selecao, com destaque proprio quando selecionadas, rotulos
// e chips por estado, patinhos agregados sem participantes e nenhum controle
// de acao dentro do card.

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
  selected = false,
): string {
  return renderToStaticMarkup(
    createElement(StudentCalendarCard, {
      occurrence: occ,
      variant,
      view: variant === "day" ? "dia" : "semana",
      date: variant === "day" ? occ.date : "2026-12-25",
      selected,
    }),
  );
}

const WHITE_CARD = "border-[var(--linha)] bg-[var(--pena)]";
const ORANGE_CARD = "bg-[var(--pessego)]";

describe("student calendar card", () => {
  it("renders an own Day card as a white selection link with type, date, status and aggregate ducks", () => {
    const html = renderCard(occurrence({ noticeState: "can-notice" }));

    expect(html).toMatch(/^<a\b/);
    expect(html).toContain('data-calendar-card="day"');
    expect(html).toContain('data-testid="calendar-card"');
    expect(html).toContain('data-own="true"');
    expect(html).toContain(
      'href="/aluno?view=dia&amp;data=2026-12-24&amp;ocorrencia=slot-1%3A2026-12-24"',
    );
    expect(html).toContain(WHITE_CARD);
    expect(html).not.toContain(ORANGE_CARD);
    expect(html).not.toContain('aria-current="true"');
    expect(html).not.toContain("is-selected");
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
    expect(agendada).toContain(WHITE_CARD);
    expect(agendada).not.toContain(ORANGE_CARD);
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

  it("renders the compact Week card as a white selection link with type, status and aggregate ducks", () => {
    const html = renderCard(
      occurrence({
        ownTypeLabel: "Reposição",
        statusLabel: "Agendada",
        occupancy: { ownType: "MAKEUP", makeupCount: 1 },
      }),
      "week",
    );

    expect(html).toMatch(/^<a\b/);
    expect(html).toContain('data-calendar-card="week"');
    expect(html).toContain('data-testid="calendar-card"');
    expect(html).toContain('data-own="true"');
    expect(html).toContain(
      'href="/aluno?view=semana&amp;data=2026-12-25&amp;ocorrencia=slot-1%3A2026-12-24"',
    );
    expect(html).toContain(WHITE_CARD);
    expect(html).not.toContain(ORANGE_CARD);
    expect(html).toContain("19h");
    expect(html).toContain("Yoga clássico");
    expect(html).toContain("Agendada");
    expect(html).toContain("Reposição");
    expect(html).toContain('role="img" aria-label="4 vagas livres de 8"');
  });

  it("highlights selected Day and Week cards with the selection border and claro background", () => {
    for (const variant of ["day", "week"] as const) {
      const html = renderCard(occurrence(), variant, true);
      expect(html).toContain("is-selected");
      expect(html).toContain('aria-current="true"');
      expect(html).toContain(
        "border-2 border-[var(--preto)] bg-[var(--pessego-claro)]",
      );
      expect(html).not.toContain(ORANGE_CARD);
    }
  });

  it("never renders action controls or dialogs in either variant even when actions are eligible", () => {
    const eligible = occurrence({
      ownTypeLabel: "Reposição",
      noticeState: "can-notice",
      cancelMakeupBookingId: "booking-1",
      makeupOption: {
        creditId: "credit-1",
        availableSpots: 4,
        capacity: 8,
      },
      occupancy: { ownType: "MAKEUP" },
    });

    for (const variant of ["day", "week"] as const) {
      const html = renderCard(eligible, variant);
      expect(html).not.toContain("<button");
      expect(html).not.toContain("<form");
      expect(html).not.toContain("<dialog");
      expect(html).not.toContain("data-panel-actions");
      expect(html).not.toContain("Avisar que não vou");
      expect(html).not.toContain("Aviso registrado");
      expect(html).not.toContain("Cancelar reposição");
      expect(html).not.toContain(">Agendar</button>");
      expect(html).not.toContain("Confirmar agendamento");
      expect(html).not.toContain("Manter aula");
    }
  });

  it("keeps the registered-notice card chip-less and without the panel action or message", () => {
    const message =
      "Aviso registrado. Você ganhou 1 crédito de reposição, válido até 23 de janeiro.";
    const html = renderCard(
      occurrence({
        ownTypeLabel: "Fixa",
        status: "CANCELADA",
        statusLabel: null,
        noticeState: "registered",
        notice: { status: "CANCELADA", message },
        occupancy: { ownType: "FIXED" },
      }),
    );

    expect(html).toContain("Fixa · Quinta, 24 de dezembro");
    expect(html).not.toContain('class="chip');
    expect(html).not.toContain("Aviso registrado");
    expect(html).not.toContain(message);
    expect(html).not.toContain("<button");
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
    expect(sourceCode).toContain('from "next/link"');
    expect(sourceCode).toContain("buildStudentCalendarHref");
    expect(sourceCode).toContain("occupancyDuckProps");
    expect(sourceCode).toContain('data-testid="calendar-card"');
    expect(sourceCode).not.toContain(ORANGE_CARD);
    for (const forbidden of [
      "NoticeAction",
      "CancelMakeupAction",
      "MakeupBookingAction",
      "DayActions",
      "<button",
      "<form",
      "<dialog",
      "Avisar que não vou",
      "Cancelar reposição",
      "Agendar aula",
    ]) {
      expect(sourceCode).not.toContain(forbidden);
    }
    expect(sourceCode).not.toContain("studentName");
    expect(sourceCode).not.toContain("participant");
    expect(sourceCode).not.toMatch(/nomeDoAluno|alunoNome/);
  });
});
