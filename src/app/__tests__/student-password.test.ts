import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const redirectMock = vi.hoisted(() =>
  vi.fn((destination: string) => {
    throw new Error(`NEXT_REDIRECT:${destination}`);
  }),
);

const accessMock = vi.hoisted(() => ({
  resolveStudentAreaAccess: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));
vi.mock("../../db", () => ({ db: {} }));
vi.mock("../../modules/student-area/services/session", () => accessMock);

import {
  ChangePasswordForm,
  ChangePasswordFormView,
} from "../nova-senha/change-password-form";
import NewPasswordPage from "../nova-senha/page";

// ALU-10, ALU-11, ALU-19: o formulario de nova senha mostra os dois campos,
// o botao de salvar, a acao de sair e o erro da action em ActionFeedback,
// com copy neutra e sem vocabulario proibido. A pagina /nova-senha cobre
// os cinco estados de acesso e so renderiza o formulario quando pendente.

describe("student password ui", () => {
  it("renders the new password form with confirmation and a save action", () => {
    const html = renderToStaticMarkup(
      createElement(ChangePasswordForm, {
        logoutAction: async () => {},
      }),
    );

    expect(html).toContain("<label for=\"nova-senha-input\">Nova senha</label>");
    expect(html).toContain(
      "<label for=\"nova-senha-confirmacao\">Confirme a nova senha</label>",
    );
    expect(html).toContain('name="newPassword"');
    expect(html).toContain('name="confirmation"');
    expect(html).toContain('type="password"');
    expect(html).toMatch(/autocomplete="new-password"/i);
    expect(html).toContain("Salvar nova senha");
    expect(html).toContain(">Sair</button>");
    expect(html).toContain("btn-prim");
    expect(html).toContain("btn-txt");

    const text = html
      .replace(/<script[\s\S]*?<\/script>/g, " ")
      .replace(/<[^>]*>/g, " ");
    expect(text).not.toMatch(/aluna/i);
    expect(text).not.toMatch(/sess(ã|a)o/i);
    expect(text).not.toMatch(/agendamento recorrente/i);
    expect(text).not.toMatch(/\b(slot|booking|submit|enviar|ok)\b/i);
  });

  it("shows the action error in ActionFeedback", () => {
    const html = renderToStaticMarkup(
      createElement(ChangePasswordFormView, {
        state: {
          error: "A nova senha precisa ter pelo menos 8 caracteres",
          field: "newPassword",
        },
        logoutAction: async () => {},
      }),
    );

    expect(html).toContain('data-feedback="error"');
    expect(html).toContain('role="alert"');
    expect(html).toContain(
      "A nova senha precisa ter pelo menos 8 caracteres",
    );
    expect(html).not.toContain('role="status"');
  });

  it("wires the client form to the password change action and logout", () => {
    const source = readFileSync(
      "src/app/nova-senha/change-password-form.tsx",
      "utf8",
    );
    expect(source).toContain("useActionState");
    expect(source).toContain("changePasswordAction");
    expect(source).toContain("logoutAction");
    expect(source).toContain("<ActionFeedback");
  });

  describe("/nova-senha page", () => {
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

    it("sends an anonymous visitor from /nova-senha to /login", async () => {
      accessMock.resolveStudentAreaAccess.mockResolvedValueOnce({
        kind: "no-session",
      });

      const message = await redirectOf(NewPasswordPage());

      expect(message).toContain("/login");
      expect(redirectMock).toHaveBeenCalledWith("/login");
    });

    it("sends an admin from /nova-senha to /grade", async () => {
      accessMock.resolveStudentAreaAccess.mockResolvedValueOnce({
        kind: "admin",
      });

      const message = await redirectOf(NewPasswordPage());

      expect(message).toContain("/grade");
      expect(redirectMock).toHaveBeenCalledWith("/grade");
    });

    it("sends a linked student without a pending change to /aluno", async () => {
      accessMock.resolveStudentAreaAccess.mockResolvedValueOnce({
        kind: "student",
        actor: {
          userId: "user-1",
          studentId: "student-1",
          name: "Maria Silva",
          email: "maria@teste.com",
        },
      });

      const message = await redirectOf(NewPasswordPage());

      expect(message).toContain("/aluno");
      expect(redirectMock).toHaveBeenCalledWith("/aluno");
    });

    it("sends an unlinked ALUNO from /nova-senha to /aluno", async () => {
      accessMock.resolveStudentAreaAccess.mockResolvedValueOnce({
        kind: "no-student",
      });

      const message = await redirectOf(NewPasswordPage());

      expect(message).toContain("/aluno");
      expect(redirectMock).toHaveBeenCalledWith("/aluno");
    });

    it("renders the centered password card with the form and Sair while pending", async () => {
      accessMock.resolveStudentAreaAccess.mockResolvedValueOnce({
        kind: "password-change",
        userId: "user-1",
      });

      const html = renderToStaticMarkup(await NewPasswordPage());

      expect(redirectMock).not.toHaveBeenCalled();
      expect(accessMock.resolveStudentAreaAccess).toHaveBeenCalledTimes(1);
      expect(html).toContain("min-h-screen");
      expect(html).toContain("max-w-[380px]");
      expect(html).toContain("Nova senha");
      expect(html).toContain("Confirme a nova senha");
      expect(html).toContain("Salvar nova senha");
      expect(html).toContain("Sair");
      expect(html).toContain("você");
    });
  });
});
