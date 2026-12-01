import type { ReactNode } from "react";

import { Icon } from "./icon";

// Primitivas de pagina do admin: titulo e acao, filtros GET e estados de
// leitura. Sao presentacionais, sem estado proprio; a rota decide os dados e a
// copia, e cada estado tem forma distinta para nao confundir vazio com falha.
export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[30px] font-extrabold tracking-[-0.04em] text-[color:var(--preto)] lg:text-[34px]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 text-[15px] text-[color:var(--cinza)]">
            {description}
          </p>
        ) : null}
      </div>
      {action ? (
        <div className="flex flex-wrap items-center gap-3 [&_.btn]:min-h-[44px]">
          {action}
        </div>
      ) : null}
    </header>
  );
}

export function FilterBar({
  action,
  activeCount = 0,
  clearHref,
  children,
}: {
  action?: string;
  activeCount?: number;
  clearHref?: string;
  children: ReactNode;
}) {
  return (
    <form
      method="get"
      action={action}
      role="search"
      aria-label="Filtros"
      className="mb-6 flex flex-col gap-3 rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)] p-3 sm:p-4"
    >
      <div className="flex min-w-0 flex-wrap items-end gap-3">{children}</div>
      {activeCount > 0 ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="chip pes">
            {activeCount} {activeCount === 1 ? "filtro ativo" : "filtros ativos"}
          </span>
          {clearHref ? (
            <a className="btn btn-txt peq" href={clearHref}>
              Limpar filtros
            </a>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}

export type StatePanelKind = "loading" | "empty" | "error";

const DEFAULT_COPY: Record<StatePanelKind, { title: string; body: string }> = {
  loading: {
    title: "Carregando",
    body: "Buscando as informações do estúdio.",
  },
  empty: {
    title: "Nada por aqui",
    body: "Não há registros para mostrar.",
  },
  error: {
    title: "Não foi possível carregar",
    body: "A leitura falhou. Tente de novo em instantes.",
  },
};

export function StatePanel({
  kind,
  title,
  body,
  retryHref,
}: {
  kind: StatePanelKind;
  title?: string;
  body?: string;
  retryHref?: string;
}) {
  const copy = DEFAULT_COPY[kind];
  const loading = kind === "loading";
  const error = kind === "error";

  return (
    <section
      data-state={kind}
      role={error ? "alert" : loading ? "status" : undefined}
      aria-busy={loading ? true : undefined}
      className={
        error
          ? "flex flex-col items-start gap-2 rounded-[var(--r-lg)] border border-[color:var(--erro)] bg-[var(--erro-claro)] p-5 text-[color:var(--erro)]"
          : "flex flex-col items-start gap-2 rounded-[var(--r-lg)] border border-[var(--linha)] bg-[var(--pena)] p-5 text-[color:var(--preto)]"
      }
    >
      <Icon name={error ? "fechar" : loading ? "turmas" : "busca"} />
      <h2 className="text-[20px] font-extrabold tracking-[-0.02em]">
        {title ?? copy.title}
      </h2>
      <p className="text-[15px]">{body ?? copy.body}</p>
      {error ? (
        <a className="btn btn-sec peq mt-2" href={retryHref ?? ""}>
          Tentar de novo
        </a>
      ) : null}
    </section>
  );
}
