import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const routerMock = vi.hoisted(() => ({
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/aluno",
  useRouter: () => routerMock,
}));

import { StudentAvatarMenu } from "../(aluno)/aluno/student-avatar-menu";

// ALUV-02, ALUV-03, ALUV-08, ALUV-46 a ALUV-49, ALUV-54: o menu da conta usa
// iniciais no gatilho e um dialogo nativo com nome completo e Sair apenas.

const source = readFileSync(
  "src/app/(aluno)/aluno/student-avatar-menu.tsx",
  "utf8",
);

const action = async () => undefined;

describe("student avatar menu", () => {
  it("renders initials with the accessible trigger and native account dialog", () => {
    const html = renderToStaticMarkup(
      createElement(StudentAvatarMenu, {
        studentName: "Marina Silva",
        logoutAction: action,
      }),
    );

    expect(html).toContain(">MS</button>");
    expect(html).toContain('aria-label="Conta: Marina Silva"');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-controls="student-account-menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("size-11");
    expect(html).toContain("<dialog");
    expect(html).toContain('id="student-account-menu"');
    expect(html).toContain('aria-labelledby="student-account-menu-title"');
    expect(html).toContain("Marina Silva");
  });

  it("shows only the account name and Sair, with no More label or destinations", () => {
    const html = renderToStaticMarkup(
      createElement(StudentAvatarMenu, {
        studentName: "Marina Silva",
        logoutAction: action,
      }),
    );
    const text = html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(
      /<[^>]*>/g,
      " ",
    );

    expect(html).toContain(">Sair</button>");
    expect(source).toContain('<Icon name="fechar" />');
    expect(text).not.toMatch(/\bMais\b/i);
    expect(text).not.toMatch(/\bHome\b/i);
    expect(text).not.toMatch(/calend[aá]rio/i);
    expect(text).not.toMatch(/cr[eé]ditos/i);
    expect(text).not.toMatch(/perfil/i);
  });

  it("truncates long names safely in title and body", () => {
    const html = renderToStaticMarkup(
      createElement(StudentAvatarMenu, {
        studentName: "Marina Silva Longa Nome Completo de Teste",
        logoutAction: action,
      }),
    );

    expect(html).toContain("Marina Silva Longa Nome Completo de Teste");
    expect(html.match(/truncate/g) ?? []).toHaveLength(2);
  });

  it("contains focus, closes on backdrop/close and returns focus to the trigger", () => {
    const html = renderToStaticMarkup(
      createElement(StudentAvatarMenu, {
        studentName: "Marina Silva",
        logoutAction: action,
      }),
    );

    expect(source).toContain("containDialogFocus");
    expect(source).toContain("triggerRef.current?.focus()");
    expect(source).toContain("handleBackdrop");
    expect(source).toContain('event.target === dialogRef.current');
    expect(source).toContain('aria-label="Fechar menu"');
    expect(source).toContain("dialogRef.current?.close()");
    expect(html).toContain('type="button"');
  });

  it("closes on navigation safety and submits the existing logout action to login", () => {
    const html = renderToStaticMarkup(
      createElement(StudentAvatarMenu, {
        studentName: "Marina Silva",
        logoutAction: action,
      }),
    );

    expect(source).toContain("const pathname = usePathname();");
    expect(source).toContain("dialogRef.current?.close();\n  }, [pathname]);");
    expect(html).toContain("<form");
    expect(source).toContain("<form action={logoutAction}");
    expect(source).not.toContain("transition");
  });
});
