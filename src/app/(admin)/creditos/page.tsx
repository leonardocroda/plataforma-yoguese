import Link from "next/link";
import { listStudentCreditsAction } from "../../../modules/credits/actions";
import { filterAndSortStudents } from "../../../modules/students/domain/list";
import { listActiveStudents } from "../../../modules/students/services/students";
import {
  PageHeader,
  StatePanel,
} from "../../../modules/ui/components/admin-primitives";
import { Button, Field } from "../../../modules/ui/components/kit";
import { ResponsiveWorkflow } from "../../../modules/ui/components/responsive-workflow";
import { CreditList } from "./credit-list";
import { GrantCreditForm } from "./credit-forms";

export const dynamic = "force-dynamic";

type CreditSearchParams = {
  aluna?: string | string[];
  /** Alias do deep link anterior. */
  aluno?: string | string[];
  busca?: string | string[];
  search?: string | string[];
  acao?: string | string[];
  credito?: string | string[];
};

function singleParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? undefined : value;
}

function creditHref(studentId: string, action = false, creditId?: string): string {
  const params = new URLSearchParams({ aluna: studentId });
  if (action) params.set("acao", "conceder");
  if (creditId) params.set("credito", creditId);
  return `/creditos?${params.toString()}`;
}

/** Selecao explicita, resumo primeiro e formularios somente sob demanda. */
export default async function AdminCreditsPage({
  searchParams,
}: {
  searchParams: Promise<CreditSearchParams>;
}) {
  const { db } = await import("../../../db");
  const params = await searchParams;
  const allStudents = await listActiveStudents(db);
  const requestedStudentId =
    singleParam(params.aluna)?.trim() || singleParam(params.aluno)?.trim();
  const student = requestedStudentId
    ? allStudents.find((item) => item.id === requestedStudentId)
    : undefined;
  const search = (
    singleParam(params.busca) ?? singleParam(params.search) ?? ""
  ).trim();
  const studentChoices = student
    ? []
    : filterAndSortStudents(allStudents, search ? { search } : {});
  const credits = student ? await listStudentCreditsAction(student.id) : [];
  const requestedCreditId = singleParam(params.credito)?.trim();
  const expandedCreditId = credits.some((credit) => credit.id === requestedCreditId)
    ? requestedCreditId
    : undefined;
  const showGrant = Boolean(student && singleParam(params.acao) === "conceder");

  const selectedContent = student ? (
    <CreditList
      studentId={student.id}
      studentName={student.name}
      credits={credits}
      expandedCreditId={expandedCreditId}
    />
  ) : null;

  return (
    <main>
      <PageHeader
        title="Créditos"
        description="Crédito de reposição no contexto de cada aluna"
        action={student && !showGrant ? (
          <Link className="btn btn-prim" href={creditHref(student.id, true, expandedCreditId)}>
            Conceder crédito
          </Link>
        ) : undefined}
      />

      {student ? (
        <form method="get" action="/creditos" className="mb-6 max-w-[430px]">
          <Field label="Aluna" id="credito-aluna">
            <select id="credito-aluna" name="aluna" defaultValue={student.id}>
              {allStudents.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>
          <Button type="submit" variant="txt" small>
            Abrir créditos
          </Button>
        </form>
      ) : (
        <>
          <form
            method="get"
            action="/creditos"
            role="search"
            aria-label="Buscar aluna para créditos"
            className="mb-6 max-w-[560px]"
          >
            <Field label="Buscar aluna" id="credito-busca">
              <input
                id="credito-busca"
                name="busca"
                type="search"
                defaultValue={search}
                placeholder="Nome ou telefone"
              />
            </Field>
            <Button type="submit" variant="sec" small>
              Buscar
            </Button>
          </form>

          {requestedStudentId ? (
            <div className="mb-6">
              <StatePanel
                kind="empty"
                title="Aluna não encontrada"
                body="O endereço não corresponde a uma aluna ativa. Busque e escolha uma aluna abaixo."
              />
            </div>
          ) : null}

          <section aria-labelledby="credit-student-options">
            <h2 id="credit-student-options" className="mb-3 text-[22px] font-extrabold">
              Escolha uma aluna
            </h2>
            {studentChoices.length === 0 ? (
              <StatePanel
                kind="empty"
                title={search ? "Nenhuma aluna encontrada" : "Nenhuma aluna ativa cadastrada"}
                body={search
                  ? "Tente outro nome ou telefone, ou limpe a busca para ver todas as alunas."
                  : "Cadastre uma aluna ativa para administrar seus créditos."}
              />
            ) : (
              <ul className="m-0 grid list-none gap-3 p-0">
                {studentChoices.map((item) => (
                  <li key={item.id}>
                    <Link
                      data-credit-student={item.id}
                      href={creditHref(item.id)}
                      className="flex min-h-11 flex-wrap items-center justify-between gap-3 rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)] p-4"
                    >
                      <span className="min-w-0">
                        <strong className="block break-words">{item.name}</strong>
                        <span className="text-[14px] text-[color:var(--cinza)]">{item.phone}</span>
                      </span>
                      <span className="btn btn-txt peq">Ver créditos</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {student && selectedContent ? (
        showGrant ? (
          <ResponsiveWorkflow
            title="Conceder crédito"
            closeHref={creditHref(student.id, false, expandedCreditId)}
            overview={selectedContent}
            aside={<p className="text-[14px] text-[color:var(--cinza)]">{student.name}</p>}
          >
            <GrantCreditForm studentId={student.id} />
          </ResponsiveWorkflow>
        ) : (
          selectedContent
        )
      ) : null}
    </main>
  );
}
