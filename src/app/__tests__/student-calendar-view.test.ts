import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  usePathname: () => "/aluno",
}));
vi.mock("../../modules/student-area/actions", () => ({
  notifyFixedAbsenceAction: vi.fn(),
  cancelMakeupAction: vi.fn(),
  bookMakeupAction: vi.fn(),
}));

import { StudentCalendarFrame } from "../(aluno)/aluno/calendario/student-calendar-view";
import type {
  StudentCalendarDay,
  StudentCalendarOccurrence,
  StudentCalendarWindow,
} from "../../modules/student-area/domain/calendar";

// ALUV-23, ALUV-27, ALUV-28, ALUV-44, ALUV-45, ALUV-47, ALUV-48, ALUV-54,
// ALUV-66, ALUV-67: a moldura mantem cabecalho e controles em todas as vistas,
// entrega dias sanitizados ao corpo ativo, distingue vazio de erro e preserva
// view/data no retry sem expor detalhes internos.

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
  date: string,
  occurrences: StudentCalendarOccurrence[] = [],
  overrides: Partial<StudentCalendarDay> = {},
): StudentCalendarDay {
  return {
    date,
    occurrences,
    ownCount: occurrences.filter((item) => item.own).length,
    eligibleOptionCount: occurrences.filter((item) => item.makeupOption)
      .length,
    ...overrides,
  };
}

function renderFrame({
  window,
  days,
  today = "2026-12-25",
}: {
  window: StudentCalendarWindow;
  days?: StudentCalendarDay[];
  today?: string;
}): string {
  return renderToStaticMarkup(
    createElement(StudentCalendarFrame, {
      window,
      today,
      ...(days === undefined ? {} : { days }),
    }),
  );
}

function normalizar(html: string): string {
  return html.replace(/&amp;/g, "&");
}

const dayWindow: StudentCalendarWindow = {
  view: "dia",
  date: "2026-12-24",
  from: "2026-12-24",
  to: "2026-12-24",
};

const weekWindow: StudentCalendarWindow = {
  view: "semana",
  date: "2026-12-24",
  from: "2026-12-21",
  to: "2026-12-27",
};

const monthWindow: StudentCalendarWindow = {
  view: "mes",
  date: "2026-12-15",
  from: "2026-12-01",
  to: "2026-12-31",
};

describe("student calendar frame", () => {
  it("renders the loaded Dia view inside the shared page with nav, active tab and selection links", () => {
    const days = [
      day("2026-12-24", [
        occurrence({
          key: "fixed",
          classSlotId: "fixed",
          classTypeName: "Yoga Fixo",
          own: true,
          ownTypeLabel: "Fixa",
          noticeState: "can-notice",
          occupancy: { ownType: "FIXED", fixedCount: 5 },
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
      ]),
    ];

    const html = renderFrame({ window: dayWindow, days });
    const normalized = normalizar(html);

    expect(html).toContain('data-student-page="true"');
    expect(html).toContain('data-student-calendar-frame="true"');
    expect(html).toContain('data-calendar-state="loaded"');
    expect(html).toContain('data-calendar-view="dia"');
    expect(html.match(/<h1\b/g) ?? []).toHaveLength(1);
    expect(html).toContain(">Meu calendário</h1>");
    expect(html).toContain("Quinta, 24 de dezembro");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain(">Dia</a>");
    expect(html).toContain(">Semana</a>");
    expect(html).toContain(">Mês</a>");
    expect(normalized).toContain(
      'href="/aluno?view=semana&data=2026-12-24"',
    );
    expect(normalized).toContain(
      'href="/aluno?view=dia&data=2026-12-25"',
    );
    expect(html).toContain('action="/aluno"');
    expect(html).toContain('aria-label="Data"');

    expect(html).toContain("Yoga Fixo");
    expect(html).toContain("Yoga Vaga");
    expect(normalized).toContain(
      'href="/aluno?view=dia&data=2026-12-24&ocorrencia=fixed"',
    );
    expect(normalized).toContain(
      'href="/aluno?view=dia&data=2026-12-24&ocorrencia=bookable"',
    );
    expect(html).toContain('data-calendar-card="day"');
    expect(html).not.toContain("Avisar que não vou");
    expect(html).not.toContain("Cancelar reposição");
    expect(html).not.toContain(">Agendar</button>");
    expect(html).not.toContain("<dialog");
    expect(html.match(/<form\b/g) ?? []).toHaveLength(1);

    expect(html).not.toContain('data-state="error"');
    expect(html).not.toContain('role="alert"');
    expect(html).not.toContain("Tentar de novo");
    expect(html).not.toContain("Nenhuma aula neste dia");
  });

  it("renders the loaded Semana view with compact cards and no action controls", () => {
    const days = [
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
      "2026-12-27",
    ].map((date) => {
      if (date !== "2026-12-21") return day(date);
      return day(date, [
        occurrence({
          key: "fixed",
          classSlotId: "fixed",
          date,
          own: true,
          ownTypeLabel: "Fixa",
          noticeState: "can-notice",
          occupancy: { ownType: "FIXED", fixedCount: 5 },
        }),
        occurrence({
          key: "option",
          classSlotId: "option",
          date,
          makeupOption: {
            creditId: "credit-1",
            availableSpots: 4,
            capacity: 8,
          },
        }),
      ]);
    });

    const html = renderFrame({ window: weekWindow, days });

    expect(html).toContain('data-calendar-state="loaded"');
    expect(html).toContain('data-calendar-view="semana"');
    expect(html).toContain('data-week-grid="true"');
    expect(html).toContain('data-week-picker="true"');
    expect(html).toContain("1 turma com vaga");
    expect(html).toContain('data-calendar-card="week"');
    expect(normalizar(html)).toContain(
      'href="/aluno?view=semana&data=2026-12-24&ocorrencia=fixed"',
    );
    expect(html).toContain('aria-current="page"');
    expect(html).not.toContain("Avisar que não vou");
    expect(html).not.toContain("Cancelar reposição");
    expect(html).not.toContain(">Agendar</button>");
    expect(html.match(/<form\b/g) ?? []).toHaveLength(1);
    expect(html).not.toContain("<dialog");
    expect(html).not.toContain("Tentar de novo");
    expect(html).not.toContain('data-state="error"');
  });

  it("renders the loaded Mês view with its summaries and no action controls", () => {
    const days = Array.from(
      { length: 31 },
      (_, index) => `2026-12-${String(index + 1).padStart(2, "0")}`,
    ).map((date) => {
      if (date === "2026-12-01") {
        return day(
          date,
          [
            occurrence({
              key: "fixed",
              classSlotId: "fixed",
              date,
              own: true,
              ownTypeLabel: "Fixa",
              noticeState: "can-notice",
              occupancy: { ownType: "FIXED", fixedCount: 5 },
            }),
          ],
          { ownCount: 1, eligibleOptionCount: 1 },
        );
      }
      if (date === "2026-12-02") {
        return day(
          date,
          [
            occurrence({
              key: "option",
              classSlotId: "option",
              date,
              makeupOption: {
                creditId: "credit-1",
                availableSpots: 4,
                capacity: 8,
              },
            }),
          ],
          { eligibleOptionCount: 2 },
        );
      }
      return day(date);
    });

    const html = renderFrame({ window: monthWindow, days });

    expect(html).toContain('data-calendar-state="loaded"');
    expect(html).toContain('data-calendar-view="mes"');
    expect(html).toContain('data-month-grid="true"');
    expect(html).toContain('data-month-list="true"');
    expect(html).toContain("1 agendada");
    expect(html).toContain('<span class="chip cl">1 agendada</span>');
    expect(html).toContain("2 turmas com vaga");
    expect(html).toContain("Grade do mês");
    expect(html).not.toContain("Avisar que não vou");
    expect(html).not.toContain("Cancelar reposição");
    expect(html).not.toContain(">Agendar</button>");
    expect(html.match(/<form\b/g) ?? []).toHaveLength(1);
    expect(html).not.toContain("<dialog");
    expect(html).not.toContain("Tentar de novo");
    expect(html).not.toContain('data-state="error"');
  });

  it("keeps loaded empty states visually and textually distinct from an error", () => {
    const emptyDia = renderFrame({ window: dayWindow, days: [] });
    const emptyMes = renderFrame({ window: monthWindow, days: [] });

    expect(emptyDia).toContain('data-calendar-state="loaded"');
    expect(emptyDia).toContain('data-state="empty"');
    expect(emptyDia).toContain("Nenhuma aula neste dia");
    expect(emptyDia).toContain(">Meu calendário</h1>");
    expect(emptyDia).not.toContain('data-state="error"');
    expect(emptyDia).not.toContain("Tentar de novo");
    expect(emptyDia).not.toContain("Não foi possível carregar o calendário");

    expect(emptyMes).toContain('data-calendar-state="loaded"');
    expect(emptyMes).toContain("Nenhuma aula neste mês");
    expect(emptyMes).toContain(">Meu calendário</h1>");
    expect(emptyMes).not.toContain('data-state="error"');
    expect(emptyMes).not.toContain("Tentar de novo");
    expect(emptyMes).not.toContain("Não foi possível carregar o calendário");
  });

  it("renders the distinct error with retry preserving view and data for every view", () => {
    const cases = [
      [dayWindow, "dia", "2026-12-24"],
      [weekWindow, "semana", "2026-12-24"],
      [monthWindow, "mes", "2026-12-15"],
    ] as const;

    for (const [window, view, date] of cases) {
      const html = renderFrame({ window });
      const normalized = normalizar(html);

      expect(html).toContain('data-calendar-state="error"');
      expect(html).toContain('data-state="error"');
      expect(html).toContain('role="alert"');
      expect(html).toContain("Não foi possível carregar o calendário");
      expect(html).toContain(
        "A leitura da agenda falhou. Tente de novo em instantes.",
      );
      expect(html).toContain("Tentar de novo");
      expect(normalized).toContain(
        `href="/aluno?view=${view}&data=${date}">Tentar de novo</a>`,
      );

      expect(html.match(/<h1\b/g) ?? []).toHaveLength(1);
      expect(html).toContain(">Meu calendário</h1>");
      expect(html).toContain(">Dia</a>");
      expect(html).toContain(">Semana</a>");
      expect(html).toContain(">Mês</a>");
      expect(html).toContain('aria-label="Período anterior"');
      expect(html).toContain('aria-label="Próximo período"');
      expect(html).toContain('aria-label="Data"');
      expect(html).toContain('action="/aluno"');

      expect(html).not.toContain("data-calendar-view=");
      expect(html).not.toContain("data-calendar-card=");
      expect(html).not.toContain("Nenhuma aula neste dia");
      expect(html).not.toContain("Nenhuma aula neste mês");
      expect(html).not.toContain('data-state="empty"');
      expect(html).not.toContain("Avisar que não vou");
      expect(html).not.toContain(">Agendar</button>");
      expect(html.match(/<form\b/g) ?? []).toHaveLength(1);
      expect(html).not.toContain("<dialog");
      expect(html).not.toContain("Error:");
      expect(html).not.toContain("stack");
      expect(html).not.toContain("DATABASE_URL");
    }
  });

  it("marks the active tab for each loaded view", () => {
    const cases = [
      [dayWindow, "dia"],
      [weekWindow, "semana"],
      [monthWindow, "mes"],
    ] as const;

    for (const [window, view] of cases) {
      const html = renderFrame({ window, days: [] });
      const tabs = html.match(
        /<a[^>]*href="\/aluno\?[^"]*"[^>]*>(Dia|Semana|Mês)<\/a>/g,
      ) ?? [];
      expect(tabs).toHaveLength(3);
      const active = tabs.filter((tab) => tab.includes('aria-current="page"'));
      expect(active).toHaveLength(1);
      expect(active[0]).toContain(
        `view=${view}&amp;data=`,
      );
    }
  });
});

describe("student calendar frame source", () => {
  it("delegates to sanitized views and never renders internal errors or mutations", () => {
    const source = readFileSync(
      "src/app/(aluno)/aluno/calendario/student-calendar-view.tsx",
      "utf8",
    );

    expect(source).toContain("StudentPage");
    expect(source).toContain("StudentCalendarNav");
    expect(source).toContain("CalendarDayView");
    expect(source).toContain("CalendarWeekView");
    expect(source).toContain("CalendarMonthView");
    expect(source).toContain("StatePanel");
    expect(source).toContain("buildStudentCalendarHref");
    expect(source).toContain('title="Não foi possível carregar o calendário"');
    expect(source).not.toContain("error.message");
    expect(source).not.toContain("console.error");
    expect(source).not.toContain("catch");
    expect(source).not.toContain("router.push");
    expect(source).not.toContain("window.location");
    expect(source).not.toContain("overflow-y");
    expect(source).not.toContain("transition");
    expect(source).not.toContain("getStudentCalendar");
    expect(source).not.toContain("upcoming");
    expect(source).not.toContain("history");
    expect(source).not.toContain("CALENDAR_HISTORY_LIMIT");
  });
});
