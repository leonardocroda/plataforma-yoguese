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
import { CalendarMonthView } from "../(aluno)/aluno/calendario/student-calendar-month";
import { CalendarWeekView } from "../(aluno)/aluno/calendario/student-calendar-week";
import type {
  StudentCalendarDay,
  StudentCalendarOccurrence,
  StudentCalendarWindow,
} from "../../modules/student-area/domain/calendar";

// ALUC-13, ALUC-18, ALUC-19, ALUC-23, ALUC-32, ALUC-40: a vista Dia mostra
// a agenda completa do estudio ordenada, com cards que sao links brancos de
// selecao sem controles de acao, estado vazio claro e sem lista de agendamento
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

function cards(html: string): string[] {
  return (
    html.match(
      /<a\b[^>]*data-calendar-card="(?:day|week)"[^>]*>[\s\S]*?<\/a>/g,
    ) ?? []
  );
}

function cardFor(html: string, className: string): string {
  const card = cards(html).find((anchor) => anchor.includes(className));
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
    expect(
      html.match(/<a\b[^>]*data-calendar-card="day"/g) ?? [],
    ).toHaveLength(3);
    for (const key of ["a-key", "b-key", "z-key"]) {
      expect(html).toContain(
        `href="/aluno?view=dia&amp;data=2026-12-24&amp;ocorrencia=${key}"`,
      );
    }
  });

  it("renders day cards as selection links with no action controls or separate booking list", () => {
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
          ownTypeLabel: "Reposição",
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

    const anchors = cards(html);
    expect(anchors).toHaveLength(4);
    for (const key of [
      "fixed-notice",
      "makeup-cancel",
      "bookable",
      "ineligible",
    ]) {
      expect(html).toContain(
        `href="/aluno?view=dia&amp;data=2026-12-24&amp;ocorrencia=${key}"`,
      );
    }
    for (const card of anchors) {
      expect(card).not.toContain("<button");
      expect(card).not.toContain("<form");
      expect(card).not.toContain("<dialog");
      expect(card).not.toContain("data-panel-actions");
      expect(card).not.toContain("Avisar que não vou");
      expect(card).not.toContain("Aviso registrado");
      expect(card).not.toContain("Cancelar reposição");
      expect(card).not.toContain(">Agendar</button>");
      expect(card).not.toContain("Manter aula");
      expect(card).not.toContain("Confirmar agendamento");
    }
    expect(cardFor(html, "Yoga Fixo")).toContain("Fixa · Quinta, 24 de dezembro");
    expect(cardFor(html, "Yoga Extra")).toContain("Reposição");

    expect(html.match(/<section\b/g) ?? []).toHaveLength(1);
    expect(html).not.toContain("Aulas disponíveis para agendar");
    expect(html).not.toContain('data-testid="makeup-option"');
    expect(html).not.toMatch(/Próximas aulas|Histórico/);
    expect(html).not.toContain("<form");
    expect(html).not.toContain("<dialog");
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
    expect(html).not.toContain("Cancelar reposição");
  });
});

describe("student calendar day source", () => {
  it("delegates card links and never pushes a different URL", () => {
    const source = readFileSync(
      "src/app/(aluno)/aluno/calendario/student-calendar-day.tsx",
      "utf8",
    );

    expect(source).toContain("StudentCalendarCard");
    expect(source).toContain('variant="day"');
    expect(source).toContain('view="dia"');
    expect(source).toContain("date={day.date}");
    expect(source).toContain("selected={occurrence.key === selectedKey}");
    expect(source).toContain("StatePanel");
    expect(source).toContain("a.startTime.localeCompare(b.startTime)");
    expect(source).not.toContain("router.push");
    expect(source).not.toContain("window.location");
    expect(source).not.toContain("NoticeAction");
    expect(source).not.toContain("CancelMakeupAction");
    expect(source).not.toContain("MakeupBookingAction");
    expect(source).not.toContain("ConfirmDialog");
    expect(source).not.toContain("overflow-y");
  });
});

const weekWindow: StudentCalendarWindow = {
  view: "semana",
  date: "2026-12-24",
  from: "2026-12-21",
  to: "2026-12-27",
};

const WEEK_DATES = [
  "2026-12-21",
  "2026-12-22",
  "2026-12-23",
  "2026-12-24",
  "2026-12-25",
  "2026-12-26",
  "2026-12-27",
] as const;

function weekDay(
  date: string,
  occurrences: StudentCalendarOccurrence[] = [],
  overrides: Partial<StudentCalendarDay> = {},
): StudentCalendarDay {
  return {
    date,
    occurrences,
    ownCount: occurrences.filter((occ) => occ.own).length,
    eligibleOptionCount: occurrences.filter((occ) => occ.makeupOption).length,
    ...overrides,
  };
}

function renderWeek(days: StudentCalendarDay[], window = weekWindow): string {
  return renderToStaticMarkup(
    createElement(CalendarWeekView, { window, days }),
  );
}

function normalizar(html: string): string {
  return html.replace(/&amp;/g, "&");
}

function sectionWithAttr(html: string, attr: string): string {
  const match = html.match(
    new RegExp(`<section[^>]*${attr}[^>]*>[\\s\\S]*?</section>`),
  );
  expect(match, `seção ausente: ${attr}`).not.toBeNull();
  return match![0];
}

function pickerDays(html: string): Map<string, string> {
  const chooser = sectionWithAttr(html, 'data-week-picker="true"');
  const result = new Map<string, string>();
  const pattern =
    /<a[^>]*data-week-picker-day="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  for (const match of chooser.matchAll(pattern)) {
    result.set(match[1], match[2]);
  }
  return result;
}

describe("student calendar week view", () => {
  it("renders seven desktop columns from Monday to Sunday with Dia links and full studio cards", () => {
    const ownMonday = occurrence({
      key: "mon-own",
      classSlotId: "mon-own",
      date: "2026-12-21",
      startTime: "08:00:00",
      classTypeName: "Yoga Segunda",
      own: true,
      ownTypeLabel: "Fixa",
      noticeState: "can-notice",
      occupancy: { ownType: "FIXED", fixedCount: 5 },
    });
    const bookableMonday = occurrence({
      key: "mon-opt",
      classSlotId: "mon-opt",
      date: "2026-12-21",
      startTime: "18:00:00",
      classTypeName: "Yoga Vaga Segunda",
      makeupOption: {
        creditId: "credit-1",
        availableSpots: 4,
        capacity: 8,
      },
    });
    const tuesdayA = occurrence({
      key: "tue-b",
      classSlotId: "tue-b",
      date: "2026-12-22",
      startTime: "09:00:00",
      classTypeName: "Yoga Terça B",
      makeupOption: {
        creditId: "credit-2",
        availableSpots: 3,
        capacity: 8,
      },
    });
    const tuesdayB = occurrence({
      key: "tue-a",
      classSlotId: "tue-a",
      date: "2026-12-22",
      startTime: "09:00:00",
      classTypeName: "Yoga Terça A",
      own: true,
      ownTypeLabel: "Reposição",
      cancelMakeupBookingId: "booking-1",
      occupancy: { ownType: "MAKEUP", makeupCount: 1 },
      makeupOption: {
        creditId: "credit-3",
        availableSpots: 2,
        capacity: 8,
      },
    });
    const days = [
      weekDay("2026-12-21", [ownMonday, bookableMonday]),
      weekDay("2026-12-22", [tuesdayA, tuesdayB]),
      weekDay("2026-12-23", []),
      weekDay("2026-12-24", []),
      weekDay("2026-12-25", []),
      weekDay("2026-12-26", []),
      weekDay("2026-12-27", []),
    ];

    const html = renderWeek(days);
    const grid = sectionWithAttr(html, 'data-week-grid="true"');
    const normalized = normalizar(html);

    expect(html).toContain('data-calendar-view="semana"');
    expect(grid).toContain("hidden min-w-0 grid-cols-7 gap-2 lg:grid");
    expect(grid.match(/data-week-day="/g) ?? []).toHaveLength(7);
    expect(normalized.match(/data-week-picker-day="/g) ?? []).toHaveLength(7);

    const labels = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
    WEEK_DATES.forEach((date, index) => {
      expect(normalized).toContain(
        `/aluno?view=dia&data=${date}`,
      );
      const column = grid.match(
        new RegExp(`data-week-day="${date}"[\\s\\S]*?(?=<div[^>]*data-week-day=|$)`),
      )?.[0];
      expect(column, `coluna ausente: ${date}`).toBeDefined();
      expect(column!).toContain(labels[index]);
      expect(column!).toContain(
        `${date.slice(8, 10)}/${date.slice(5, 7)}`,
      );
    });

    expect(
      normalized.match(
        /<a[^>]*href="\/aluno\?view=dia&data=2026-12-21"/g,
      ) ?? [],
    ).toHaveLength(2);

    expect(grid).toContain("1 turma com vaga");
    expect(grid).toContain("2 turmas com vaga");
    expect(grid.match(/data-calendar-card="week"/g) ?? []).toHaveLength(4);
    expect(grid.match(/<a\b[^>]*data-calendar-card="week"/g) ?? []).toHaveLength(
      4,
    );
    expect(normalized).toContain(
      'href="/aluno?view=semana&data=2026-12-24&ocorrencia=mon-own"',
    );
    expect(normalized).toContain(
      'href="/aluno?view=semana&data=2026-12-24&ocorrencia=tue-b"',
    );
    expect(grid).toContain("08h");
    expect(grid).toContain("Yoga Segunda");
    expect(grid).toContain("Fixa");
    expect(grid).toContain("Reposição");
    expect(grid).toContain("Agendada");
    expect(grid).toContain("border-[var(--linha)] bg-[var(--pena)]");
    expect(grid).not.toContain("bg-[var(--pessego)]");
    expect(grid).toContain('aria-label="4 vagas livres de 8"');
    expect(grid).toContain('aria-label="3 vagas livres de 8"');

    expect(grid).toContain("Yoga Terça A");
    expect(grid.indexOf("Yoga Terça A")).toBeLessThan(
      grid.indexOf("Yoga Terça B"),
    );
  });

  it("renders the mobile chooser with all seven days, total count, own indicator and availability", () => {
    const ownMonday = occurrence({
      key: "mon-own",
      classSlotId: "mon-own",
      date: "2026-12-21",
      own: true,
      ownTypeLabel: "Fixa",
      occupancy: { ownType: "FIXED", fixedCount: 5 },
    });
    const bookableMonday = occurrence({
      key: "mon-opt",
      classSlotId: "mon-opt",
      date: "2026-12-21",
      makeupOption: {
        creditId: "credit-1",
        availableSpots: 4,
        capacity: 8,
      },
    });
    const tuesdayOwn = occurrence({
      key: "tue-1",
      classSlotId: "tue-1",
      date: "2026-12-22",
      own: true,
      ownTypeLabel: "Fixa",
      occupancy: { ownType: "FIXED", fixedCount: 5 },
    });
    const tuesdayMakeup = occurrence({
      key: "tue-2",
      classSlotId: "tue-2",
      date: "2026-12-22",
      own: true,
      ownTypeLabel: "Reposição",
      occupancy: { ownType: "MAKEUP", makeupCount: 1 },
    });

    const days = [
      weekDay("2026-12-21", [ownMonday, bookableMonday]),
      weekDay("2026-12-22", [tuesdayOwn, tuesdayMakeup]),
      weekDay("2026-12-23", []),
      weekDay("2026-12-24", []),
      weekDay("2026-12-25", []),
      weekDay("2026-12-26", []),
      weekDay("2026-12-27", []),
    ];

    const html = renderWeek(days);
    const chooser = sectionWithAttr(html, 'data-week-picker="true"');
    const picker = pickerDays(html);

    expect(chooser).toContain("lg:hidden");
    expect(chooser).toContain('aria-label="Escolha um dia da semana"');
    expect(picker.size).toBe(7);

    const monday = picker.get("2026-12-21") ?? "";
    expect(monday).toContain("Seg · 21/12");
    expect(monday).toContain("2 aulas");
    expect(monday).toContain("1 agendada");
    expect(monday).toContain('<span class="chip cl">1 agendada</span>');
    expect(monday).toContain("1 turma com vaga");
    expect(monday).toContain("Abrir dia");

    const tuesdayHtml = picker.get("2026-12-22") ?? "";
    expect(tuesdayHtml).toContain("Ter · 22/12");
    expect(tuesdayHtml).toContain("2 aulas");
    expect(tuesdayHtml).toContain("2 agendadas");
    expect(tuesdayHtml).toContain('<span class="chip cl">2 agendadas</span>');
    expect(tuesdayHtml).not.toContain("turma com vaga");

    const wednesday = picker.get("2026-12-23") ?? "";
    expect(wednesday).toContain("Qua · 23/12");
    expect(wednesday).toContain("0 aulas");
    expect(wednesday).not.toContain("agendada");
    expect(wednesday).not.toContain("turma com vaga");

    expect(chooser).not.toContain("data-calendar-card");
    expect(chooser).not.toContain("Yoga Segunda");
    expect(chooser).toContain("Abrir dia");
  });

  it("renders Week cards as selection links with no action controls even when actions would be eligible", () => {
    const days = WEEK_DATES.map((date, index) =>
      weekDay(
        date,
        index === 0
          ? [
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
                key: "registered",
                classSlotId: "registered",
                date,
                own: true,
                ownTypeLabel: "Fixa",
                noticeState: "registered",
                notice: {
                  status: "CANCELADA",
                  message:
                    "Aviso registrado. Você ganhou 1 crédito de reposição.",
                },
                occupancy: { ownType: "FIXED", fixedCount: 5 },
              }),
              occurrence({
                key: "cancel",
                classSlotId: "cancel",
                date,
                own: true,
                ownTypeLabel: "Reposição",
                cancelMakeupBookingId: "booking-1",
                occupancy: { ownType: "MAKEUP", makeupCount: 1 },
              }),
              occurrence({
                key: "book",
                classSlotId: "book",
                date,
                makeupOption: {
                  creditId: "credit-1",
                  availableSpots: 4,
                  capacity: 8,
                },
              }),
            ]
          : [],
      ),
    );

    const html = renderWeek(days);

    expect(html.match(/<a\b[^>]*data-calendar-card="week"/g) ?? []).toHaveLength(
      4,
    );
    for (const key of ["fixed", "registered", "cancel", "book"]) {
      expect(html).toContain(
        `href="/aluno?view=semana&amp;data=2026-12-24&amp;ocorrencia=${key}"`,
      );
    }
    expect(html).not.toContain("<button");
    expect(html).not.toContain("data-panel-actions");
    expect(html).not.toContain("Avisar que não vou");
    expect(html).not.toContain("Aviso registrado");
    expect(html).not.toContain("Cancelar reposição");
    expect(html).not.toContain(">Agendar</button>");
    expect(html).not.toContain("<form");
    expect(html).not.toContain("<dialog");
    expect(html).not.toContain("Confirmar agendamento");
  });
});

describe("student calendar week source", () => {
  it("uses only pure links and indicators with no nested scroll or mutation", () => {
    const source = readFileSync(
      "src/app/(aluno)/aluno/calendario/student-calendar-week.tsx",
      "utf8",
    );

    expect(source).toContain("StudentCalendarCard");
    expect(source).toContain('variant="week"');
    expect(source).toContain('view="semana"');
    expect(source).toContain("date={window.date}");
    expect(source).toContain("buildStudentCalendarHref");
    expect(source).toContain("formatAvailabilityIndicator");
    expect(source).toContain("formatOwnClassIndicator");
    expect(source).toContain("formatStudioClassCount");
    expect(source).toContain("MONTH_WEEKDAY_LABELS");
    expect(source).toContain("lg:grid");
    expect(source).toContain("lg:hidden");
    expect(source).not.toContain("overflow-y");
    expect(source).not.toContain("overflow-x-auto");
    expect(source).not.toContain("transition");
    expect(source).not.toContain("router.push");
    expect(source).not.toContain("window.location");
    expect(source).not.toContain("NoticeAction");
    expect(source).not.toContain("CancelMakeupAction");
    expect(source).not.toContain("MakeupBookingAction");
  });
});

const monthWindow: StudentCalendarWindow = {
  view: "mes",
  date: "2026-12-15",
  from: "2026-12-01",
  to: "2026-12-31",
};

const DECEMBER_DATES = Array.from(
  { length: 31 },
  (_, index) => `2026-12-${String(index + 1).padStart(2, "0")}`,
);

function renderMonth(
  days: StudentCalendarDay[],
  window = monthWindow,
): string {
  return renderToStaticMarkup(
    createElement(CalendarMonthView, { window, days }),
  );
}

function monthlyDays(
  overrides: Map<string, Partial<StudentCalendarDay>> = new Map(),
): StudentCalendarDay[] {
  return DECEMBER_DATES.map((date) =>
    weekDay(date, [], overrides.get(date)),
  );
}

function monthList(html: string): string {
  const match = html.match(
    /<div[^>]*data-month-list="true"[^>]*>[\s\S]*?<\/div>\s*(?=<section)/,
  );
  expect(match, "lista mobile ausente").not.toBeNull();
  return match![0];
}

function monthCell(
  html: string,
  date: string,
): { tag: string; markup: string } {
  const match = html.match(
    new RegExp(
      `<(a|div)\\b[^>]*data-month-cell="${date}"[^>]*>[\\s\\S]*?<\\/\\1>`,
    ),
  );
  expect(match, `célula ausente: ${date}`).not.toBeNull();
  return { tag: match![1], markup: match![0] };
}

function monthFixture(): StudentCalendarDay[] {
  const ownNotice = occurrence({
    key: "dec1-own",
    classSlotId: "dec1-own",
    date: "2026-12-01",
    own: true,
    ownTypeLabel: "Fixa",
    noticeState: "can-notice",
    occupancy: { ownType: "FIXED", fixedCount: 5 },
  });
  const twoNonOwn = [
    occurrence({
      key: "dec2-a",
      classSlotId: "dec2-a",
      date: "2026-12-02",
      classTypeName: "Yoga Quarta A",
    }),
    occurrence({
      key: "dec2-b",
      classSlotId: "dec2-b",
      date: "2026-12-02",
      classTypeName: "Yoga Quarta B",
    }),
  ];
  const ownTwo = [
    occurrence({
      key: "dec4-a",
      classSlotId: "dec4-a",
      date: "2026-12-04",
      own: true,
      ownTypeLabel: "Fixa",
      occupancy: { ownType: "FIXED", fixedCount: 5 },
    }),
    occurrence({
      key: "dec4-b",
      classSlotId: "dec4-b",
      date: "2026-12-04",
      own: true,
      ownTypeLabel: "Reposição",
      cancelMakeupBookingId: "booking-4",
      occupancy: { ownType: "MAKEUP", makeupCount: 1 },
    }),
  ];

  return monthlyDays(
    new Map<string, Partial<StudentCalendarDay>>([
      [
        "2026-12-01",
        {
          occurrences: [ownNotice],
          ownCount: 1,
          eligibleOptionCount: 1,
        },
      ],
      [
        "2026-12-02",
        {
          occurrences: twoNonOwn,
          ownCount: 0,
          eligibleOptionCount: 2,
        },
      ],
      [
        "2026-12-04",
        {
          occurrences: ownTwo,
          ownCount: 2,
          eligibleOptionCount: 0,
        },
      ],
      [
        "2026-12-05",
        {
          occurrences: [],
          ownCount: 0,
          eligibleOptionCount: 1,
        },
      ],
    ]),
  );
}

describe("student calendar month view", () => {
  it("renders a week-aligned Monday-Sunday desktop grid with in-month links and muted non-navigable outside cells", () => {
    const html = renderMonth(monthFixture());
    const grid = sectionWithAttr(html, 'data-month-grid="true"');
    const normalizedGrid = normalizar(grid);

    expect(html).toContain('data-calendar-view="mes"');
    expect(grid).toContain("hidden min-w-0 lg:block");
    expect(grid).toContain("grid grid-cols-7 gap-2");
    expect(grid.match(/<h2\b/g) ?? []).toHaveLength(7);
    for (const label of ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]) {
      expect(grid).toContain(`>${label}</h2>`);
    }

    expect(grid.match(/data-month-cell="/g) ?? []).toHaveLength(35);
    expect(grid.match(/<a\b[^>]*data-month-cell="/g) ?? []).toHaveLength(31);
    expect(grid.match(/data-month-outside="true"/g) ?? []).toHaveLength(4);

    for (const date of DECEMBER_DATES) {
      expect(normalizedGrid).toContain(
        `href="/aluno?view=dia&data=${date}"`,
      );
    }
    for (const outside of [
      "2026-11-30",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
    ]) {
      const cell = monthCell(grid, outside);
      expect(cell.tag).toBe("div");
      expect(cell.markup).toContain('data-month-outside="true"');
      expect(cell.markup).toContain('aria-hidden="true"');
      expect(cell.markup).toContain("bg-[var(--papel-2)]");
      expect(cell.markup).toContain("text-[color:var(--cinza)]");
      expect(cell.markup).not.toContain("<a");
      expect(cell.markup).not.toContain("href=");
      expect(normalizedGrid).not.toContain(
        `view=dia&data=${outside}`,
      );
    }

    const dec1 = monthCell(grid, "2026-12-01");
    expect(dec1.tag).toBe("a");
    expect(dec1.markup).toContain("1 aula");
    expect(dec1.markup).toContain("1 agendada");
    expect(dec1.markup).toContain('<span class="chip cl">1 agendada</span>');
    expect(dec1.markup).toContain("1 turma com vaga");
    expect(dec1.markup).toContain(
      'aria-label="Terça, 1 de dezembro, 1 aula, 1 agendada, 1 turma com vaga"',
    );

    const dec2 = monthCell(grid, "2026-12-02");
    expect(dec2.tag).toBe("a");
    expect(dec2.markup).toContain("2 aulas");
    expect(dec2.markup).toContain("2 turmas com vaga");
    expect(dec2.markup).not.toContain("agendada");

    const dec3 = monthCell(grid, "2026-12-03");
    expect(dec3.tag).toBe("a");
    expect(dec3.markup).toContain("0 aulas");
    expect(dec3.markup).not.toContain("agendada");
    expect(dec3.markup).not.toContain("turma com vaga");

    const dec4 = monthCell(grid, "2026-12-04");
    expect(dec4.markup).toContain("2 aulas");
    expect(dec4.markup).toContain("2 agendadas");
    expect(dec4.markup).toContain('<span class="chip cl">2 agendadas</span>');
    expect(dec4.markup).not.toContain("turma com vaga");

    const dec5 = monthCell(grid, "2026-12-05");
    expect(dec5.markup).toContain("0 aulas");
    expect(dec5.markup).toContain("1 turma com vaga");
    expect(dec5.markup).not.toContain("agendada");
  });

  it("lists only qualifying days below 1024px with date, counts, indicators and Dia links", () => {
    const html = renderMonth(monthFixture());
    const list = monthList(html);
    const normalizedList = normalizar(list);
    const rows = new Map<string, string>();
    const pattern =
      /<a[^>]*data-month-list-day="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
    for (const match of list.matchAll(pattern)) {
      rows.set(match[1], match[0]);
    }

    expect(list).toContain("lg:hidden");
    expect([...rows.keys()]).toEqual([
      "2026-12-01",
      "2026-12-02",
      "2026-12-04",
      "2026-12-05",
    ]);
    expect([...rows.keys()]).not.toContain("2026-12-03");

    for (const date of rows.keys()) {
      expect(normalizedList).toContain(
        `href="/aluno?view=dia&data=${date}"`,
      );
    }

    const dec1 = rows.get("2026-12-01") ?? "";
    expect(dec1).toContain("Terça · 01/12");
    expect(dec1).toContain("1 aula");
    expect(dec1).toContain("1 agendada");
    expect(dec1).toContain('<span class="chip cl">1 agendada</span>');
    expect(dec1).toContain("1 turma com vaga");
    expect(dec1).toContain("Abrir dia");

    const dec2 = rows.get("2026-12-02") ?? "";
    expect(dec2).toContain("Quarta · 02/12");
    expect(dec2).toContain("2 aulas");
    expect(dec2).toContain("2 turmas com vaga");
    expect(dec2).not.toContain("agendada");

    const dec4 = rows.get("2026-12-04") ?? "";
    expect(dec4).toContain("Sexta · 04/12");
    expect(dec4).toContain("2 aulas");
    expect(dec4).toContain("2 agendadas");
    expect(dec4).toContain('<span class="chip cl">2 agendadas</span>');
    expect(dec4).not.toContain("turma com vaga");

    const dec5 = rows.get("2026-12-05") ?? "";
    expect(dec5).toContain("Sábado · 05/12");
    expect(dec5).toContain("0 aulas");
    expect(dec5).toContain("1 turma com vaga");
    expect(dec5).not.toContain("agendada");

    expect(html).not.toContain("Avisar que não vou");
    expect(html).not.toContain("Aviso registrado");
    expect(html).not.toContain("Cancelar reposição");
    expect(html).not.toContain(">Agendar</button>");
    expect(html).not.toContain("<form");
    expect(html).not.toContain("<dialog");
  });

  it("shows the clear empty month state on mobile while the desktop grid stays navigable", () => {
    const html = renderMonth(monthlyDays());
    const list = monthList(html);
    const grid = sectionWithAttr(html, 'data-month-grid="true"');

    expect(list).toContain('data-state="empty"');
    expect(list).toContain("Nenhuma aula neste mês");
    expect(list).toContain(
      "Navegue para outro mês ou escolha uma data no seletor.",
    );
    expect(list).not.toContain("data-month-list-day");
    expect(list).not.toContain("Abrir dia");
    expect(grid.match(/<a\b[^>]*data-month-cell="/g) ?? []).toHaveLength(31);
    expect(html).not.toContain("Avisar que não vou");
    expect(html).not.toContain("Cancelar reposição");
    expect(html).not.toContain(">Agendar</button>");
    expect(html).not.toContain("<form");
  });
});

describe("student calendar month source", () => {
  it("uses pure month helpers and indicators with no actions or nested scroll", () => {
    const source = readFileSync(
      "src/app/(aluno)/aluno/calendario/student-calendar-month.tsx",
      "utf8",
    );

    expect(source).toContain("monthGridDates");
    expect(source).toContain("MONTH_WEEKDAY_LABELS");
    expect(source).toContain("weekdayOf");
    expect(source).toContain("buildStudentCalendarHref");
    expect(source).toContain("formatAvailabilityIndicator");
    expect(source).toContain("formatOwnClassIndicator");
    expect(source).toContain("formatStudioClassCount");
    expect(source).toContain("StatePanel");
    expect(source).toContain("lg:block");
    expect(source).toContain("grid-cols-7");
    expect(source).toContain("lg:hidden");
    expect(source).not.toContain("overflow-y");
    expect(source).not.toContain("overflow-x-auto");
    expect(source).not.toContain("transition");
    expect(source).not.toContain("router.push");
    expect(source).not.toContain("window.location");
    expect(source).not.toContain("NoticeAction");
    expect(source).not.toContain("CancelMakeupAction");
    expect(source).not.toContain("MakeupBookingAction");
    expect(source).not.toContain("StudentCalendarCard");
  });
});
