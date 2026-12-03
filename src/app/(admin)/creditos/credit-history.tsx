"use client";

import { useState } from "react";

import {
  creditStatusLabel,
  creditTransactionLabel,
} from "../../../modules/credits/domain/labels";
import type { StudentCredit } from "../../../modules/credits/services/credits";

function formatTransactionDate(value: Date): string {
  return value.toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  });
}

/**
 * Historico de transacoes de um credito.
 *
 * O `open` fica no estado do componente: quando o `open` viesse direto do
 * servidor, qualquer re-render do ledger fechava o historico que a pessoa
 * acabara de abrir.
 */
export function CreditTransactionHistory({
  credit,
  expanded,
}: {
  credit: StudentCredit;
  expanded: boolean;
}) {
  const [open, setOpen] = useState(expanded);

  return (
    <details
      id={`historico-credito-${credit.id}`}
      data-credit-history={credit.id}
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className="mt-4 text-[14px]"
    >
      <summary className="min-h-11 cursor-pointer py-2 font-medium">
        Histórico de transações
      </summary>
      {credit.transactions.length === 0 ? (
        <p className="py-2 text-[color:var(--cinza)]">
          O histórico deste crédito ainda não tem movimentações.
        </p>
      ) : (
        <ul className="m-0 list-none border-t border-[var(--linha)] p-0">
          {credit.transactions.map((transaction) => (
            <li
              key={transaction.id}
              className="border-b border-[var(--linha)] py-3 last:border-b-0"
            >
              <p className="font-semibold">
                {creditTransactionLabel(transaction.action)} · {transaction.previousStatus
                  ? creditStatusLabel(transaction.previousStatus)
                  : "Início"}{" "}
                → {creditStatusLabel(transaction.newStatus)}
              </p>
              <p className="mt-1">{transaction.reason}</p>
              <p className="mt-1 text-[13px] text-[color:var(--cinza)]">
                {transaction.adminLabel} em {formatTransactionDate(transaction.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
