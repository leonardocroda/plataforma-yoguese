import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  ChangePasswordForm,
  ChangePasswordFormView,
} from "../nova-senha/change-password-form";

// ALU-10, ALU-11, ALU-19: o formulario de nova senha mostra os dois campos,
// o botao de salvar, a acao de sair e o erro da action em ActionFeedback,
// com copy neutra e sem vocabulario proibido.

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
});
