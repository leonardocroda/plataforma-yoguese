import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => undefined }),
}));

const accessActionsMock = vi.hoisted(() => ({
  getStudentAccessStateAction: vi.fn(),
  releaseStudentAccessAction: vi.fn(),
  generateNewTemporaryPasswordAction: vi.fn(),
}));

vi.mock("../../modules/auth/student-access-actions", () => accessActionsMock);

const profileStateMock = vi.hoisted(() => ({
  getStudentProfileAction: vi.fn(async () => ({
    ok: true,
    value: {
      student: {
        id: "student-1",
        name: "Maria Silva",
        phone: "11999990000",
        email: "maria@teste.com",
        birthDate: "1990-05-10",
        enrollmentDate: "2026-01-10",
        planId: null,
        status: "EXPERIMENTAL",
        notes: null,
        userId: null,
        createdAt: new Date("2026-01-10T12:00:00Z"),
        updatedAt: new Date("2026-01-10T12:00:00Z"),
      },
      plan: null,
      fixedEnrollments: [],
      credits: [],
      bookings: [],
    },
  })),
}));

vi.mock("../../modules/students/actions", () => ({
  getStudentProfileAction: profileStateMock.getStudentProfileAction,
  createStudentAction: vi.fn(),
  updateStudentAction: vi.fn(),
  setStudentStatusAction: vi.fn(),
  listStudentsAction: vi.fn(),
  endEnrollmentAction: vi.fn(),
}));

import {
  StudentAccessCard,
  StudentAccessView,
} from "../(admin)/alunos/[id]/student-access";
import StudentDetailPage from "../(admin)/alunos/[id]/page";

// ALU-02, ALU-07, ALU-08: o cartao de acesso mostra o estado, o e-mail de
// login e a acao certa; a senha temporaria aparece uma unica vez, so no
// estado local da resposta, e some em um render limpo.

const TEMP_PASSWORD = "Abc234Def5";
const LOGIN_EMAIL = "maria@teste.com";

describe("student access ui", () => {
  it("shows the temporary password once with a success confirmation", () => {
    const html = renderToStaticMarkup(
      createElement(StudentAccessView, {
        hasAccess: true,
        loginEmail: LOGIN_EMAIL,
        state: {
          ok: true,
          message: "Acesso liberado.",
          loginEmail: LOGIN_EMAIL,
          temporaryPassword: TEMP_PASSWORD,
        },
      }),
    );

    expect(html).toContain('role="status"');
    expect(html).toContain("Acesso liberado.");
    expect(html).toContain(`<code>${LOGIN_EMAIL}</code>`);
    expect(html).toContain(`<code>${TEMP_PASSWORD}</code>`);
    expect(html.split(TEMP_PASSWORD)).toHaveLength(2);
  });

  it("hides the temporary password on a fresh render and never persists it", () => {
    const fresh = renderToStaticMarkup(
      createElement(StudentAccessCard, {
        studentId: "student-1",
        hasAccess: true,
        loginEmail: LOGIN_EMAIL,
      }),
    );
    expect(fresh).not.toContain("<code>");
    expect(fresh).not.toContain(TEMP_PASSWORD);

    // Um segundo render limpo depois de um sucesso tambem nao carrega a senha
    const success = renderToStaticMarkup(
      createElement(StudentAccessView, {
        hasAccess: true,
        loginEmail: LOGIN_EMAIL,
        state: {
          ok: true,
          message: "Nova senha temporária gerada.",
          loginEmail: LOGIN_EMAIL,
          temporaryPassword: TEMP_PASSWORD,
        },
      }),
    );
    expect(success).toContain(TEMP_PASSWORD);
    const reloaded = renderToStaticMarkup(
      createElement(StudentAccessView, {
        hasAccess: true,
        loginEmail: LOGIN_EMAIL,
      }),
    );
    expect(reloaded).not.toContain(TEMP_PASSWORD);
    expect(reloaded).not.toContain("<code>");

    // O componente nao grava a senha em storage, URL ou cookie
    const source = readFileSync(
      "src/app/(admin)/alunos/[id]/student-access.tsx",
      "utf8",
    );
    expect(source).not.toMatch(
      /localStorage|sessionStorage|document\.cookie|indexedDB|history\.(pushState|replaceState)|location\.(href|search)|URLSearchParams|useSearchParams/,
    );
  });

  it("shows the access state with login email and the right action for each state", () => {
    const withoutAccess = renderToStaticMarkup(
      createElement(StudentAccessView, {
        hasAccess: false,
        loginEmail: null,
      }),
    );
    expect(withoutAccess).toContain("Este aluno ainda não tem conta de acesso.");
    expect(withoutAccess).toContain("Liberar acesso");
    expect(withoutAccess).not.toContain("Gerar nova senha temporária");
    expect(withoutAccess).not.toContain("E-mail de login");

    const withAccess = renderToStaticMarkup(
      createElement(StudentAccessView, {
        hasAccess: true,
        loginEmail: LOGIN_EMAIL,
      }),
    );
    expect(withAccess).toContain("Gerar nova senha temporária");
    expect(withAccess).toContain("E-mail de login");
    expect(withAccess).toContain(`value="${LOGIN_EMAIL}"`);
    expect(withAccess).not.toContain("Liberar acesso");
    expect(withAccess).not.toContain("ainda não tem conta de acesso");
  });

  it("passes login email and available action from the detail page", async () => {
    const renderDetail = async () =>
      renderToStaticMarkup(
        await StudentDetailPage({
          params: Promise.resolve({ id: "student-1" }),
          searchParams: Promise.resolve({}),
        }),
      );

    accessActionsMock.getStudentAccessStateAction.mockResolvedValueOnce({
      ok: true,
      value: { hasAccess: true, loginEmail: LOGIN_EMAIL },
    });
    const withAccess = await renderDetail();
    expect(accessActionsMock.getStudentAccessStateAction).toHaveBeenCalledWith(
      "student-1",
    );
    expect(withAccess).toContain("Maria Silva");
    expect(withAccess).toContain("E-mail de login");
    expect(withAccess).toContain("Gerar nova senha temporária");
    expect(withAccess).toContain('id="student-access-login-email"');
    expect(withAccess).toContain(`value="${LOGIN_EMAIL}"`);
    expect(withAccess).not.toContain("Liberar acesso");
    // Render limpo do detalhe nao carrega senha temporaria
    expect(withAccess).not.toContain("<code>");
    expect(withAccess).not.toContain(TEMP_PASSWORD);

    accessActionsMock.getStudentAccessStateAction.mockResolvedValueOnce({
      ok: true,
      value: { hasAccess: false, loginEmail: null },
    });
    const withoutAccess = await renderDetail();
    expect(withoutAccess).toContain("Liberar acesso");
    expect(withoutAccess).toContain("ainda não tem conta de acesso");
    expect(withoutAccess).not.toContain("Gerar nova senha temporária");

    // Erro de leitura do acesso nao quebra o restante do detalhe
    accessActionsMock.getStudentAccessStateAction.mockResolvedValueOnce({
      ok: false,
      error: "nao foi possivel carregar o estado de acesso",
    });
    const readError = await renderDetail();
    expect(readError).toContain("Maria Silva");
    expect(readError).toContain("Dados cadastrais");
    expect(readError).toContain("Liberar acesso");

    accessActionsMock.getStudentAccessStateAction.mockRejectedValueOnce(
      new Error("falha inesperada"),
    );
    const rejected = await renderDetail();
    expect(rejected).toContain("Maria Silva");
    expect(rejected).toContain("Dados cadastrais");
    expect(rejected).toContain("Liberar acesso");
  });
});
