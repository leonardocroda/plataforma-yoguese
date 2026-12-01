import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { ResponsiveWorkflow } from "../components/responsive-workflow";

function withChildren<const T extends object, C>(props: T, children: C) {
  return { ...props, children };
}

// Contrato: T9 e AMF-51. O mesmo DOM vira painel lateral no desktop e corpo de
// pagina no mobile; quem decide e o breakpoint de 1024px no CSS, nunca uma
// segunda copia da tela. O fechar/voltar e um link explicito para a URL de
// origem.
const source = readFileSync(
  "src/modules/ui/components/responsive-workflow.tsx",
  "utf8",
);

function render(): string {
  return renderToStaticMarkup(
    createElement(
      ResponsiveWorkflow,
      withChildren(
        {
          title: "Editar aluna",
          closeHref: "/alunos?busca=ana&status=ATIVO",
          aside: createElement("p", null, "Resumo da aluna"),
          overview: createElement("p", null, "Lista de alunas"),
        },
        createElement("p", null, "Formulário de edição"),
      ),
    ),
  );
}

describe("ResponsiveWorkflow", () => {
  it("renders one DOM tree with one explicit close link", () => {
    const html = render();

    for (const text of [
      "Lista de alunas",
      "Resumo da aluna",
      "Formulário de edição",
    ]) {
      expect(html.split(text), text).toHaveLength(2);
    }

    // Um unico titulo no painel, anunciado pelo proprio `<h2>`.
    expect([...html.matchAll(/<h2 /g)]).toHaveLength(1);
    expect(html).toMatch(
      /<h2[^>]*id="admin-workflow-title"[^>]*>Editar aluna<\/h2>/,
    );

    // Um unico link, apontando para o estado de query de origem.
    expect([...html.matchAll(/<a /g)]).toHaveLength(1);
    expect(html).toContain('href="/alunos?busca=ana&amp;status=ATIVO"');
    expect(html).toContain(">Voltar</a>");
    expect(html).toContain('aria-label="Fechar Editar aluna e voltar"');

    // O resumo vem antes do formulario.
    expect(html.indexOf("Resumo da aluna")).toBeLessThan(
      html.indexOf("Formulário de edição"),
    );
  });

  it("is the page body below 1024px and a bordered side panel above it", () => {
    const html = render();
    const panelTag = html.match(
      /<section data-workflow-panel="true"[^>]*>/,
    )?.[0];
    expect(panelTag).toBeDefined();

    const classes = panelTag?.match(/class="([^"]*)"/)?.[1].split(/\s+/) ?? [];
    expect(classes).toContain("lg:rounded-[var(--r-lg)]");
    expect(classes).toContain("lg:border");
    expect(classes).toContain("lg:border-[var(--linha)]");
    expect(classes).toContain("lg:p-6");

    // Sem borda/tamanho de painel abaixo do breakpoint: e o corpo da pagina.
    expect(classes).not.toContain("border");
    expect(classes).not.toContain("rounded-[var(--r-lg)]");

    // O container e uma grade de duas colunas so a partir de 1024px.
    expect(html).toContain(
      "lg:grid-cols-[minmax(0,1fr)_minmax(420px,480px)]",
    );
    // O overview sai do fluxo visual no mobile.
    expect(html).toContain("hidden min-w-0 lg:col-start-1 lg:block");

    // Nao e um modal: nenhum dialogo, overlay ou role dialog.
    expect(html).not.toContain("<dialog");
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain("aria-modal");
    expect(source).not.toContain('"use client"');
  });

  it("works as a full-page flow when there is no overview column", () => {
    const html = renderToStaticMarkup(
      createElement(
        ResponsiveWorkflow,
        withChildren(
          {
            title: "Novo plano",
            closeHref: "/planos",
          },
          createElement("p", null, "Formulário de plano"),
        ),
      ),
    );

    expect(html).toContain("lg:max-w-[760px]");
    expect(html).not.toContain("lg:grid-cols-");
    expect(html).toContain("Formulário de plano");
  });
});
