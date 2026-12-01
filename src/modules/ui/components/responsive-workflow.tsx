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
  aside,
  overview,
  children,
}: {
  title: string;
  closeHref: string;
  aside?: ReactNode;
  overview?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      className={`grid gap-6 lg:items-start ${
        overview
          ? "lg:grid-cols-[minmax(0,1fr)_minmax(420px,480px)]"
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
        className="min-w-0 lg:col-start-2 lg:rounded-[var(--r-lg)] lg:border lg:border-[var(--linha)] lg:bg-[var(--pena)] lg:p-6"
      >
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

        {aside ? <div className="mt-4">{aside}</div> : null}
        <div className="mt-4">{children}</div>
      </section>
    </section>
  );
}
