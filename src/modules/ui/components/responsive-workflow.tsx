import Link from "next/link";
import type { ReactNode } from "react";

import { Icon } from "./icon";

// Fluxo sob demanda: uma unica arvore de DOM. Abaixo de 1024px o overview sai
// do fluxo visual e o painel ocupa a pagina; a partir de 1024px o mesmo painel
// vira a coluna da direita, com borda. O fechar/voltar e um link de verdade,
// para deep links e o voltar do navegador continuarem valendo.
export function ResponsiveWorkflow({
  title,
  closeHref,
  closeLabel = "Agenda",
  aside,
  overview,
  children,
  detail = false,
}: {
  title: string;
  closeHref: string;
  /** Rotulo visivel do fecho no fluxo de detalhe; default preserva o admin. */
  closeLabel?: string;
  aside?: ReactNode;
  overview?: ReactNode;
  children: ReactNode;
  detail?: boolean;
}) {
  return (
    <section
      className={`grid gap-6 lg:items-start lg:gap-4 ${
        overview
          ? "lg:grid-cols-[minmax(0,1fr)_420px]"
          : "lg:max-w-[760px]"
      }`}
    >
      {overview ? (
        <div className="hidden min-w-0 lg:col-start-1 lg:block">
          {overview}
        </div>
      ) : null}

      <section
        data-workflow-panel="true"
        aria-labelledby="admin-workflow-title"
        className="min-w-0 lg:col-start-2 lg:rounded-[20px] lg:border lg:border-[var(--linha)] lg:bg-[var(--pena)] lg:p-[22px]"
      >
        {detail ? (
          <Link
            href={closeHref}
            aria-label={
              closeLabel === "Agenda" ? "Voltar para a Agenda" : undefined
            }
            className="mb-3 inline-flex min-h-11 items-center gap-2 font-semibold focus-visible:shadow-[var(--foco)] focus-visible:outline-none lg:hidden"
          >
            <Icon name="anterior" />
            {closeLabel}
          </Link>
        ) : (
          <div className="flex items-start justify-between gap-3">
            <h2
              id="admin-workflow-title"
              className="text-[24px] font-extrabold tracking-[-0.03em]"
            >
              {title}
            </h2>
            <Link
              href={closeHref}
              aria-label={`Fechar ${title} e voltar`}
              className="btn btn-txt peq flex min-h-11 flex-none items-center gap-2"
            >
              <Icon name="anterior" />
              Voltar
            </Link>
          </div>
        )}

        {aside ? <div className="mt-4">{aside}</div> : null}
        <div className="mt-4">{children}</div>
      </section>
    </section>
  );
}
