import { creditSourceEnum } from "../../../db/schema/credits";
import {
  effectiveCreditStatus,
  type CreditForStatus,
  type CreditStatus,
} from "./credit-status";

export type CreditSource = (typeof creditSourceEnum.enumValues)[number];

export const CREDIT_TRANSACTION_TYPES = [
  "CONCESSAO",
  "RESERVA",
  "DEVOLUCAO",
  "CANCELAMENTO",
  "RETIRADA_AVISO",
] as const;

export type CreditTransactionType =
  (typeof CREDIT_TRANSACTION_TYPES)[number];

const status: Record<CreditStatus, string> = {
  DISPONIVEL: "Disponível",
  RESERVADO: "Reservado",
  UTILIZADO: "Utilizado",
  VENCIDO: "Vencido",
  CANCELADO: "Cancelado",
};

const source: Record<CreditSource, string> = {
  CANCELAMENTO_AULA_FIXA: "Cancelamento de aula fixa",
  CANCELAMENTO_ESTUDIO: "Cancelamento pelo estúdio",
  CONCESSAO_MANUAL: "Concessão manual",
  CANCELAMENTO_AULA_EXPERIMENTAL: "Cancelamento de aula experimental",
};

const transaction: Record<CreditTransactionType, string> = {
  CONCESSAO: "Concessão",
  RESERVA: "Reserva",
  DEVOLUCAO: "Devolução",
  CANCELAMENTO: "Cancelamento",
  RETIRADA_AVISO: "Retirada de aviso",
};

export function getCreditLabels() {
  return { status, source, transaction };
}

export function creditStatusLabel(value: CreditStatus): string {
  return status[value];
}

export function creditSourceLabel(value: CreditSource): string {
  return source[value];
}

export function creditTransactionLabel(value: string): string {
  return transaction[value as CreditTransactionType] ?? "Movimentação de crédito";
}

export function effectiveCreditStatusLabel(
  credit: CreditForStatus,
  now: Date,
  occurrenceEnded = false,
): string {
  return creditStatusLabel(
    effectiveCreditStatus(credit, now, occurrenceEnded),
  );
}
