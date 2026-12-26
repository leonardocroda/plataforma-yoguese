// Resumo compacto de creditos acima do calendario unico do aluno (ALUC-04,
// ALUC-05, ALUC-09, ALUC-11): contagem de disponiveis, rotulo por quantidade e
// dica de vencimento da leitura existente. Sem creditos mostra a orientacao e
// falha de leitura vira nota compacta, nunca um estado de erro da pagina.

export type StudentCreditsSummaryData = {
  count: number;
  expiryHint: string | null;
};

const ZERO_GUIDANCE =
  "Faltas avisadas com 24 horas ou mais geram crédito de reposição.";

export function StudentCreditsSummary({
  summary,
}: {
  /** `null` significa falha na leitura do resumo. */
  summary: StudentCreditsSummaryData | null;
}) {
  if (summary === null) {
    return (
      <section
        aria-label="Créditos disponíveis"
        data-testid="credits-summary"
        className="flex flex-wrap items-center gap-4 rounded-[var(--r-lg)] border border-[var(--linha)] bg-[var(--pena)] px-[22px] py-[18px]"
      >
        <span className="flex h-14 w-14 flex-none items-center justify-center rounded-full border border-[var(--linha)] bg-[var(--papel-2)] text-[28px] font-extrabold tracking-[-0.03em] text-[color:var(--cinza)]">
          –
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14.5px] text-[color:var(--cinza)]">
            Não foi possível carregar seus créditos agora.
          </p>
        </div>
      </section>
    );
  }

  const creditLabel =
    summary.count === 1 ? "crédito disponível" : "créditos disponíveis";
  const hint =
    summary.count === 0 ? ZERO_GUIDANCE : summary.expiryHint;

  return (
    <section
      aria-label="Créditos disponíveis"
      data-testid="credits-summary"
      className="flex flex-wrap items-center gap-4 rounded-[var(--r-lg)] border border-[var(--linha)] bg-[var(--pena)] px-[22px] py-[18px]"
    >
      <span
        aria-hidden="true"
        className="flex h-14 w-14 flex-none items-center justify-center rounded-full border border-[var(--preto)] bg-[var(--pessego)] text-[28px] font-extrabold tracking-[-0.03em]"
      >
        {summary.count}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-bold leading-tight text-[color:var(--preto)]">
          {creditLabel}
        </p>
        {hint ? (
          <p className="mt-0.5 text-[15px] text-[color:var(--cinza)]">
            {hint}
          </p>
        ) : null}
      </div>
    </section>
  );
}
