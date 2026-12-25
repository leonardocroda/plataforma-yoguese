import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { StudentCalendarNav } from "../(aluno)/aluno/calendario/student-calendar-nav";
import type { StudentCalendarWindow } from "../../modules/student-area/domain/calendar";

// ALUV-11 a ALUV-16, ALUV-44, ALUV-46 a ALUV-48: cabecalho e navegacao do
// calendario com abas ativas, Hoje, setas por vista, seletor de data e links
// canonicos que preservam view/data sem overflow horizontal nem scroll aninhado.

function render(window: StudentCalendarWindow, today = "2026-12-25"): string {
  return renderToStaticMarkup(
    createElement(StudentCalendarNav, { window, today }),
  );
}

function normalizar(html: string): string {
  return html.replace(/&amp;/g, "&");
}

function anchor(html: string, content: string): string {
  const decoded = normalizar(html);
  return (
    decoded.match(
      new RegExp(`<a[^>]*href="([^"]+)"[^>]*>${content}</a>`),
    )?.[0] ?? ""
  );
}

function anchorHref(html: string, content: string): string {
  return anchor(html, content).match(/href="([^"]+)"/)?.[1] ?? "";
}

describe("student calendar nav", () => {
  it("renders one Meu calendário h1 with the resolved period and Hoje", () => {
    const html = render({
      view: "semana",
      date: "2026-12-24",
      from: "2026-12-21",
      to: "2026-12-27",
    });

    expect(html.match(/<h1\b/g) ?? []).toHaveLength(1);
    expect(html).toContain(">Meu calendário</h1>");
    expect(html).toContain("21 a 27 de dezembro de 2026");
    expect(anchorHref(html, "Hoje")).toBe(
      "/aluno/calendario?view=semana&data=2026-12-25",
    );
    expect(html).toContain('aria-label="Navegação do calendário"');
    expect(html).toContain('aria-label="Visualização"');
  });

  it("renders all three tabs for the same date with only the active one marked", () => {
    const html = render({
      view: "dia",
      date: "2026-12-24",
      from: "2026-12-24",
      to: "2026-12-24",
    });

    expect(anchorHref(html, "Dia")).toBe(
      "/aluno/calendario?view=dia&data=2026-12-24",
    );
    expect(anchorHref(html, "Semana")).toBe(
      "/aluno/calendario?view=semana&data=2026-12-24",
    );
    expect(anchorHref(html, "Mês")).toBe(
      "/aluno/calendario?view=mes&data=2026-12-24",
    );
    expect(anchor(html, "Dia")).toContain('aria-current="page"');
    expect(anchor(html, "Semana")).not.toContain("aria-current");
    expect(anchor(html, "Mês")).not.toContain("aria-current");
    expect(html.match(/aria-current="page"/g) ?? []).toHaveLength(1);
  });

  it("shifts day, week and month periods including month-end clamping", () => {
    const day = render({
      view: "dia",
      date: "2026-12-24",
      from: "2026-12-24",
      to: "2026-12-24",
    });
    expect(normalizar(day)).toContain(
      'href="/aluno/calendario?view=dia&data=2026-12-23"',
    );
    expect(normalizar(day)).toContain(
      'href="/aluno/calendario?view=dia&data=2026-12-25"',
    );
    expect(day).toContain('aria-label="Período anterior"');
    expect(day).toContain('aria-label="Próximo período"');

    const week = render({
      view: "semana",
      date: "2026-12-24",
      from: "2026-12-21",
      to: "2026-12-27",
    });
    expect(normalizar(week)).toContain(
      'href="/aluno/calendario?view=semana&data=2026-12-17"',
    );
    expect(normalizar(week)).toContain(
      'href="/aluno/calendario?view=semana&data=2026-12-31"',
    );

    const month = render({
      view: "mes",
      date: "2026-01-31",
      from: "2026-01-01",
      to: "2026-01-31",
    });
    expect(normalizar(month)).toContain(
      'href="/aluno/calendario?view=mes&data=2025-12-31"',
    );
    expect(normalizar(month)).toContain(
      'href="/aluno/calendario?view=mes&data=2026-02-28"',
    );
    expect(month).toContain("Janeiro de 2026");
  });

  it("keeps the native date picker with the current view and date", () => {
    const html = render({
      view: "mes",
      date: "2026-12-24",
      from: "2026-12-01",
      to: "2026-12-31",
    });

    expect(html).toContain('action="/aluno/calendario"');
    expect(html).toContain('name="view" value="mes"');
    expect(html).toContain('name="data" value="2026-12-24"');
    expect(html).toContain('aria-label="Data"');
    expect(html).toContain(">24 dez</span>");
  });

  it("keeps 44px targets and avoids nested scroll or motion transitions", () => {
    const html = render({
      view: "semana",
      date: "2026-12-24",
      from: "2026-12-21",
      to: "2026-12-27",
    });
    const source = readFileSync(
      "src/app/(aluno)/aluno/calendario/student-calendar-nav.tsx",
      "utf8",
    );

    expect(html).toContain("min-h-11");
    expect(html).toContain("min-w-[66px]");
    expect(html).toContain("size-11");
    expect(source).not.toContain("overflow-y");
    expect(source).not.toContain("transition");
    expect(source).not.toContain("max-h-");
    expect(source).not.toContain("overflow-x-auto");
  });
});
