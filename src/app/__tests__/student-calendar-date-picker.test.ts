import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { StudentCalendarDatePicker } from "../(aluno)/aluno/calendario/student-calendar-date-picker";

// ALUV-12, ALUV-13, ALUV-15, ALUV-46, ALUV-47, ALUV-52: o seletor de data
// mantem a vista, usa GET para /aluno/calendario, tem alvo de 44px e mostra
// a data resolvida pelo servidor sem valor nao controlado defasado.

function render(
  view: "dia" | "semana" | "mes" = "semana",
  date = "2026-12-24",
  label = "24 dez",
): string {
  return renderToStaticMarkup(
    createElement(StudentCalendarDatePicker, {
      view,
      date,
      label,
    }),
  );
}

describe("student calendar date picker", () => {
  it("submits view and data to /aluno/calendario with the shared admin pattern", () => {
    const html = render("semana", "2026-12-24");

    expect(html).toContain('data-student-calendar-date-picker="true"');
    expect(html).toContain('method="get"');
    expect(html).toContain('action="/aluno/calendario"');
    expect(html).toContain('type="hidden"');
    expect(html).toContain('name="view"');
    expect(html).toContain('value="semana"');
    expect(html).toContain(">24 dez</span>");
    expect(html).toContain('type="date"');
    expect(html).toContain('name="data"');
    expect(html).toContain('aria-label="Data"');
    expect(html).toContain('value="2026-12-24"');
    expect(html).toContain("min-h-11");
    expect(html).toContain("min-w-[128px]");
    expect(html).toContain("sm:min-w-[154px]");
    expect(html).toContain("absolute inset-0 h-full w-full");
  });

  it("keeps every resolved view and date as the controlled selected value", () => {
    for (const [view, date, label] of [
      ["dia", "2026-12-25", "25 dez"],
      ["semana", "2026-12-28", "28 dez"],
      ["mes", "2027-01-31", "31 jan"],
    ] as const) {
      const html = render(view, date, label);

      expect(html).toContain(`name="view" value="${view}"`);
      expect(html).toContain(`name="data" value="${date}"`);
      expect(html).toContain(`>${label}</span>`);
    }
  });

  it("submits once on date change and never uses an uncontrolled stale default", () => {
    const source = readFileSync(
      "src/app/(aluno)/aluno/calendario/student-calendar-date-picker.tsx",
      "utf8",
    );

    expect(source).toContain('"use client"');
    expect(source).toContain("value={date}");
    expect(source).toContain("event.currentTarget.form?.requestSubmit()");
    expect(source).not.toContain("defaultValue");
    expect(source).not.toContain("useEffect");
    expect(source).not.toContain("useState");
    expect(source).not.toContain("overflow-y");
    expect(source).not.toContain("fetch(");
  });
});
