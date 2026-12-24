import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { ICON_NAMES, Icon } from "../components/icon";

// Contrato: T1 e AMF-03, AMF-04, AMF-05 e AMF-59. Todo icone da administracao
// e um SVG local de 20px que herda `currentColor` e fica oculto da tecnologia
// assistiva ate receber um nome.
const source = readFileSync("src/modules/ui/components/icon.tsx", "utf8");

function render(name: (typeof ICON_NAMES)[number], label?: string): string {
  return renderToStaticMarkup(createElement(Icon, { name, label }));
}

describe("icon", () => {
  it("renders every admin icon as a 20x20 inline SVG in currentColor", () => {
    expect(ICON_NAMES.length).toBeGreaterThanOrEqual(8);
    for (const name of ICON_NAMES) {
      const html = render(name);
      expect(html, name).toContain("<svg");
      expect(html, name).toContain('width="20"');
      expect(html, name).toContain('height="20"');
      expect(html, name).toContain('viewBox="0 0 24 24"');
      expect(html, name).toContain('stroke="currentColor"');
      expect(html, name).toContain('fill="none"');
      expect(
        html.includes("<path") || html.includes("<circle") || html.includes("<rect"),
        `${name} sem desenho`,
      ).toBe(true);
    }
  });

  it("hides the icon from assistive technology unless a label is supplied", () => {
    const decorativo = render("agenda");
    expect(decorativo).toContain('aria-hidden="true"');
    expect(decorativo).not.toContain('role="img"');

    const nomeado = render("agenda", "Abrir a agenda");
    expect(nomeado).toContain('role="img"');
    expect(nomeado).toContain('aria-label="Abrir a agenda"');
    expect(nomeado).not.toContain('aria-hidden="true"');
  });

  it("keeps the icon vocabulary free of new color, font, image and mascot", () => {
    expect(source).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(source).not.toMatch(/font-family|fontFamily/);
    expect(source).not.toContain("<img");
    expect(source).not.toContain("<image");
    expect(source).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
    expect(source).toContain("stroke=\"currentColor\"");
  });

  it("adds home and perfil as valid 20px currentColor icons", () => {
    expect(ICON_NAMES).toContain("home");
    expect(ICON_NAMES).toContain("perfil");
    for (const name of ["home", "perfil"] as const) {
      const html = render(name);
      expect(html, name).toContain('width="20"');
      expect(html, name).toContain('height="20"');
      expect(html, name).toContain('stroke="currentColor"');
      expect(html, name).toContain('aria-hidden="true"');
    }
  });
});
