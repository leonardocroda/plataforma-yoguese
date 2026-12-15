import Link from "next/link";
import type { ReactNode } from "react";

import type { StudentListQuery } from "../../../modules/students/domain/list";
import type { StudentStatus } from "../../../modules/students/domain/validators";
import {
  FilterBar,
  PageHeader,
  StatePanel,
} from "../../../modules/ui/components/admin-primitives";
import { Icon } from "../../../modules/ui/components/icon";
import { Button, Chip } from "../../../modules/ui/components/kit";
import type { PlanOption } from "./student-forms";

export type StudentListItem = {
  id: string;
  name: string;
  phone: string;
  email: string;
  status: StudentStatus;
  planId: string | null;
  planName: string | null;
};

const STATUS_LABELS: Record<StudentStatus, string> = {
  ATIVO: "Ativa",
  AVULSO: "Avulsa",
  AGUARDANDO_MATRICULA: "Aguardando matrícula",
  EXPERIMENTAL: "Experimental",
  INATIVO: "Inativa",
};

function activeFilterCount(query: StudentListQuery): number {
  return [query.search, query.status, query.planId].filter(Boolean).length;
}

export function StudentList({
  students,
  plans,
  query,
  createHref,
  editHref,
  renderStatusAction,
  children,
}: {
  students: StudentListItem[];
  plans: PlanOption[];
  query: StudentListQuery;
  createHref: string;
  editHref: (studentId: string) => string;
  renderStatusAction?: (student: StudentListItem) => ReactNode;
  /** Workflow opcional sempre depois da lista; a rota só o monta sob demanda. */
  children?: ReactNode;
}) {
  const filterCount = activeFilterCount(query);
  const hasFilters = filterCount > 0;

  return (
    <div data-student-list="true" className="min-w-0 [&>header]:flex-row [&>header]:gap-3">
      <PageHeader
        title="Alunas"
        description="Cadastros, planos e horários."
        action={
          <Link className="btn btn-prim peq min-h-11" href={createHref}>
            <Icon name="adicionar" />
            Nova aluna
          </Link>
        }
      />

      <section aria-label="Alunas cadastradas" className="min-w-0">
        <FilterBar
          action="/alunos"
          activeCount={filterCount}
          clearHref={hasFilters ? "/alunos" : undefined}
        >
          <div className="w-full min-w-0">
            <label htmlFor="student-search" className="mb-1 block text-[13px] font-semibold">
              Buscar por nome ou telefone
            </label>
            <input
              id="student-search"
              name="search"
              type="search"
              defaultValue={query.search ?? ""}
              placeholder="Buscar por nome ou telefone"
              aria-describedby="student-search-help"
              className="min-h-11 w-full min-w-0 rounded-[var(--r-md)] border border-[var(--preto)] bg-[var(--pena)] px-3"
            />
            <p id="student-search-help" className="mt-1 text-[12px] text-[color:var(--cinza)]">
              Para buscar por e-mail, informe um endereço com @.
            </p>
          </div>
          <div className="min-w-0 flex-1">
            <label htmlFor="student-status" className="mb-1 block text-[13px] font-semibold">
              Status
            </label>
            <select
              id="student-status"
              name="status"
              defaultValue={query.status ?? ""}
              className="min-h-11 w-full max-w-full rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)] px-3"
            >
              <option value="">Todos</option>
              <option value="ATIVO">Ativas</option>
              <option value="AVULSO">Avulsas</option>
              <option value="AGUARDANDO_MATRICULA">Aguardando matrícula</option>
              <option value="EXPERIMENTAL">Experimentais</option>
              <option value="INATIVO">Inativas</option>
            </select>
          </div>
          <div className="min-w-0 flex-1">
            <label htmlFor="student-plan" className="mb-1 block text-[13px] font-semibold">
              Plano
            </label>
            <select
              id="student-plan"
              name="plano"
              defaultValue={query.planId ?? ""}
              className="min-h-11 w-full max-w-full rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)] px-3"
            >
              <option value="">Todos</option>
              {plans.map((plan) => (
                <option key={plan.id} value={plan.id}>{plan.name}</option>
              ))}
            </select>
          </div>
          <Button type="submit" variant="sec" small className="min-h-11 w-full sm:w-auto">
            Aplicar filtros
          </Button>
        </FilterBar>

        <p className="mb-2 text-[13px] text-[color:var(--cinza)]">
          {students.length} {students.length === 1 ? "aluna" : "alunas"}
          {hasFilters ? " neste resultado" : " · ativas primeiro"}
        </p>

        {students.length > 0 ? (
          <ul className="m-0 list-none divide-y divide-[var(--linha)] border-y border-[var(--linha)] p-0">
            {students.map((student) => (
              <li
                key={student.id}
                className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-4"
              >
                <div className="min-w-[180px] flex-1 break-words">
                  <p className="text-[17px] font-extrabold tracking-[-0.02em]">
                    {student.name}
                  </p>
                  <p className="mt-0.5 text-[13.5px] text-[color:var(--cinza)]">
                    {student.planName ?? "Sem plano"} · {student.phone}
                  </p>
                </div>
                <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
                  <Chip variant={student.status === "ATIVO" ? undefined : "cl"}>
                    {STATUS_LABELS[student.status]}
                  </Chip>
                  <Link
                    href={`/alunos/${student.id}`}
                    className="btn btn-txt peq min-h-11"
                  >
                    Ver perfil
                  </Link>
                  <Link
                    href={editHref(student.id)}
                    className="btn btn-txt peq min-h-11"
                  >
                    Editar
                  </Link>
                  {renderStatusAction?.(student)}
                </div>
              </li>
            ))}
          </ul>
        ) : hasFilters ? (
          <StatePanel
            kind="empty"
            title="Nenhuma aluna encontrada"
            body="Revise a busca ou limpe os filtros para ver todas as alunas."
          />
        ) : (
          <div>
            <StatePanel
              kind="empty"
              title="Nenhuma aluna cadastrada ainda"
              body="Cadastre a primeira aluna para começar."
            />
            <Link className="btn btn-prim peq mt-3 min-h-11" href={createHref}>
              Cadastre a primeira aluna
            </Link>
          </div>
        )}
      </section>

      {children}
    </div>
  );
}
