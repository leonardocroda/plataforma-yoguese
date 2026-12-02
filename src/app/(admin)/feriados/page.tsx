import Link from "next/link";

import { partitionBlocks } from "../../../modules/classes/domain/blocks-list";
import { todayInStudio } from "../../../modules/classes/domain/occurrences";
import {
  listHolidays,
  listStudioClosures,
  type Holiday,
  type StudioClosure,
} from "../../../modules/classes/services/blocks";
import { formatGradeDate } from "../../../modules/bookings/domain/presentation";
import {
  FilterBar,
  PageHeader,
  StatePanel,
} from "../../../modules/ui/components/admin-primitives";
import { ResponsiveWorkflow } from "../../../modules/ui/components/responsive-workflow";
import {
  ClosureRowForms,
  CreateClosureForm,
  CreateHolidayForm,
  FeedbackHost,
  HolidayRowForms,
} from "./feriados-forms";

export const dynamic = "force-dynamic";

type Resource = "feriados" | "recessos";
type BlockSearchParams = {
  recurso?: string | string[];
  nova?: string | string[];
  editar?: string | string[];
  busca?: string | string[];
};
function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? undefined : value;
}
function blocksHref(
  resource: Resource,
  workflow?: { nova?: boolean; editar?: string },
  search = "",
): string {
  const params = new URLSearchParams();
  if (resource === "recessos") params.set("recurso", resource);
  if (search) params.set("busca", search);
  if (workflow?.nova) params.set("nova", "1");
  if (workflow?.editar) params.set("editar", workflow.editar);
  const suffix = params.toString();
  return `/feriados${suffix ? `?${suffix}` : ""}`;
}

function HolidayRows({ items, search }: { items: Holiday[]; search: string }) {
  if (items.length === 0) return <StatePanel kind="empty" title="Nenhum feriado neste grupo" />;
  return (
    <ul className="m-0 grid list-none gap-3 p-0">
      {items.map((holiday) => (
        <li key={holiday.id} data-holiday-id={holiday.id} className="rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="tnum font-extrabold">{formatGradeDate(holiday.date)}</p>
              <p className="text-[14px] text-[color:var(--cinza)]">{holiday.name}</p>
            </div>
            <Link className="btn btn-txt peq min-h-11" href={blocksHref("feriados", { editar: holiday.id }, search)}>
              Editar
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ClosureRows({ items, search }: { items: StudioClosure[]; search: string }) {
  if (items.length === 0) return <StatePanel kind="empty" title="Nenhum recesso neste grupo" />;
  return (
    <ul className="m-0 grid list-none gap-3 p-0">
      {items.map((closure) => (
        <li key={closure.id} data-closure-id={closure.id} className="rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="tnum font-extrabold">
                {formatGradeDate(closure.startDate)} a {formatGradeDate(closure.endDate)}
              </p>
              <p className="text-[14px] text-[color:var(--cinza)]">{closure.reason}</p>
            </div>
            <Link className="btn btn-txt peq min-h-11" href={blocksHref("recessos", { editar: closure.id }, search)}>
              Editar
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Feriados e recessos: operacao atual primeiro, historico pesquisavel depois. */
export default async function AdminBlocksPage({
  searchParams,
}: {
  searchParams: Promise<BlockSearchParams>;
}) {
  const { db } = await import("../../../db");
  const [params, holidays, closures] = await Promise.all([
    searchParams,
    listHolidays(db),
    listStudioClosures(db),
  ]);
  const resource: Resource = single(params.recurso) === "recessos" ? "recessos" : "feriados";
  const search = single(params.busca)?.trim() ?? "";
  const normalizedSearch = search.toLocaleLowerCase("pt-BR");
  const editId = single(params.editar)?.trim();
  const editingHoliday = resource === "feriados" && editId
    ? holidays.find((item) => item.id === editId)
    : undefined;
  const editingClosure = resource === "recessos" && editId
    ? closures.find((item) => item.id === editId)
    : undefined;
  const showCreate = !editId && single(params.nova) === "1";
  const hasWorkflow = Boolean(editingHoliday || editingClosure || showCreate);
  const groups = partitionBlocks({ holidays, closures }, todayInStudio());
  const filteredHolidays = holidays.filter((item) => item.name.toLocaleLowerCase("pt-BR").includes(normalizedSearch));
  const filteredClosures = closures.filter((item) => item.reason.toLocaleLowerCase("pt-BR").includes(normalizedSearch));
  const filtered = partitionBlocks(
    { holidays: filteredHolidays, closures: filteredClosures },
    todayInStudio(),
  );
  const closeHref = blocksHref(resource, undefined, search);

  const overview = (
    <div data-block-list="true">
      <PageHeader
        title="Feriados e recessos"
        description="Bloqueios atuais primeiro; o histórico continua pesquisável."
        action={!hasWorkflow ? (
          <Link className="btn btn-prim" href={blocksHref(resource, { nova: true }, search)}>
            {resource === "feriados" ? "Novo feriado" : "Novo recesso"}
          </Link>
        ) : undefined}
      />
      <FeedbackHost />

      <nav aria-label="Tipos de bloqueio" className="mb-6 flex flex-wrap gap-3">
        {(["feriados", "recessos"] as const).map((item) => (
          <Link
            key={item}
            href={blocksHref(item, undefined, search)}
            aria-current={resource === item ? "page" : undefined}
            className={resource === item ? "btn btn-prim" : "btn btn-sec"}
          >
            {item === "feriados" ? "Feriados" : "Recessos"}
          </Link>
        ))}
      </nav>

      <FilterBar action="/feriados" activeCount={search ? 1 : 0} clearHref={blocksHref(resource)}>
        {resource === "recessos" ? <input type="hidden" name="recurso" value="recessos" /> : null}
        <label className="grid gap-1 text-[13px] font-semibold">
          <span>Buscar no histórico</span>
          <input
            type="search"
            name="busca"
            defaultValue={search}
            aria-label="Buscar no histórico"
            className="min-h-11 rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)] px-3"
          />
        </label>
        <button type="submit" className="btn btn-sec peq min-h-11">Filtrar</button>
      </FilterBar>

      {resource === "feriados" && groups.holidays.upcoming[0] ? (
        <p data-next-block="true" className="mb-5 rounded-[var(--r-md)] bg-[var(--pessego-claro)] p-4 text-[15px] font-semibold">
          Próximo feriado: {formatGradeDate(groups.holidays.upcoming[0].date)} · {groups.holidays.upcoming[0].name}
        </p>
      ) : null}
      {resource === "recessos" && groups.closures.upcoming[0] ? (
        <p data-next-block="true" className="mb-5 rounded-[var(--r-md)] bg-[var(--pessego-claro)] p-4 text-[15px] font-semibold">
          Próximo recesso: {formatGradeDate(groups.closures.upcoming[0].startDate)} a {formatGradeDate(groups.closures.upcoming[0].endDate)} · {groups.closures.upcoming[0].reason}
        </p>
      ) : null}

      {editId && !editingHoliday && !editingClosure ? (
        <div className="mb-6">
          <StatePanel
            kind="empty"
            title={resource === "feriados" ? "Feriado não encontrado" : "Recesso não encontrado"}
            body="O endereço não corresponde a um registro cadastrado. Nenhum outro registro foi selecionado."
          />
        </div>
      ) : null}

      <div className="grid gap-8">
        <section data-block-group="upcoming" aria-labelledby="upcoming-blocks">
          <h2 id="upcoming-blocks" className="mb-3 text-[22px] font-extrabold">Atuais e próximos</h2>
          {resource === "feriados" ? (
            <HolidayRows items={filtered.holidays.upcoming} search={search} />
          ) : (
            <ClosureRows items={filtered.closures.upcoming} search={search} />
          )}
        </section>
        <section data-block-group="history" aria-labelledby="history-blocks">
          <h2 id="history-blocks" className="mb-3 text-[22px] font-extrabold">Histórico</h2>
          {resource === "feriados" ? (
            <HolidayRows items={filtered.holidays.history} search={search} />
          ) : (
            <ClosureRows items={filtered.closures.history} search={search} />
          )}
        </section>
      </div>
    </div>
  );

  return (
    <main>
      {editingHoliday ? (
        <ResponsiveWorkflow title="Editar feriado" closeHref={closeHref} overview={overview}>
          <HolidayRowForms key={editingHoliday.id} holiday={editingHoliday} />
        </ResponsiveWorkflow>
      ) : editingClosure ? (
        <ResponsiveWorkflow title="Editar recesso" closeHref={closeHref} overview={overview}>
          <ClosureRowForms key={editingClosure.id} closure={editingClosure} />
        </ResponsiveWorkflow>
      ) : showCreate && resource === "feriados" ? (
        <ResponsiveWorkflow title="Novo feriado" closeHref={closeHref} overview={overview}>
          <CreateHolidayForm />
        </ResponsiveWorkflow>
      ) : showCreate ? (
        <ResponsiveWorkflow title="Novo recesso" closeHref={closeHref} overview={overview}>
          <CreateClosureForm />
        </ResponsiveWorkflow>
      ) : (
        overview
      )}
    </main>
  );
}
