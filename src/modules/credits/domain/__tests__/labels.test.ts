import { describe, expect, it } from "vitest";
import {
  creditSourceEnum,
  creditStatusEnum,
} from "../../../../db/schema/credits";
import {
  CREDIT_TRANSACTION_TYPES,
  creditSourceLabel,
  creditStatusLabel,
  creditTransactionLabel,
  effectiveCreditStatusLabel,
  getCreditLabels,
} from "../labels";

describe("credit labels", () => {
  it("maps every credit status, source and transaction to its label", () => {
    const labels = getCreditLabels();

    expect(creditStatusEnum.enumValues.map(creditStatusLabel)).toEqual([
      "Disponível",
      "Reservado",
      "Utilizado",
      "Vencido",
      "Cancelado",
    ]);
    expect(creditSourceEnum.enumValues.map(creditSourceLabel)).toEqual([
      "Cancelamento de aula fixa",
      "Cancelamento pelo estúdio",
      "Concessão manual",
      "Cancelamento de aula experimental",
    ]);
    expect(CREDIT_TRANSACTION_TYPES.map(creditTransactionLabel)).toEqual([
      "Concessão",
      "Reserva",
      "Devolução",
      "Cancelamento",
      "Retirada de aviso",
    ]);

    expect(Object.keys(labels.status)).toEqual(creditStatusEnum.enumValues);
    expect(Object.keys(labels.source)).toEqual(creditSourceEnum.enumValues);
    expect(Object.keys(labels.transaction)).toEqual(CREDIT_TRANSACTION_TYPES);
    expect(creditTransactionLabel("ACAO_DESCONHECIDA")).toBe(
      "Movimentação de crédito",
    );
  });

  it("labels the effective status with cancellation and use taking precedence", () => {
    const now = new Date("2026-12-01T12:00:00Z");
    const expired = new Date("2026-11-01T12:00:00Z");

    expect(
      effectiveCreditStatusLabel(
        { status: "CANCELADO", expiresAt: expired },
        now,
        true,
      ),
    ).toBe("Cancelado");
    expect(
      effectiveCreditStatusLabel(
        { status: "UTILIZADO", expiresAt: expired },
        now,
        true,
      ),
    ).toBe("Utilizado");
    expect(
      effectiveCreditStatusLabel(
        { status: "RESERVADO", expiresAt: expired },
        now,
        true,
      ),
    ).toBe("Utilizado");
    expect(
      effectiveCreditStatusLabel(
        { status: "DISPONIVEL", expiresAt: expired },
        now,
      ),
    ).toBe("Vencido");
  });
});
