import { formatGradeDate, hourLabel } from "../../../../modules/bookings/domain/presentation";
import {
  creditSourceLabel,
  creditStatusLabel,
  creditTransactionLabel,
} from "../../../../modules/credits/domain/labels";
import { formatLongDate } from "../../../../modules/student-area/domain/presentation";
import { getStudentCreditsView } from "../../../../modules/student-area/services/credits";
import { requireStudentPageActor } from "../../../../modules/student-area/services/session";
import type { StudentCreditsView } from "../../../../modules/student-area/services/credits";
import { StatePanel } from "../../../../modules/ui/components/admin-primitives";

// Meus creditos (ALU-87 a ALU-94): resumo dos disponiveis e lista dos
// creditos do proprio aluno com status efetivo, origem, datas, uso e
// historico. Falha de leitura vira estado de erro com tentativa.

export const dynamic = "force-dynamic";

/** Cartao de um credito com detalhes e historico, separado para testes. */
export function CreditCard({ credit }: { credit: StudentCreditsView["credits"][number] }) {
  return (
    <li data-testid="credit-card" className="rounded-[var(--r-lg)] border-2 border-[var(--preto)] p-5">
      <p className="text-[20px] font-extrabold tracking-[-0.02em]">
        {creditStatusLabel(credit.status)}
      </p>
      <p className="mt-1 text-[15px] text-[color:var(--grafite)]">
        Origem: {creditSourceLabel(credit.source)}
      </p>
      <p className="mt-1 text-[15px] text-[color:var(--grafite)]">
        Gerado em {formatGradeDate(credit.generatedAt)}, válido até{" "}
        {formatGradeDate(credit.expiresAt)}
      </p>
      {credit.usedOccurrence ? (
        <p className="mt-2 rounded-[var(--r-md)] bg-[var(--pena)] p-3 text-[15px]">
          Usado na aula de {formatLongDate(credit.usedOccurrence.date)}, às{" "}
          {hourLabel(credit.usedOccurrence.startTime)} -{" "}
          {credit.usedOccurrence.classTypeName}.
        </p>
      ) : null}
      {credit.transactions.length > 0 ? (
        <div className="mt-3">
          <h3 className="text-[16px] font-extrabold tracking-[-0.02em]">Histórico</h3>
          <ul className="mt-2 space-y-1">
            {credit.transactions.map((transaction) => (
              <li key={transaction.id} className="text-[15px]">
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
export function StudentCreditsView({ view }: { view: StudentCreditsView }) {
  const empty = view.credits.length === 0;

  return (
    <div className="mx-auto flex w-full max-w-[760px] min-w-0 flex-col gap-6 pb-4">
      <header>
        <h1 className="text-[34px] font-extrabold leading-[0.95] tracking-[-0.04em]">
          Meus créditos
        </h1>
      </header>

      {empty ? (
        <section data-state="empty" className="rounded-[var(--r-lg)] border-2 border-dashed border-[var(--grafite)] p-5 sm:p-6">
          <h2 className="text-[22px] font-extrabold tracking-[-0.02em]">
            Você não tem créditos agora
          </h2>
          <p className="mt-2 text-[15px] text-[color:var(--grafite)]">
            Faltas avisadas com 24 horas ou mais geram crédito de reposição.
          </p>
        </section>
      ) : (
        <>
          <section data-testid="credits-summary" className="rounded-[var(--r-lg)] border-2 border-[var(--preto)] p-5">
            <p className="text-[22px] font-extrabold tracking-[-0.02em]">
              {view.count} {view.count === 1 ? "crédito disponível" : "créditos disponíveis"}
            </p>
            {view.expiryHint ? (
              <p className="mt-1 text-[15px] text-[color:var(--grafite)]">{view.expiryHint}</p>
            ) : null}
          </section>

          <ul className="flex flex-col gap-4">
            {view.credits.map((credit) => (
              <CreditCard key={credit.id} credit={credit} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default async function StudentCreditsPage() {
  const { db } = await import("../../../../db");
  const actor = await requireStudentPageActor(db);
  if (!actor) return null;

  let view;
  try {
    view = await getStudentCreditsView(db, actor.studentId);
  } catch {
    return (
      <StatePanel
        kind="error"
        title="Não foi possível carregar os créditos"
        retryHref="/aluno/creditos"
      />
    );
  }

  return <StudentCreditsView view={view} />;
}
