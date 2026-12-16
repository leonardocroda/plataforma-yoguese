import { readdirSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  AgendaOverview,
  type GradeOccurrence,
} from "../../../app/(admin)/grade/agenda-overview";
import { OccurrenceDetail } from "../../../app/(admin)/grade/occurrence-detail";

const occurrence: GradeOccurrence = {
  key: "slot-1|2026-12-01",
  classSlotId: "slot-1",
  classSessionId: "session-1",
  date: "2026-12-01",
  startTime: "19:00",
  endTime: "20:00",
  classTypeName: "Yoga Clássico",
  capacity: 8,
  sessionStatus: "AGENDADA",
  classBlocked: false,
  fixedCount: 2,
  makeupCount: 1,
  experimentalCount: 0,
  singleCount: 0,
  availableSpots: 5,
  fixedStudents: [],
  participants: [],
  notices: [],
  studioCancelled: 0,
  studioCredits: 0,
  started: false,
};

const days = [
  { date: "2026-12-01", occurrences: [occurrence] },
  { date: "2026-12-02", occurrences: [] },
];

describe("AgendaOverview", () => {
  it("lists day occurrences vertically with time, modality, status and ducks", () => {
    const html = renderToStaticMarkup(
      createElement(AgendaOverview, {
        days: [{ ...days[0], occurrences: [{ ...occurrence, sessionStatus: "BLOQUEADA" }] }],
        view: "dia",
        date: "2026-12-01",
      }),
    );

    expect(html).toContain('aria-label="Aulas do dia"');
    expect(html).toContain("flex flex-col gap-[10px]");
    expect(html).toContain("19h");
    expect(html).toContain("Clássico");
    expect(html).toContain("Bloqueada");
    expect(html).toContain("M9 5l7 7-7 7");
    expect(html).toContain('aria-label="5 vagas livres de 8"');
    expect(html).toContain(
      "/grade?view=dia&amp;data=2026-12-01&amp;ocorrencia=slot-1%7C2026-12-01",
    );
  });

  it("uses the real class capacity in the admin mini-grid", () => {
    const html = renderToStaticMarkup(
      createElement(AgendaOverview, {
        days: [{
          date: "2026-12-01",
          occurrences: [{ ...occurrence, capacity: 12, fixedCount: 10, makeupCount: 0, availableSpots: 2 }],
        }],
        view: "dia",
        date: "2026-12-01",
      }),
    );

    expect(html).toContain('aria-label="2 vagas livres de 12"');
    expect(html.match(/class="dot /g)).toHaveLength(12);
  });

  it("shows the avulsas count in the summary", () => {
    const html = renderToStaticMarkup(
      createElement(AgendaOverview, {
        days: [{
          date: "2026-12-01",
          occurrences: [{
            ...occurrence,
            fixedCount: 2,
            makeupCount: 0,
            experimentalCount: 0,
            singleCount: 2,
            availableSpots: 4,
          }],
        }],
        view: "dia",
        date: "2026-12-01",
      }),
    );

    expect(html).toContain("2 fixas · 2 avulsas");
    expect(html).not.toContain("4 vagas</span>");
    expect(html.match(/class="dot eu"/g)).toHaveLength(2);
    expect(html).toContain('aria-label="4 vagas livres de 8"');
  });

  it("uses a readable day selector below desktop and seven columns above it", () => {
    const html = renderToStaticMarkup(
      createElement(AgendaOverview, {
        days,
        view: "semana",
        date: "2026-12-01",
      }),
    );

    expect(html).toContain('aria-label="Escolha um dia da semana"');
    expect(html).toContain("lg:hidden");
    expect(html).toContain('aria-label="Grade da semana"');
    expect(html).toContain("hidden grid-cols-7 gap-2 lg:grid");
    expect(html).toContain("/grade?view=dia&amp;data=2026-12-02");
  });

  it("summarizes month days as links to Dia on mobile and a desktop grid", () => {
    const html = renderToStaticMarkup(
      createElement(AgendaOverview, {
        days: [
          { date: "2026-12-01", occurrences: [occurrence] },
          { date: "2026-12-02", occurrences: [] },
          { date: "2026-12-31", occurrences: [] },
        ],
        view: "mes",
        date: "2026-12-01",
      }),
    );

    expect(html).toContain('aria-label="Resumo do mês"');
    expect(html).toContain("01/12 · 1 aula");
    expect(html).toContain("/grade?view=dia&amp;data=2026-12-01");
    expect(html).toContain('aria-label="Grade do mês"');
    expect(html).toContain("hidden lg:block");
    expect(html).toContain("grid grid-cols-7");
  });

  it("keeps an empty day distinct from an error", () => {
    const html = renderToStaticMarkup(
      createElement(AgendaOverview, {
        days: [{ date: "2026-12-01", occurrences: [] }],
        view: "dia",
        date: "2026-12-01",
      }),
    );
    expect(html).toContain('data-state="empty"');
    expect(html).toContain("Nenhuma aula neste dia");
    expect(html).not.toContain("Tentar de novo");
  });
});

describe("agenda structure", () => {
  it("has no duplicate calendar view module", () => {
    const files = readdirSync("src/app/(admin)/grade");

    expect(files).not.toContain("calendar-views.tsx");
  });

  it("has no monolithic booking form module", () => {
    const files = readdirSync("src/app/(admin)/grade");

    expect(files).not.toContain("booking-forms.tsx");
  });
});

describe("OccurrenceDetail", () => {
  it("renders summary, ducks and participants before actions", () => {
    const html = renderToStaticMarkup(
      createElement(OccurrenceDetail, {
        occurrence: {
          ...occurrence,
          participants: [
            { id: "student-1", studentId: "student-1", name: "Ana", kind: "fixo", accessChannel: null },
          ],
        },
        view: "dia",
        date: "2026-12-01",
        actions: createElement("button", null, "Reservar"),
      }),
    );
    expect(html.indexOf("5 vagas livres de 8")).toBeLessThan(html.indexOf("Ana"));
    expect(html.indexOf("Ana")).toBeLessThan(html.indexOf("Reservar"));
    expect(html).toContain("/alunos/student-1?from=");
    expect(html).toContain(">Ana</a>");
    expect(html).toContain(">Fixa</span>");
  });

  it("keeps a past occurrence read-only with no action area", () => {
    const html = renderToStaticMarkup(
      createElement(OccurrenceDetail, {
        occurrence,
        view: "dia",
        date: "2026-12-01",
        readOnly: true,
        actions: createElement("button", null, "Reservar"),
      }),
    );
    expect(html).toContain("modo de leitura");
    expect(html).not.toContain("Reservar");
  });
});
