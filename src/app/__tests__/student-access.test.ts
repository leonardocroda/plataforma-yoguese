import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => undefined }),
}));

import {
  StudentAccessCard,
  StudentAccessView,
} from "../(admin)/alunos/[id]/student-access";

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
});
