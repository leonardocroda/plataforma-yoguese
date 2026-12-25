import { formatGradeDate, hourLabel } from "../../../../modules/bookings/domain/presentation";
import {
  creditSourceLabel,
  creditStatusLabel,
  creditTransactionLabel,
} from "../../../../modules/credits/domain/labels";
import { formatLongDate } from "../../../../modules/student-area/domain/presentation";
import type { StudentCreditsView as StudentCreditsViewModel } from "../../../../modules/student-area/services/credits";
import {
  PageHeader,
  StatePanel,
} from "../../../../modules/ui/components/admin-primitives";
import { StudentPage } from "../student-page";

// Meus creditos (ALUV-36, ALUV-37, ALUV-44, ALUV-45, ALUV-46, ALUV-53):
// cabecalho e paineis leves no padrao administrativo. Preserva resumo dos
// disponiveis, vencimento, status efetivo, origem, datas, uso e historico de
// cada credito, sem estado vazio parecido com erro.

/** Cartao de um credito com detalhes e historico, separado para testes. */
export function CreditCard({ credit }: { credit: StudentCreditsViewModel["credits"][number] }) {
  return (
    <li
      data-testid="credit-card"
      className="rounded-[var(--r-lg)] border border-[var(--linha)] bg-[var(--pena)] p-5 sm:p-6"
    >
      <p className="text-[20px] font-extrabold tracking-[-0.02em]">
        {creditStatusLabel(credit.status)}
      </p>
      <p className="mt-1 text-[15px] text-[color:var(--cinza)]">
        Origem: {creditSourceLabel(credit.source)}
      </p>
      <p className="mt-1 text-[15px] text-[color:var(--grafite)]">
        Gerado em {formatGradeDate(credit.generatedAt)}, válido até{" "}
        {formatGradeDate(credit.expiresAt)}
      </p>
      {credit.usedOccurrence ? (
        <p className="mt-3 rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--papel)] p-3 text-[15px]">
          Usado na aula de {formatLongDate(credit.usedOccurrence.date)}, às{" "}
          {hourLabel(credit.usedOccurrence.startTime)} -{" "}
          {credit.usedOccurrence.classTypeName}.
        </p>
      ) : null}
      {credit.transactions.length > 0 ? (
        <div className="mt-4 border-t border-[var(--linha)] pt-4">
          <h3 className="text-[16px] font-extrabold tracking-[-0.02em]">Histórico</h3>
          <ul className="mt-1 divide-y divide-[var(--linha)]">
            {credit.transactions.map((transaction) => (
              <li key={transaction.id} className="py-2 text-[15px]">
                {creditTransactionLabel(transaction.action)},{" "}
                {formatGradeDate(transaction.createdAt)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </li>
  );
}

/** Composicao visual da tela de creditos, separada da leitura para testes. */
export function StudentCreditsView({ view }: { view: StudentCreditsViewModel }) {
  const empty = view.credits.length === 0;
  const creditLabel =
    view.count === 1 ? "crédito disponível" : "créditos disponíveis";

  return (
    <StudentPage>
      <PageHeader
        title="Meus créditos"
        description="Créditos de reposição, origem e histórico de uso."
      />

      {empty ? (
        <StatePanel
          kind="empty"
          title="Você não tem créditos agora"
          body="Faltas avisadas com 24 horas ou mais geram crédito de reposição."
        />
      ) : (
        <>
          <section
            aria-label="Créditos disponíveis"
            data-testid="credits-summary"
            className="flex flex-wrap items-center gap-4 rounded-[var(--r-lg)] border border-[var(--linha)] bg-[var(--pena)] p-5"
          >
            <span
              aria-hidden="true"
              className="flex h-14 w-14 flex-none items-center justify-center rounded-full border border-[var(--preto)] bg-[var(--pessego)] text-[28px] font-extrabold tracking-[-0.03em]"
            >
              {view.count}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[17px] font-bold leading-tight text-[color:var(--preto)]">
                {creditLabel}
              </p>
              {view.expiryHint ? (
                <p className="mt-1 text-[15px] text-[color:var(--cinza)]">
                  {view.expiryHint}
                </p>
              ) : null}
            </div>
          </section>

          <ul className="flex flex-col gap-3">
            {view.credits.map((credit) => (
              <CreditCard key={credit.id} credit={credit} />
            ))}
          </ul>
        </>
      )}
    </StudentPage>
  );
}
