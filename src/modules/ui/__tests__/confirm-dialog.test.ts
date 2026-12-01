import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { ConfirmDialog } from "../components/confirm-dialog";

// Contrato: T8 e AMF-23/AMF-42/AMF-50/AMF-58. A confirmacao e o `<dialog>`
// nativo usado antes de uma mutation destrutiva ou de agenda: nomeia a acao,
// declara a consequencia e nunca deixa o botao destrutivo como foco padrao.
const source = readFileSync(
  "src/modules/ui/components/confirm-dialog.tsx",
  "utf8",
);

function render(confirmDisabled = false): string {
  return renderToStaticMarkup(
    createElement(ConfirmDialog, {
      formId: "cancelar-aula",
      trigger: "Cancelar aula",
      title: "Cancelar a aula de terça 19h",
      cancelLabel: "Manter a aula",
      consequence:
        "As alunas perdem a reserva e a vaga volta para a agenda.",
      confirmLabel: "Sim, cancelar a aula",
      confirmDisabled,
    }),
  );
}

describe("ConfirmDialog", () => {
  it("names the action and its consequence in a native dialog", () => {
    const html = render();

    expect(html).toContain("<dialog");
    expect(html).toContain('id="confirm-cancelar-aula"');
    expect(html).toContain(
      'aria-labelledby="confirm-cancelar-aula-title"',
    );
    expect(html).toContain(
      'aria-describedby="confirm-cancelar-aula-description"',
    );
    expect(html).toMatch(
      /<h2[^>]*id="confirm-cancelar-aula-title"[^>]*>Cancelar a aula de terça 19h<\/h2>/,
    );
    expect(html).toContain('id="confirm-cancelar-aula-description"');
    expect(html).toContain(
      "As alunas perdem a reserva e a vaga volta para a agenda.",
    );

    // O gatilho declara o dialogo e chega fechado.
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="confirm-cancelar-aula"');
  });

  it("puts cancel first and never focuses the destructive control by default", () => {
    const html = render();

    const cancel = html.match(
      /<button[^>]*>Manter a aula<\/button>/,
    )?.[0];
    const confirm = html.match(
      /<button[^>]*>Sim, cancelar a aula<\/button>/,
    )?.[0];

    expect(cancel).toBeDefined();
    expect(confirm).toBeDefined();

    // Cancelar vem antes e nunca submete.
    expect(html.indexOf("Manter a aula")).toBeLessThan(
      html.indexOf("Sim, cancelar a aula"),
    );
    expect(cancel).toContain('type="button"');
    expect(cancel).toContain("autofocus");

    // Confirmar submete o formulario existente e nao recebe o foco inicial.
    expect(confirm).toContain('type="submit"');
    expect(confirm).toContain('form="cancelar-aula"');
    expect(confirm).not.toContain("autofocus");

    // Nenhum rotulo generico.
    expect(html).not.toMatch(/>\s*OK\s*</);
    expect(html).not.toContain(">Confirmar<");
    expect(html).not.toContain(">Cancelar<");
  });

  it("disables the final confirmation while its mutation is pending", () => {
    const html = render(true);
    const confirm = html.match(
      /<button[^>]*>Sim, cancelar a aula<\/button>/,
    )?.[0];

    expect(confirm).toBeDefined();
    expect(confirm).toContain("disabled");
    expect(confirm).toContain('aria-disabled="true"');
  });

  it("closes on Escape or cancel without submitting", () => {
    expect(source).toContain(".showModal()");
    expect(source).toContain("onClose={handleClose}");
    expect(source).toContain("event.target === dialogRef.current");
    expect(source).toContain("dialogRef.current?.close()");

    // O dialogo nao cria um segundo fluxo de mutation nem declara sucesso.
    expect(source).not.toContain("window.confirm");
    expect(source).not.toContain(".submit()");
    expect(source).not.toMatch(/addEventListener\(\s*["']keydown/);
    expect(source).not.toMatch(/\bok:\s*true/);
  });
});
