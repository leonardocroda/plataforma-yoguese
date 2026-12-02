import Link from "next/link";

import { listPlansAction } from "../../../modules/plans/actions";
import { formatPlanPrice } from "../../../modules/plans/domain/presentation";
import type { Plan } from "../../../modules/plans/services/plans";
import {
  PageHeader,
  StatePanel,
} from "../../../modules/ui/components/admin-primitives";
import { Chip } from "../../../modules/ui/components/kit";
import { ResponsiveWorkflow } from "../../../modules/ui/components/responsive-workflow";
import { CreatePlanForm, PlanCardForms } from "./plan-forms";

export const dynamic = "force-dynamic";

type PlanSearchParams = { nova?: string | string[]; editar?: string | string[] };
function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? undefined : value;
}

function PlanRows({ items, emptyTitle }: { items: Plan[]; emptyTitle: string }) {
  if (items.length === 0) return <StatePanel kind="empty" title={emptyTitle} />;
  return (
    <ul className="m-0 grid list-none gap-3 p-0">
      {items.map((plan) => (
        <li
          key={plan.id}
          data-plan-id={plan.id}
          className={`rounded-[var(--r-md)] border p-4 ${
            plan.status === "ATIVO"
              ? "border-[var(--linha)] bg-[var(--pena)]"
              : "border-dashed border-[var(--linha)]"
          }`}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-[19px] font-extrabold tracking-[-0.02em]">{plan.name}</h3>
                <Chip variant={plan.status === "ATIVO" ? undefined : "cl"}>
                  {plan.status === "ATIVO" ? "Ativo" : "Inativo"}
                </Chip>
              </div>
              <p className="tnum mt-2 text-[19px] font-extrabold">{formatPlanPrice(plan.price)}</p>
              <p className="mt-1 text-[13.5px] text-[color:var(--cinza)]">
                {plan.weeklyFrequency} {plan.weeklyFrequency === 1 ? "aula por semana" : "aulas por semana"}
                {plan.description ? ` · ${plan.description}` : ""}
              </p>
            </div>
            <Link className="btn btn-txt peq min-h-11 self-start" href={`/planos?editar=${plan.id}`}>
              Editar
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Lista primeiro; criacao e edicao existem apenas na URL escolhida. */
export default async function AdminPlansPage({
  searchParams,
}: {
  searchParams: Promise<PlanSearchParams>;
}) {
  const [params, plans] = await Promise.all([searchParams, listPlansAction()]);
  const editId = single(params.editar)?.trim();
  const editingPlan = editId ? plans.find((plan) => plan.id === editId) : undefined;
  const showCreate = !editId && single(params.nova) === "1";
  const hasWorkflow = Boolean(editingPlan || showCreate);
  const active = plans.filter((plan) => plan.status === "ATIVO");
  const inactive = plans.filter((plan) => plan.status === "INATIVO");

  const overview = (
    <div data-plan-list="true">
      <PageHeader
        title="Planos"
        description="Consulte valores e frequência antes de criar ou alterar um plano."
        action={!hasWorkflow ? (
          <Link className="btn btn-prim" href="/planos?nova=1">Novo plano</Link>
        ) : undefined}
      />

      {editId && !editingPlan ? (
        <div className="mb-6">
          <StatePanel
            kind="empty"
            title="Plano não encontrado"
            body="O endereço não corresponde a um plano cadastrado. Nenhum outro plano foi selecionado."
          />
        </div>
      ) : null}

      <div className="grid gap-8">
        <section aria-labelledby="active-plans">
          <h2 id="active-plans" className="mb-3 text-[22px] font-extrabold">Planos ativos</h2>
          <PlanRows items={active} emptyTitle="Nenhum plano ativo" />
        </section>
        <section aria-labelledby="inactive-plans">
          <h2 id="inactive-plans" className="mb-3 text-[22px] font-extrabold">Planos inativos</h2>
          <PlanRows items={inactive} emptyTitle="Nenhum plano inativo" />
        </section>
      </div>
    </div>
  );

  return (
    <main>
      {editingPlan ? (
        <ResponsiveWorkflow
          title="Editar plano"
          closeHref="/planos"
          overview={overview}
          aside={<p className="text-[14px] text-[color:var(--cinza)]">{editingPlan.name} · {formatPlanPrice(editingPlan.price)}</p>}
        >
          <PlanCardForms
            key={editingPlan.id}
            planId={editingPlan.id}
            name={editingPlan.name}
            price={editingPlan.price}
            weeklyFrequency={editingPlan.weeklyFrequency}
            description={editingPlan.description}
            status={editingPlan.status}
          />
        </ResponsiveWorkflow>
      ) : showCreate ? (
        <ResponsiveWorkflow title="Novo plano" closeHref="/planos" overview={overview}>
          <CreatePlanForm />
        </ResponsiveWorkflow>
      ) : (
        overview
      )}
    </main>
  );
}
