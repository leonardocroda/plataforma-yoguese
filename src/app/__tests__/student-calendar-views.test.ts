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

import { CalendarDayView } from "../(aluno)/aluno/calendario/student-calendar-day";
import type {
  StudentCalendarDay,
  StudentCalendarOccurrence,
} from "../../modules/student-area/domain/calendar";

// ALUV-18 a ALUV-23, ALUV-27 a ALUV-35, ALUV-59 a ALUV-72, ALUV-74, ALUV-75:
// a vista Dia mostra a agenda completa do estudio ordenada, com acoes apenas
// dentro dos cards elegiveis, estado vazio claro e sem lista de agendamento
// separada.

const baseOccurrence: StudentCalendarOccurrence = {
  key: "slot-1:2026-12-24",
  classSlotId: "slot-1",
  date: "2026-12-24",
  startTime: "19:00:00",
  endTime: "20:00:00",
  classTypeName: "Yoga clássico",
  capacity: 8,
  own: false,
  ownTypeLabel: null,
  status: "AGENDADA",
  statusLabel: "Agendada",
  occupancy: {
    fixedCount: 4,
    makeupCount: 0,
    experimentalCount: 0,
    singleCount: 0,
    availableSpots: 4,
    capacity: 8,
    ownType: null,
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

function day(
  occurrences: StudentCalendarOccurrence[],
  date = "2026-12-24",
): StudentCalendarDay {
  return {
    date,
    occurrences,
    ownCount: occurrences.filter((occ) => occ.own).length,
    eligibleOptionCount: occurrences.filter((occ) => occ.makeupOption).length,
  };
}

function render(value: StudentCalendarDay): string {
  return renderToStaticMarkup(
    createElement(CalendarDayView, { day: value }),
  );
}

function articles(html: string): string[] {
  return html.match(/<article\b[\s\S]*?<\/article>/g) ?? [];
}

function cardFor(html: string, className: string): string {
  const card = articles(html).find((article) => article.includes(className));
  expect(card, `card ausente: ${className}`).not.toBeNull();
  return card!;
}

describe("student calendar day view", () => {
  it("renders all studio occurrences ordered by start time and key with full card fields", () => {
    const html = render(
      day([
        occurrence({
          key: "b-key",
          classSlotId: "b",
          startTime: "19:00:00",
          classTypeName: "Yoga Noturno",
        }),
        occurrence({
          key: "z-key",
          classSlotId: "z",
          startTime: "08:00:00",
          classTypeName: "Yoga Manhã Z",
        }),
        occurrence({
          key: "a-key",
          classSlotId: "a",
          startTime: "08:00:00",
          classTypeName: "Yoga Manhã A",
          own: true,
          ownTypeLabel: "Fixa",
          occupancy: { ownType: "FIXED", fixedCount: 5 },
        }),
      ]),
    );

    expect(html).toContain('data-calendar-view="dia"');
    expect(html).toContain('data-calendar-day="2026-12-24"');
    expect(html).toContain('aria-label="Aulas do dia"');
    expect(html.match(/data-calendar-card="day"/g) ?? []).toHaveLength(3);

    const first = html.indexOf("Yoga Manhã A");
    const second = html.indexOf("Yoga Manhã Z");
    const third = html.indexOf("Yoga Noturno");
    expect(first).toBeGreaterThan(-1);
    expect(second).toBeGreaterThan(first);
    expect(third).toBeGreaterThan(second);

    expect(html).toContain("08h");
    expect(html).toContain("19h");
    expect(html).toContain("Quinta, 24 de dezembro");
    expect(html).toContain("Agendada");
    expect(html).toContain("Fixa · Quinta, 24 de dezembro");
    expect(html).toContain('aria-label="3 vagas livres de 8"');
    expect(html).toContain('aria-label="4 vagas livres de 8"');
  });

  it("keeps day actions inside their eligible cards and never creates a separate booking list", () => {
    const html = render(
      day([
        occurrence({
          key: "fixed-notice",
          classSlotId: "fixed-notice",
          classTypeName: "Yoga Fixo",
          own: true,
          ownTypeLabel: "Fixa",
          noticeState: "can-notice",
          occupancy: { ownType: "FIXED", fixedCount: 5 },
        }),
        occurrence({
          key: "makeup-cancel",
          classSlotId: "makeup-cancel",
          classTypeName: "Yoga Extra",
          own: true,
          ownTypeLabel: "Aula extra",
          cancelMakeupBookingId: "booking-extra",
          occupancy: { ownType: "MAKEUP", makeupCount: 1 },
        }),
        occurrence({
          key: "bookable",
          classSlotId: "bookable",
          classTypeName: "Yoga Vaga",
          makeupOption: {
            creditId: "credit-1",
            availableSpots: 4,
            capacity: 8,
          },
        }),
        occurrence({
          key: "ineligible",
          classSlotId: "ineligible",
          classTypeName: "Yoga Sem Ação",
        }),
      ]),
    );

    const noticeCard = cardFor(html, "Yoga Fixo");
    const cancelCard = cardFor(html, "Yoga Extra");
    const bookCard = cardFor(html, "Yoga Vaga");
    const idleCard = cardFor(html, "Yoga Sem Ação");

    expect(noticeCard).toContain("Avisar que não vou");
    expect(noticeCard).toContain("<dialog");
    expect(cancelCard).toContain("Cancelar aula extra");
    expect(cancelCard).toContain("Confirmar cancelamento");
    expect(bookCard).toContain(">Agendar</button>");
    expect(bookCard).toContain("Agendar aula");
    expect(bookCard).toContain(
      "Você usará 1 crédito para agendar esta aula. Deseja confirmar?",
    );

    expect(idleCard).not.toContain("Avisar que não vou");
    expect(idleCard).not.toContain("Cancelar aula extra");
    expect(idleCard).not.toContain(">Agendar</button>");

    expect(html.match(/<section\b/g) ?? []).toHaveLength(1);
    expect(html).not.toContain("Aulas disponíveis para agendar");
    expect(html).not.toContain('data-testid="makeup-option"');
    expect(html).not.toMatch(/Próximas aulas|Histórico/);
  });

  it("shows the clear empty day state with no card or action", () => {
    const html = render(day([], "2026-12-24"));

    expect(html).toContain('data-calendar-view="dia"');
    expect(html).toContain('data-state="empty"');
    expect(html).toContain("Nenhuma aula neste dia");
    expect(html).toContain(
      "Escolha outra data ou navegue pelo período para encontrar a próxima turma.",
    );
    expect(html).not.toContain("calendar-card");
    expect(html).not.toContain("Agendar");
    expect(html).not.toContain("Avisar que não vou");
    expect(html).not.toContain("Cancelar aula extra");
  });
});

describe("student calendar day source", () => {
  it("delegates card actions and never pushes a different URL", () => {
    const source = readFileSync(
      "src/app/(aluno)/aluno/calendario/student-calendar-day.tsx",
      "utf8",
    );

    expect(source).toContain("StudentCalendarCard");
    expect(source).toContain('variant="day"');
    expect(source).toContain("StatePanel");
    expect(source).toContain("a.startTime.localeCompare(b.startTime)");
    expect(source).not.toContain("router.push");
    expect(source).not.toContain("window.location");
    expect(source).not.toContain("MakeupBookingAction");
    expect(source).not.toContain("ConfirmDialog");
    expect(source).not.toContain("overflow-y");
  });
});
