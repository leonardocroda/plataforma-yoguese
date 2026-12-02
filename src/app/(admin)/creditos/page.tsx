import Link from "next/link";
import { listStudentCreditsAction } from "../../../modules/credits/actions";
import { listActiveStudents } from "../../../modules/students/services/students";
import { Button, Field } from "../../../modules/ui/components/kit";
import { CreditList } from "./credit-list";
import { GrantCreditForm } from "./credit-forms";

export const dynamic = "force-dynamic";

/**
 * Tela de creditos do aluno (CRD-39, CRD-40): o admin escolhe o aluno,
 * ve os creditos com geracao, vencimento, status, origem e as transacoes de
 * cada um, e concede, devolve ou cancela credito com motivo. Sem auth nesta
 * slice: o responsavel fica por rotulo (AD-016). A pele e a do admin do
 * guia: pena para os formularios, a lista em divisores e o status em chip.
 */
export default async function AdminCreditsPage({
  searchParams,
}: {
  searchParams: Promise<{ aluno?: string; acao?: string; credito?: string }>;
}) {
  // O client so e necessario em tempo de execucao: o build roda sem
  // DATABASE_URL configurada.
  const { db } = await import("../../../db");

  const params = await searchParams;
  const students = await listActiveStudents(db);
  const selected = students.find((student) => student.id === params.aluno);
  const student = selected ?? students[0];
  const credits = student ? await listStudentCreditsAction(student.id) : [];

  return (
    <main>
      <header className="mb-6">
        <h1 className="text-[34px]">Créditos de reposição</h1>
        <p className="mt-1.5 max-w-[48em] text-[15px] text-[color:var(--cinza)]">
          Conceda, devolva ou cancele um crédito de reposição com motivo e
          acompanhe as transações.
        </p>
      </header>

      <form method="get" className="max-w-[430px]">
        <Field label="Aluno" id="credito-aluno">
          <select
            id="credito-aluno"
            name="aluno"
            defaultValue={student?.id ?? ""}
          >
            {students.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </Field>
        <Button type="submit" variant="sec" small>
          Abrir créditos
        </Button>
      </form>

      {students.length === 0 ? (
        <p className="mt-6 text-[15px] text-[color:var(--cinza)]">
          Nenhum aluno ativo cadastrado.
        </p>
      ) : null}

      {student ? (
        <section className="mt-8">
          {params.acao === "conceder" ? (
            <div className="mt-3 max-w-[430px] rounded-[var(--r-lg)] border border-[var(--linha)] bg-[var(--pena)] p-5">
              <h3 className="text-[20px]">Conceder crédito</h3>
              <GrantCreditForm studentId={student.id} />
            </div>
          ) : (
            <Link
              className="btn btn-prim mt-3 inline-flex"
              href={`/creditos?aluno=${student.id}&acao=conceder`}
            >
              Conceder crédito
            </Link>
          )}

          <div className="mt-6">
            <CreditList
              studentId={student.id}
              studentName={student.name}
              credits={credits}
              expandedCreditId={params.credito}
            />
          </div>
        </section>
      ) : null}
    </main>
  );
}
