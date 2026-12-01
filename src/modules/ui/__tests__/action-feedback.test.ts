import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  ActionFeedback,
  isFeedbackVisible,
  type ActionFeedbackState,
} from "../components/action-feedback";

// Contrato: T7 e AMF-53..AMF-55/AMF-60. Sucesso e erro tem papeis vivos
// distintos: a pilula de sucesso fica acima da bottom bar e pode ser
// dispensada; o erro fica inline e persiste. O componente nao governa o
// submit de nenhum formulario.
const source = readFileSync(
  "src/modules/ui/components/action-feedback.tsx",
  "utf8",
);

function render(state: ActionFeedbackState): string {
  return renderToStaticMarkup(createElement(ActionFeedback, { state }));
}

describe("ActionFeedback", () => {
  it("announces success and error with live roles", () => {
    const success = render({ ok: true, message: "Plano criado." });
    const error = render({ ok: false, message: "Informe o nome do plano." });

    expect(success).toContain('role="status"');
    expect(success).toContain("Plano criado.");
    expect(success).not.toContain('role="alert"');

    expect(error).toContain('role="alert"');
    expect(error).toContain("Informe o nome do plano.");
    expect(error).not.toContain('role="status"');

    // AMF-55: o sucesso nao fica atras da bottom bar nem da safe area; o erro
    // fica no fluxo do formulario.
    expect(success).toContain(
      "bottom-[calc(72px+env(safe-area-inset-bottom)+16px)]",
    );
    expect(success).toContain("lg:bottom-6");
    expect(error).not.toContain("fixed");
    expect(error).not.toContain("bottom-[calc");

    // O sucesso tem fechamento manual e um icone: nao depende so da cor.
    expect(success).toContain('aria-label="Fechar aviso"');
    expect(success).toContain("<svg");
    expect(error).not.toContain('aria-label="Fechar aviso"');
  });

  it("renders nothing until an action returns a message", () => {
    expect(render({ ok: false, message: "" })).toBe("");
    expect(render({ ok: true })).toBe("");
    expect(render({ ok: true, message: "   " })).toBe("");
  });

  it("dismisses success manually and re-announces the next result", () => {
    expect(
      isFeedbackVisible({ ok: true, message: "Plano criado." }, "Plano criado."),
    ).toBe(false);
    expect(
      isFeedbackVisible(
        { ok: true, message: "Plano atualizado." },
        "Plano criado.",
      ),
    ).toBe(true);

    // O erro nao e dispensavel: permanece ate a correcao.
    expect(
      isFeedbackVisible(
        { ok: false, message: "Informe o nome." },
        "Informe o nome.",
      ),
    ).toBe(true);

    // O ambiente unitario nao tem DOM: o gesto e provado pelo estado e pelo
    // clique ligado ao botao de fechar.
    expect(source).toContain("useState");
    expect(source).toContain("onClick={() => setDismissed(message)}");
    expect(source).not.toContain("autoFocus");
    expect(source).not.toMatch(/setTimeout|setInterval/);
  });

  it("never owns the form pending state", () => {
    expect(source).not.toContain("useFormStatus");
    expect(source).not.toContain("useTransition");
    expect(source).not.toContain("disabled");
    expect(source).not.toContain("FormData");
  });
});
