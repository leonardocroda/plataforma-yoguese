import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const pathnameMock = vi.hoisted(() => ({ current: "/aluno" }));

vi.mock("next/navigation", () => ({
  usePathname: () => pathnameMock.current,
}));

import {
  STUDENT_NAV,
  StudentShell,
  isStudentNavActive,
} from "../(aluno)/aluno/student-shell";

// ALU-24, ALU-30: a casca da area do aluno entrega os quatro destinos e a
// acao "Sair" ligada ao logout em todas as telas, com estado ativo via
// aria-current e sem overflow horizontal no mobile.

function anchors(html: string, href: string): string {
  return [...html.matchAll(new RegExp(`<a[^>]*href="${href}"[^>]*>`, "g"))]
    .map((match) => match[0])
    .join("\n");
}

function render(pathname: string, studentName = "Maria Silva"): string {
  pathnameMock.current = pathname;
  return renderToStaticMarkup(
    createElement(
      StudentShell,
      {
        studentName,
        logoutAction: async () => {},
      },
      createElement("p", null, "Conteúdo da tela"),
    ),
  );
}

describe("student shell", () => {
  it("renders navigation and the Sair action wired to logout", () => {
    const html = render("/aluno");
    const source = readFileSync(
      "src/app/(aluno)/aluno/student-shell.tsx",
      "utf8",
    );

    expect(STUDENT_NAV.map((item) => item.label)).toEqual([
      "Home",
      "Meu calendário",
      "Meus créditos",
      "Meu perfil",
    ]);
    expect(STUDENT_NAV.map((item) => item.href)).toEqual([
      "/aluno",
      "/aluno/calendario",
      "/aluno/creditos",
      "/aluno/perfil",
    ]);

    for (const item of STUDENT_NAV) {
      expect(html).toContain(`href="${item.href}"`);
      expect(html).toContain(item.label);
    }

    expect(html).toContain("<header");
    expect(html).toContain("<main");
    expect(html).toContain("Conteúdo da tela");
    expect(html).toContain(">Sair</button>");
    expect(html).toContain("Maria Silva");
    expect(source).toContain("action={logoutAction}");
    expect(source).toContain("logoutAction");
  });

  it("marks the active destination with aria-current along child routes", () => {
    expect(isStudentNavActive("/aluno", "/aluno")).toBe(true);
    expect(isStudentNavActive("/aluno/calendario", "/aluno")).toBe(false);
    expect(isStudentNavActive("/aluno/calendario", "/aluno/calendario")).toBe(
      true,
    );
    expect(isStudentNavActive("/aluno/creditos/abc", "/aluno/creditos")).toBe(
      true,
    );
    expect(isStudentNavActive("/aluno/perfil", "/aluno/perfil")).toBe(true);
    expect(isStudentNavActive("/aluno/perfil", "/aluno/creditos")).toBe(false);
    expect(isStudentNavActive("/", "/aluno")).toBe(false);

    const home = render("/aluno");
    expect(home.match(/aria-current="page"/g)).toHaveLength(2);
    expect(anchors(home, "/aluno")).toContain('aria-current="page"');
    expect(anchors(home, "/aluno/calendario")).not.toContain("aria-current");

    const calendar = render("/aluno/calendario");
    expect(calendar.match(/aria-current="page"/g)).toHaveLength(2);
    expect(anchors(calendar, "/aluno/calendario")).toContain(
      'aria-current="page"',
    );
    expect(anchors(calendar, "/aluno")).not.toContain("aria-current");
  });

  it("keeps a responsive top navigation and mobile bottom bar", () => {
    const html = render("/aluno");

    expect(html).toContain('aria-label="Navegação do aluno"');
    expect(html).toContain('aria-label="Navegação inferior do aluno"');
    expect(html).toContain("hidden min-w-0 flex-1 lg:block");
    expect(html).toContain("grid-cols-4");
    expect(html).toContain("lg:hidden");
    expect(html).toContain("min-w-0");
    expect(html).toContain("overflow-x-clip");
  });

  it("keeps the shell copy free of forbidden terms", () => {
    pathnameMock.current = "/aluno";
    const html = render("/aluno");
    const visible = html
      .replace(/<script[\s\S]*?<\/script>/g, " ")
      .replace(/<[^>]*>/g, " ");

    expect(visible).not.toMatch(/\b(slot|booking|submit|enviar|ok)\b/i);
    expect(visible).not.toMatch(/sess(ã|a)o/i);
    expect(visible).not.toMatch(/agendamento recorrente/i);
    expect(visible).not.toMatch(/aluna/i);
  });
});
