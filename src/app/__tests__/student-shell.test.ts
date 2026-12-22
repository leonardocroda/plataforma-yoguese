import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const pathnameMock = vi.hoisted(() => ({ current: "/aluno" }));

const redirectMock = vi.hoisted(() =>
  vi.fn((destination: string) => {
    throw new Error(`NEXT_REDIRECT:${destination}`);
  }),
);

const accessMock = vi.hoisted(() => ({
  resolveStudentAreaAccess: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => pathnameMock.current,
  redirect: redirectMock,
}));
vi.mock("../../db", () => ({ db: {} }));
vi.mock("../../modules/student-area/services/session", () => accessMock);

import StudentLayout from "../(aluno)/aluno/layout";
import StudentLoading from "../(aluno)/aluno/loading";
import {
  STUDENT_NAV,
  StudentShell,
  isStudentNavActive,
} from "../(aluno)/aluno/student-shell";

// ALU-24, ALU-30: a casca da area do aluno entrega os quatro destinos e a
// acao "Sair" ligada ao logout em todas as telas, com estado ativo via
// aria-current e sem overflow horizontal no mobile.
// ALU-09, ALU-22, ALU-23, ALU-26: o layout guardado cobre os cinco estados
// de acesso antes de renderizar qualquer dado de aluno.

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

function layoutElement() {
  return StudentLayout({
    children: createElement("p", null, "Conteúdo do aluno"),
  });
}

async function redirectOf(run: Promise<unknown>): Promise<string> {
  const error = await run.then(
    () => null,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(Error);
  return (error as Error).message;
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

  describe("student layout", () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("sends a pending student from the student layout to /nova-senha", async () => {
      accessMock.resolveStudentAreaAccess.mockResolvedValueOnce({
        kind: "password-change",
        userId: "user-1",
      });

      const message = await redirectOf(layoutElement());

      expect(message).toContain("/nova-senha");
      expect(redirectMock).toHaveBeenCalledWith("/nova-senha");
      expect(accessMock.resolveStudentAreaAccess).toHaveBeenCalledTimes(1);
    });

    it("sends anonymous visitors from the student layout to /login without student data", async () => {
      accessMock.resolveStudentAreaAccess.mockResolvedValueOnce({
        kind: "no-session",
      });

      const message = await redirectOf(layoutElement());

      expect(message).toContain("/login");
      expect(redirectMock).toHaveBeenCalledWith("/login");
      expect(message).not.toContain("Maria");
    });

    it("sends an ADMIN session from the student layout to /grade without student data", async () => {
      accessMock.resolveStudentAreaAccess.mockResolvedValueOnce({
        kind: "admin",
      });

      const message = await redirectOf(layoutElement());

      expect(message).toContain("/grade");
      expect(redirectMock).toHaveBeenCalledWith("/grade");
      expect(message).not.toContain("Maria");
    });

    it("shows the denied state and Sair for an ALUNO without a linked student", async () => {
      accessMock.resolveStudentAreaAccess.mockResolvedValueOnce({
        kind: "no-student",
      });
      const source = readFileSync(
        "src/app/(aluno)/aluno/layout.tsx",
        "utf8",
      );

      const html = renderToStaticMarkup(await layoutElement());

      expect(redirectMock).not.toHaveBeenCalled();
      expect(html).toContain("Acesso indisponível");
      expect(html).toContain(">Sair</button>");
      expect(html).not.toContain("Conteúdo do aluno");
      expect(html).not.toContain("Meu perfil");
      expect(source).toContain("action={logoutAction}");
    });

    it("renders the StudentShell with the linked student name and content", async () => {
      accessMock.resolveStudentAreaAccess.mockResolvedValueOnce({
        kind: "student",
        actor: {
          userId: "user-1",
          studentId: "student-1",
          name: "Maria Silva",
          email: "maria@teste.com",
        },
      });

      const html = renderToStaticMarkup(await layoutElement());

      expect(redirectMock).not.toHaveBeenCalled();
      expect(html).toContain("Maria Silva");
      expect(html).toContain("Conteúdo do aluno");
      expect(html).toContain("Meu calendário");
      expect(html).toContain(">Sair</button>");
    });
  });

  it("renders the loading text Respirando fundo…", () => {
    const html = renderToStaticMarkup(createElement(StudentLoading));
    const visible = html.replace(/<[^>]*>/g, " ").trim();

    expect(visible).toBe("Respirando fundo…");
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("overflow-x-clip");
    expect(html).toContain("min-h-[60vh]");
  });
});
