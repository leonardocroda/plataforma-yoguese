import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const redirectMock = vi.hoisted(() =>
  vi.fn((destination: string) => {
    throw new Error(`NEXT_REDIRECT:${destination}`);
  }),
);

const sessionMock = vi.hoisted(() => ({
  getSession: vi.fn(),
}));

const destinationMock = vi.hoisted(() => ({
  resolveStudentLoginDestination: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));
vi.mock("../../db", () => ({ db: {} }));
vi.mock("../../modules/auth/services/session", () => ({
  getSession: sessionMock.getSession,
  clearSessionCookie: vi.fn(),
  setSessionCookie: vi.fn(),
  requireAdminSession: vi.fn(),
}));
vi.mock("../../modules/student-area/services/session", () => destinationMock);

import LoginPage from "../login/page";

// ALU-19 a ALU-21: /login tem copy neutra para os dois papeis, com "voce",
// sem "Area da professora" e sem o feminino de aluno; sessao existente
// redireciona por papel e pendencia; anonimo ve o formulario.

describe("student login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  async function redirectOf(run: Promise<unknown>): Promise<string> {
    const error = await run.then(
      () => null,
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(Error);
    return (error as Error).message;
  }

  it("shows neutral copy for both roles without feminine student noun", async () => {
    sessionMock.getSession.mockResolvedValueOnce(null);

    const html = renderToStaticMarkup(await LoginPage());

    expect(html).toContain("Entre com seu e-mail e senha.");
    expect(html).toContain(
      "Se você ainda não tem acesso, fale com o estúdio.",
    );
    expect(html).toContain("E-mail");
    expect(html).toContain("Senha");
    expect(html).toContain("Entrar");
    expect(html).not.toContain("Área da professora");
    expect(html).not.toMatch(/aluna/i);
    expect(html).not.toMatch(/professora/i);
    expect(redirectMock).not.toHaveBeenCalled();
    expect(
      destinationMock.resolveStudentLoginDestination,
    ).not.toHaveBeenCalled();
  });

  it("redirects an authenticated admin from /login to /grade", async () => {
    const adminSession = {
      userId: "admin-1",
      role: "ADMIN" as const,
    };
    sessionMock.getSession.mockResolvedValueOnce(adminSession);
    destinationMock.resolveStudentLoginDestination.mockResolvedValueOnce(
      "/grade",
    );

    const message = await redirectOf(LoginPage());

    expect(message).toContain("/grade");
    expect(redirectMock).toHaveBeenCalledWith("/grade");
    expect(destinationMock.resolveStudentLoginDestination).toHaveBeenCalledWith(
      {},
      adminSession,
    );
  });

  it("redirects an authenticated student from /login to /aluno or /nova-senha while pending", async () => {
    const studentSession = {
      userId: "student-user-1",
      role: "ALUNO" as const,
    };
    sessionMock.getSession.mockResolvedValueOnce(studentSession);
    destinationMock.resolveStudentLoginDestination.mockResolvedValueOnce(
      "/aluno",
    );

    const studentMessage = await redirectOf(LoginPage());

    expect(studentMessage).toContain("/aluno");
    expect(redirectMock).toHaveBeenLastCalledWith("/aluno");
    expect(destinationMock.resolveStudentLoginDestination).toHaveBeenCalledWith(
      {},
      studentSession,
    );

    const pendingSession = {
      userId: "student-user-2",
      role: "ALUNO" as const,
      passwordChangeRequired: true as const,
    };
    sessionMock.getSession.mockResolvedValueOnce(pendingSession);
    destinationMock.resolveStudentLoginDestination.mockResolvedValueOnce(
      "/nova-senha",
    );

    const pendingMessage = await redirectOf(LoginPage());

    expect(pendingMessage).toContain("/nova-senha");
    expect(redirectMock).toHaveBeenLastCalledWith("/nova-senha");
    expect(destinationMock.resolveStudentLoginDestination).toHaveBeenCalledWith(
      {},
      pendingSession,
    );
  });
});
