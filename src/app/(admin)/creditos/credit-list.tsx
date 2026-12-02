import Link from "next/link";
import { STUDIO_TIMEZONE } from "../../../modules/classes/domain/occurrences";
import {
  creditSourceLabel,
  creditStatusLabel,
  creditTransactionLabel,
} from "../../../modules/credits/domain/labels";
import type { StudentCredit } from "../../../modules/credits/services/credits";
import { StatePanel } from "../../../modules/ui/components/admin-primitives";
import { Chip } from "../../../modules/ui/components/kit";
import { CreditChangeForms } from "./credit-forms";

const SHORT_DATE = new Intl.DateTimeFormat("pt-BR", {
  timeZone: STUDIO_TIMEZONE,
  day: "2-digit",
  month: "short",
});

function formatCreditDate(value: Date): string {
  return SHORT_DATE.format(value).replace(/ de /g, " ").replace(/\./g, "");
}

function formatTransactionDate(value: Date): string {
  return value.toLocaleString("pt-BR", {
    timeZone: STUDIO_TIMEZONE,
    dateStyle: "short",
    timeStyle: "short",
  });
}

function CreditSummary({ credits }: { credits: StudentCredit[] }) {
  const available = credits.filter((credit) => credit.status === "DISPONIVEL");
  const reserved = credits.filter((credit) => credit.status === "RESERVADO");
  const nextExpiry = available.length
    ? new Date(Math.min(...available.map((credit) => credit.expiresAt.getTime())))
    : null;

  return (
    <section
      data-credit-summary="true"
      aria-label="Resumo de créditos"
      className="grid gap-4 border-y border-[var(--linha)] py-5 sm:grid-cols-3"
    >
      <p>
        <strong className="text-[24px]">{available.length}</strong>{" "}
        <span className="block text-[13px] text-[color:var(--cinza)]">
          {available.length === 1 ? "crédito disponível" : "créditos disponíveis"}
        </span>
      </p>
      <p className="sm:border-l sm:border-[var(--linha)] sm:pl-5">
        <strong className="text-[24px]">{reserved.length}</strong>{" "}
        <span className="block text-[13px] text-[color:var(--cinza)]">
          {reserved.length === 1 ? "crédito reservado" : "créditos reservados"}
        </span>
      </p>
      <p className="sm:border-l sm:border-[var(--linha)] sm:pl-5">
        <strong className="text-[24px]">
          {nextExpiry ? formatCreditDate(nextExpiry) : "Sem data"}
        </strong>{" "}
        <span className="block text-[13px] text-[color:var(--cinza)]">
          próximo vencimento
        </span>
      </p>
    </section>
  );
}

function TransactionHistory({
  credit,
  expanded,
}: {
  credit: StudentCredit;
  expanded: boolean;
}) {
  return (
    <details
      id={`historico-credito-${credit.id}`}
      data-credit-history={credit.id}
      open={expanded}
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

export function CreditList({
  studentId,
  studentName,
  credits,
  expandedCreditId,
}: {
  studentId: string;
  studentName: string;
  credits: StudentCredit[];
  expandedCreditId?: string;
}) {
  return (
    <div data-credit-list="true" className="min-w-0">
      <CreditSummary credits={credits} />

      <section data-credit-ledger="true" className="mt-6 min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--linha)] pb-3">
          <h2 className="text-[24px] font-extrabold tracking-[-0.03em]">
            Créditos de {studentName}
          </h2>
          <Link href={`/alunos/${studentId}`} className="btn btn-txt peq min-h-11">
            Ver perfil
          </Link>
        </div>

        {credits.length === 0 ? (
          <StatePanel
            kind="empty"
            title="Nenhum crédito ainda"
            body="Conceda um crédito quando esta aluna precisar de uma reposição."
          />
        ) : (
          <ul className="m-0 list-none p-0">
            {credits.map((credit) => (
              <li
                key={credit.id}
                data-credit-id={credit.id}
                data-credit-source={credit.source}
                data-credit-status={credit.status}
                className="border-b border-[var(--linha)] py-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-[16px] font-extrabold">
                      {creditSourceLabel(credit.source)}
                    </h3>
                    <p className="mt-1 text-[13px] text-[color:var(--cinza)]">
                      Gerado em {formatCreditDate(credit.generatedAt)} · Vence em {formatCreditDate(credit.expiresAt)}
                    </p>
                  </div>
                  <Chip variant={credit.status === "DISPONIVEL" ? "pes" : "cl"}>
                    {creditStatusLabel(credit.status)}
                  </Chip>
                </div>

                <CreditChangeForms creditId={credit.id} status={credit.status} />
                <TransactionHistory
                  credit={credit}
                  expanded={expandedCreditId === credit.id}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
