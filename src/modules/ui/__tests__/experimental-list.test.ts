import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  ExperimentalList,
  type ExperimentalListProps,
} from "../../../app/(admin)/experimentais/experimental-list";
import type { ExperimentalListItem } from "../../experimentals/services/experimentals";

function item(
  id: string,
  name: string,
  status: ExperimentalListItem["status"],
  overrides: Partial<ExperimentalListItem> = {},
): ExperimentalListItem {
  return {
    id,
    name,
    phone: "(11) 98888-7777",
    phoneNormalized: "11988887777",
    status,
    paymentStatus: "PENDENTE",
    requestedAt: new Date("2026-06-01T12:00:00.000Z"),
    duplicateOfId: null,
    occurrence: {
      classSessionId: `session-${id}`,
      classSlotId: `slot-${id}`,
      classTypeId: "type-1",
      classTypeName: "Yoga Clássico",
      date: "2026-06-02",
      startTime: "19:00:00",
      endTime: "20:00:00",
    },
    ...overrides,
  };
}

const pending = item("pending", "Joana Mendes", "PENDENTE");
const upcoming = item("upcoming", "Carla Nunes", "APROVADA", {
  paymentStatus: "PAGO",
});
const history = item("history", "Beatriz Histórico", "RECUSADA");
const duplicate = item("duplicate", "Tentativa Duplicada", "DUPLICADA", {
  duplicateOfId: "canonical",
});

function props(
  overrides: Partial<ExperimentalListProps> = {},
): ExperimentalListProps {
  const items = [pending, upcoming];
  return {
    board: {
      pending: [pending],
      upcoming: [upcoming],
      history: [history, duplicate],
      items,
    },
    view: "agora",
    phone: "",
    detailHref: (id) => `/experimentais/${id}?from=%2Fexperimentais`,
    ...overrides,
  };
}

describe("ExperimentalList", () => {
  it("puts pending before upcoming and shows every operational row detail", () => {
    const html = renderToStaticMarkup(createElement(ExperimentalList, props()));

    expect(html.indexOf("Pendentes de aprovação")).toBeLessThan(
      html.indexOf("Próximas confirmadas"),
    );
    expect(html).toContain("Joana Mendes");
    expect(html).toContain("Carla Nunes");
    expect(html).toContain("(11) 98888-7777");
    expect(html).toContain("02/06/2026");
    expect(html).toContain("19h");
    expect(html).toContain("Yoga Clássico");
    expect(html).toContain("Pendente de aprovação");
    expect(html).toContain("Pagamento: Pago");
    expect(html).toContain(
      'href="/experimentais/pending?from=%2Fexperimentais"',
    );
    expect(html).toContain(
      'href="/experimentais/upcoming?from=%2Fexperimentais"',
    );
    expect(html).not.toContain("Beatriz Histórico");
  });

  it("keeps history out of the action groups and locks duplicate attempts", () => {
    const html = renderToStaticMarkup(
      createElement(
        ExperimentalList,
        props({
          view: "historico",
          board: {
            pending: [pending],
            upcoming: [upcoming],
            history: [history, duplicate],
            items: [history, duplicate],
          },
        }),
      ),
    );

    expect(html).toContain("Histórico");
    expect(html).toContain("Beatriz Histórico");
    expect(html).toContain("Tentativa Duplicada");
    expect(html).toContain("Somente leitura");
    expect(html).not.toContain("Pendentes de aprovação</h2>");
    expect(html).not.toContain("Próximas confirmadas</h2>");
    expect(html).not.toContain("Aprovar");
    expect(html).not.toContain("Recusar");
    expect(html).toContain('href="/experimentais/duplicate?from=%2Fexperimentais"');
  });

  it("keeps phone search and view state in GET URLs and distinguishes empty results", () => {
    const html = renderToStaticMarkup(
      createElement(
        ExperimentalList,
        props({
          phone: "(11) 98888-7777",
          view: "historico",
          board: {
            pending: [],
            upcoming: [],
            history: [],
            items: [history, duplicate],
          },
        }),
      ),
    );

    expect(html).toContain('method="get"');
    expect(html).toContain('action="/experimentais"');
    expect(html).toContain('name="telefone"');
    expect(html).toContain('value="(11) 98888-7777"');
    expect(html).toContain('name="visao"');
    expect(html).toContain('value="historico"');
    expect(html).toContain("Tentativas do telefone");
    expect(html).toContain("Limpar busca");

    const empty = renderToStaticMarkup(
      createElement(
        ExperimentalList,
        props({
          phone: "(11) 90000-0000",
          board: { pending: [], upcoming: [], history: [], items: [] },
        }),
      ),
    );
    expect(empty).toContain("Nenhuma solicitação encontrada para este telefone");
    expect(empty).not.toContain("Nenhuma solicitação de aula experimental ainda");
  });
});
