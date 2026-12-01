import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  FilterBar,
  PageHeader,
  StatePanel,
} from "../components/admin-primitives";
import { Button } from "../components/kit";

function withChildren<const T extends object, C>(props: T, children: C) {
  return { ...props, children };
}

// Contrato: T6 e AMF-51, AMF-56 e AMF-57. Cada primitiva e presentacional e
// cada estado de leitura tem forma e copia proprias - falha nunca se parece
// com uma lista vazia.
describe("page header", () => {
  it("keeps the title first, one support sentence and one action", () => {
    const html = renderToStaticMarkup(
      createElement(PageHeader, {
        title: "Alunas",
        description: "Cadastros, planos e horários.",
        action: createElement(
          Button,
          { variant: "prim", small: true },
          "Nova aluna",
        ),
      }),
    );

    expect(html).toContain(">Alunas</h1>");
    expect(html).toContain("Cadastros, planos e horários.");
    expect(html).toContain("Nova aluna");
    expect([...html.matchAll(/<p /g)]).toHaveLength(1);
    expect(html.indexOf("<h1")).toBeLessThan(html.indexOf("<p "));
    expect(html.indexOf("<p ")).toBeLessThan(
      html.indexOf("Nova aluna"),
    );
    // A acao quebra linha no mobile e nunca fica menor que 44px.
    expect(html).toContain("flex-wrap");
    expect(html).toContain("min-h-[44px]");
  });

  it("omits the action slot when the page has no primary action", () => {
    const html = renderToStaticMarkup(
      createElement(PageHeader, { title: "Planos" }),
    );
    expect(html).toContain(">Planos</h1>");
    expect(html).not.toContain("btn");
  });
});

describe("filter bar", () => {
  it("is a GET form that submits to the current route by default", () => {
    const html = renderToStaticMarkup(
      createElement(
        FilterBar,
        withChildren(
          { activeCount: 2 },
          createElement("input", {
            type: "search",
            name: "busca",
            "aria-label": "Buscar por nome ou telefone",
          }),
        ),
      ),
    );

    expect(html).toContain('method="get"');
    expect(html).toContain('role="search"');
    expect(html).not.toMatch(/<form[^>]*action=/);
    expect(html).toContain('name="busca"');
    expect(html).toContain("2 filtros ativos");
  });

  it("uses the singular count and the explicit route when provided", () => {
    const html = renderToStaticMarkup(
      createElement(
        FilterBar,
        withChildren(
          {
            action: "/alunos",
            activeCount: 1,
            clearHref: "/alunos",
          },
          createElement("input", { type: "search", name: "busca" }),
        ),
      ),
    );

    expect(html).toContain('action="/alunos"');
    expect(html).toContain("1 filtro ativo");
    expect(html).toContain("Limpar filtros");
    expect(html).toContain('href="/alunos"');
  });

  it("does not mark an active filter when none is applied", () => {
    const html = renderToStaticMarkup(
      createElement(
        FilterBar,
        null,
        createElement("input", { type: "search", name: "busca" }),
      ),
    );
    expect(html).not.toContain("filtro ativo");
    expect(html).not.toContain("Limpar filtros");
  });
});

describe("state panel", () => {
  it("renders distinct empty, error and loading states", () => {
    const vazio = renderToStaticMarkup(
      createElement(StatePanel, { kind: "empty" }),
    );
    const erro = renderToStaticMarkup(
      createElement(StatePanel, {
        kind: "error",
        retryHref: "/grade?view=dia&data=2026-12-01",
      }),
    );
    const carregando = renderToStaticMarkup(
      createElement(StatePanel, { kind: "loading" }),
    );

    expect(vazio).toContain('data-state="empty"');
    expect(vazio).toContain("Nada por aqui");
    expect(vazio).not.toContain('role="alert"');
    expect(vazio).not.toContain("Tentar de novo");

    expect(erro).toContain('data-state="error"');
    expect(erro).toContain('role="alert"');
    expect(erro).toContain("Não foi possível carregar");
    expect(erro).toContain("Tentar de novo");
    expect(erro).toContain('href="/grade?view=dia&amp;data=2026-12-01"');
    expect(erro).toContain("bg-[var(--erro-claro)]");

    expect(carregando).toContain('data-state="loading"');
    expect(carregando).toContain('role="status"');
    expect(carregando).toContain('aria-busy="true"');
    expect(carregando).toContain("Carregando");

    expect(vazio).not.toContain("Não foi possível carregar");
    expect(carregando).not.toContain("Nada por aqui");
  });

  it("accepts page-specific copy without losing the state semantics", () => {
    const html = renderToStaticMarkup(
      createElement(StatePanel, {
        kind: "error",
        title: "A aula não foi encontrada",
        body: "O link não corresponde a uma aula deste período.",
      }),
    );
    expect(html).toContain("A aula não foi encontrada");
    expect(html).toContain("O link não corresponde a uma aula deste período.");
    expect(html).toContain("Tentar de novo");
  });
});
