import Link from "next/link";

import { hourLabel } from "../../../modules/bookings/domain/presentation";
import type {
  ExperimentalBoard,
  ExperimentalBoardView,
} from "../../../modules/experimentals/domain/list";
import {
  EXPERIMENTAL_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from "../../../modules/experimentals/domain/validators";
import type { ExperimentalListItem } from "../../../modules/experimentals/services/experimentals";
import {
  PageHeader,
  StatePanel,
} from "../../../modules/ui/components/admin-primitives";
import { Chip } from "../../../modules/ui/components/kit";

export type ExperimentalListProps = {
  board: ExperimentalBoard<ExperimentalListItem>;
  view: ExperimentalBoardView;
  phone: string;
  detailHref: (experimentalId: string) => string;
};

function viewHref(view: ExperimentalBoardView, phone: string): string {
  const params = new URLSearchParams();
  if (view !== "agora") params.set("visao", view);
  if (phone) params.set("telefone", phone);
  const query = params.toString();
  return `/experimentais${query ? `?${query}` : ""}`;
}

function ExperimentalRow({
  experimental,
  href,
}: {
  experimental: ExperimentalListItem;
  href: string;
}) {
  const duplicate = experimental.status === "DUPLICADA";

  return (
    <li
      data-experimental-id={experimental.id}
      data-status={experimental.status}
      className="min-w-0 rounded-[var(--r-lg)] border border-[var(--linha)] bg-[var(--pena)] p-4"
    >
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 break-words text-[17px] font-extrabold tracking-[-0.02em]">
          {experimental.name}
        </p>
        <div className="flex flex-wrap gap-2">
          <Chip variant={experimental.status === "APROVADA" ? "pes" : duplicate ? "cl" : undefined}>
            {EXPERIMENTAL_STATUS_LABELS[experimental.status]}
          </Chip>
          {duplicate ? <Chip variant="cl">Somente leitura</Chip> : null}
        </div>
      </div>
      <p className="mt-2 text-[14px] text-[color:var(--cinza)]">
        {experimental.phone}
      </p>
      <p className="mt-1 text-[14px] text-[color:var(--cinza)]">
        <span className="tnum">
          {new Date(`${experimental.occurrence.date}T12:00:00Z`).toLocaleDateString(
            "pt-BR",
            { timeZone: "UTC" },
          )}{" "}
          · {hourLabel(experimental.occurrence.startTime)}
        </span>
        <br />
        {experimental.occurrence.classTypeName}
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--linha)] pt-3">
        <p className="text-[13.5px] text-[color:var(--cinza)]">
          Pagamento: {PAYMENT_STATUS_LABELS[experimental.paymentStatus]}
        </p>
        <a href={href} className="btn btn-txt peq min-h-11">
          Ver detalhe
        </a>
      </div>
    </li>
  );
}

function BoardSection({
  id,
  title,
  items,
  emptyTitle,
  emptyBody,
  detailHref,
}: {
  id: string;
  title: string;
  items: ExperimentalListItem[];
  emptyTitle: string;
  emptyBody: string;
  detailHref: (experimentalId: string) => string;
}) {
  return (
    <section data-section={id} aria-label={title} className="mt-6 min-w-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[22px] font-extrabold tracking-[-0.03em]">{title}</h2>
        <span className="chip cl">{items.length}</span>
      </div>
      {items.length > 0 ? (
        <ul className="m-0 grid list-none gap-3 p-0">
          {items.map((experimental) => (
            <ExperimentalRow
              key={experimental.id}
              experimental={experimental}
              href={detailHref(experimental.id)}
            />
          ))}
        </ul>
      ) : (
        <StatePanel kind="empty" title={emptyTitle} body={emptyBody} />
      )}
    </section>
  );
}

export function ExperimentalList({
  board,
  view,
  phone,
  detailHref,
}: ExperimentalListProps) {
  const searching = Boolean(phone);
  const operationalView = view === "agora" || view === "pendentes" || view === "proximas";

  return (
    <div data-experimental-list="true" className="min-w-0">
      <PageHeader
        title="Experimentais"
        description="Solicitações e próximas aulas"
      />

      <form method="get" action="/experimentais" role="search" aria-label="Buscar experimentais" className="mb-3">
        {view !== "agora" ? <input type="hidden" name="visao" value={view} /> : null}
        <label htmlFor="experimental-phone" className="sr-only">
          Buscar por telefone
        </label>
        <input
          id="experimental-phone"
          name="telefone"
          type="tel"
          defaultValue={phone}
          placeholder="Buscar por telefone"
          className="min-h-[50px] w-full min-w-0 rounded-[var(--r-md)] border border-[var(--preto)] bg-[var(--pena)] px-4"
        />
      </form>
      {searching ? (
        <p className="mb-3 text-[13px]">
          <Link href={viewHref(view, "")} className="btn btn-txt peq min-h-11">
            Limpar busca
          </Link>
        </p>
      ) : null}

      <nav
        aria-label="Visualizações de experimentais"
        className="inline-flex min-w-0 max-w-full flex-wrap gap-[2px] rounded-[13px] border border-[var(--linha)] bg-[var(--papel-2)] p-[3px]"
      >
        {([
          ["agora", "Agora", operationalView],
          ["historico", "Histórico", view === "historico"],
          ["todas", "Todas", view === "todas"],
        ] as const).map(([target, label, active]) => (
          <Link
            key={target}
            href={viewHref(target, phone)}
            aria-current={active ? "page" : undefined}
            className={`inline-flex min-h-11 min-w-[66px] items-center justify-center rounded-[10px] px-[13px] text-[14px] font-semibold max-[420px]:min-w-[60px] max-[420px]:px-[10px] ${active ? "bg-[var(--pena)] text-[var(--preto)]" : "mut"}`}
          >
            {label}
          </Link>
        ))}
      </nav>

      {searching ? (
        <BoardSection
          id="phone"
          title="Tentativas do telefone"
          items={board.items}
          emptyTitle="Nenhuma solicitação encontrada para este telefone"
          emptyBody="Confira o número ou limpe a busca para voltar à operação."
          detailHref={detailHref}
        />
      ) : view === "historico" ? (
        <BoardSection
          id="history"
          title="Histórico"
          items={board.items}
          emptyTitle="Nenhum histórico ainda"
          emptyBody="Solicitações encerradas e aulas passadas aparecem aqui."
          detailHref={detailHref}
        />
      ) : view === "todas" ? (
        <BoardSection
          id="all"
          title="Todas as solicitações"
          items={board.items}
          emptyTitle="Nenhuma solicitação de aula experimental ainda"
          emptyBody="As solicitações recebidas pelo site aparecem aqui."
          detailHref={detailHref}
        />
      ) : (
        <>
          {view !== "proximas" ? (
            <BoardSection
              id="pending"
              title="Pendentes de aprovação"
              items={board.pending}
              emptyTitle="Nenhuma pendência de aprovação"
              emptyBody="Novas solicitações aparecem aqui."
              detailHref={detailHref}
            />
          ) : null}
          {view !== "pendentes" ? (
            <BoardSection
              id="upcoming"
              title="Próximas confirmadas"
              items={board.upcoming}
              emptyTitle="Nenhuma próxima aula confirmada"
              emptyBody="Experimentais aprovadas de hoje em diante aparecem aqui."
              detailHref={detailHref}
            />
          ) : null}
        </>
      )}
    </div>
  );
}
