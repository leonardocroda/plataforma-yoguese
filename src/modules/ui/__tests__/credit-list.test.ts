import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => undefined }),
}));

import { CreditList } from "../../../app/(admin)/creditos/credit-list";
import type { CreditTransactionType } from "../../credits/domain/labels";
import type { CreditStatus } from "../../credits/domain/credit-status";
import type { StudentCredit } from "../../credits/services/credits";

function transaction(
  id: string,
  creditId: string,
  action: CreditTransactionType,
  previousStatus: CreditStatus | null,
  newStatus: CreditStatus,
): StudentCredit["transactions"][number] {
  return {
    id,
    creditId,
    action,
    previousStatus,
    newStatus,
    reason: `Motivo de ${id}`,
    adminUserId: null,
    adminLabel: "Admin Yogue-se",
    createdAt: new Date("2026-11-18T15:00:00Z"),
  };
}

function credit(
  id: string,
  status: CreditStatus,
  source: StudentCredit["source"],
  day: number,
): StudentCredit {
  return {
    id,
    studentId: "student-1",
    source,
    sourceBookingId: null,
    sourceSessionId: null,
    generatedAt: new Date(`2026-11-${String(day).padStart(2, "0")}T12:00:00Z`),
    expiresAt: new Date(`2026-12-${String(day).padStart(2, "0")}T12:00:00Z`),
    status,
    persistedStatus: status,
    usedBookingId: null,
    adminLabel: "Admin Yogue-se",
    transactions: [
      transaction(`${id}-grant`, id, "CONCESSAO", null, "DISPONIVEL"),
      status === "RESERVADO"
        ? transaction(`${id}-change`, id, "RESERVA", "DISPONIVEL", "RESERVADO")
        : transaction(`${id}-change`, id, "DEVOLUCAO", "RESERVADO", "DISPONIVEL"),
    ],
  };
}

const credits = [
  credit("credit-1", "DISPONIVEL", "CANCELAMENTO_AULA_FIXA", 18),
  credit("credit-2", "RESERVADO", "CANCELAMENTO_ESTUDIO", 20),
  credit("credit-3", "DISPONIVEL", "CONCESSAO_MANUAL", 25),
];

function render(expandedCreditId?: string) {
  return renderToStaticMarkup(
    createElement(CreditList, {
      studentId: "student-1",
      studentName: "Ana Walk",
      credits,
      expandedCreditId,
    }),
  );
}

describe("credit list", () => {
  it("places the summary before the ledger and labels every visible credit field", () => {
    const html = render();
    const text = html.replace(/<[^>]*>/g, "");

    expect(html.indexOf('data-credit-summary="true"')).toBeLessThan(
      html.indexOf('data-credit-ledger="true"'),
    );
    expect(text).toContain("2 créditos disponíveis");
    expect(text).toContain("1 crédito reservado");
    expect(text).toContain("próximo vencimento");
    expect(text).toContain("Créditos de Ana Walk");
    expect(text).toContain("Cancelamento de aula fixa");
    expect(text).toContain("Cancelamento pelo estúdio");
    expect(text).toContain("Concessão manual");
    expect(text).toContain("Disponível");
    expect(text).toContain("Reservado");
    expect(text).toContain("Gerado em 18 nov");
    expect(text).toContain("Vence em 18 dez");
    expect(text).toContain("Concessão");
    expect(text).toContain("Reserva");
    expect(text).toContain("Devolução");
    expect(text).toContain("Início → Disponível");
    expect(text).toContain("Disponível → Reservado");
    expect(text).toContain("Motivo de credit-1-grant");
    expect(text).toContain("Admin Yogue-se");
    for (const token of [
      "DISPONIVEL",
      "RESERVADO",
      "UTILIZADO",
      "VENCIDO",
      "CANCELADO",
      "CANCELAMENTO_AULA_FIXA",
      "CANCELAMENTO_ESTUDIO",
      "CONCESSAO_MANUAL",
      "CONCESSAO",
      "RESERVA",
      "DEVOLUCAO",
      "CANCELAMENTO",
    ]) {
      expect(text).not.toContain(token);
    }
  });

  it("keeps transaction histories independent and opens only the requested credit", () => {
    const html = render("credit-2");
    const details = [...html.matchAll(/<details(?=[^>]*data-credit-history)([^>]*)>/g)].map((match) => match[1]);

    expect(details).toHaveLength(3);
    expect(details[0]).toContain('data-credit-history="credit-1"');
    expect(details[0]).not.toContain(" open");
    expect(details[1]).toContain('data-credit-history="credit-2"');
    expect(details[1]).toContain(" open");
    expect(details[2]).toContain('data-credit-history="credit-3"');
    expect(details[2]).not.toContain(" open");
    for (const attributes of details) {
      expect(attributes).not.toContain("name=");
    }
    expect(html.match(/<summary[^>]*>Histórico de transações<\/summary>/g)).toHaveLength(3);
    const missingDetails = [...render("missing").matchAll(/<details(?=[^>]*data-credit-history)([^>]*)>/g)];
    expect(missingDetails.every((match) => !match[1].includes(" open"))).toBe(true);
  });

  it("uses a readable empty state instead of a blank ledger placeholder", () => {
    const html = renderToStaticMarkup(
      createElement(CreditList, {
        studentId: "student-1",
        studentName: "Ana Walk",
        credits: [],
      }),
    );

    expect(html).toContain("Nenhum crédito ainda");
    expect(html).toContain("Conceda um crédito quando esta aluna precisar de uma reposição");
    expect(html).not.toContain(">-<");
    expect(html).not.toContain("Sem transações");
  });
});
