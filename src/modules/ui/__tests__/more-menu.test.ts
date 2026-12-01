import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

import { MoreMenu } from "../components/more-menu";

vi.mock("next/navigation", () => ({
  usePathname: () => "/grade",
}));

// Contrato: T5 e AMF-04/AMF-58. O menu "Mais" e um `<dialog>` nativo com os
// quatro destinos secundarios, a identidade da administradora, "Sair" e um
// fechamento explicito - nunca uma gaveta longa com destinos primarios.
const source = readFileSync("src/modules/ui/components/more-menu.tsx", "utf8");

function render(): string {
  return renderToStaticMarkup(
    createElement(MoreMenu, {
      adminName: "Admin Yogue-se",
      logoutAction: async () => {},
    }),
  );
}

describe("more menu", () => {
  it("renders the secondary destinations, identity, logout and a close control in a native dialog", () => {
    const html = render();

    expect(html).toContain("<dialog");
    expect(html).toContain('id="admin-more-menu"');
    expect(html).toContain('aria-labelledby="admin-more-menu-title"');
    expect(html).toContain("Mais</h2>");

    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="admin-more-menu"');
    expect(html).toMatch(/>Mais<\/span>/);

    for (const [label, href] of [
      ["Créditos", "/creditos"],
      ["Turmas e modalidades", "/turmas"],
      ["Planos", "/planos"],
      ["Feriados e recessos", "/feriados"],
    ]) {
      expect(html).toContain(label);
      expect(html).toContain(`href="${href}"`);
    }
    expect([...html.matchAll(/<a /g)]).toHaveLength(4);

    expect(html).toContain("Admin Yogue-se");
    expect(html).toContain("<form");
    expect(html).toContain("Sair");
    expect(html).toContain('aria-label="Fechar menu"');
  });

  it("does not offer primary destinations inside the secondary menu", () => {
    const html = render();
    expect(html).not.toContain('href="/grade"');
    expect(html).not.toContain('href="/alunos"');
    expect(html).not.toContain('href="/experimentais"');
    expect(html).not.toContain('href="/mais"');
  });

  it("opens with the native dialog and returns focus to the trigger", () => {
    // O ambiente unitario nao tem DOM: o contrato nativo e provado pelo uso do
    // elemento e das APIs do navegador, sem um focus trap proprio.
    expect(source).toContain("<dialog");
    expect(source).toContain(".showModal()");
    expect(source).toContain(".close()");
    expect(source).toContain("event.target === dialogRef.current");
    expect(source).toContain("triggerRef.current?.focus()");
    expect(source).toContain("onClose={handleClose}");
    expect(source).not.toMatch(/addEventListener\(\s*["']keydown/);
    expect(source).not.toContain("window.confirm");
  });
});
