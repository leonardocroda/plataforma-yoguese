import { formatGradeDate, hourLabel } from "../../../../modules/bookings/domain/presentation";
import type {
  StudentFixedEnrollment,
  StudentProfile,
} from "../../../../modules/students/services/students";

// Meu perfil somente leitura (ALU-95 a ALU-97): mostra apenas os dados do
// proprio aluno da sessao, sem nenhum controle de edicao ou acao de escrita.
// Dados ausentes caem em "nao informado" ou no estado vazio claro.

const WEEKDAYS = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
] as const;

type ProfileViewData = {
  student: Pick<
    StudentProfile["student"],
    "name" | "phone" | "email" | "birthDate" | "enrollmentDate"
  >;
  plan: Pick<NonNullable<StudentProfile["plan"]>, "name"> | null;
  fixedEnrollments: Pick<
    StudentFixedEnrollment,
    "id" | "classTypeName" | "weekday" | "startTime" | "endTime"
  >[];
};

function valueOrMissing(value: string | null | undefined): string {
  return value && value.trim() !== "" ? value : "não informado";
}

function dateOrMissing(value: string | null | undefined): string {
  return value && value.trim() !== "" ? formatGradeDate(value) : "não informado";
}

/** Composicao visual do perfil, separada da leitura para testes. */
export function StudentProfileView({ data }: { data: ProfileViewData }) {
  const { student, plan, fixedEnrollments } = data;

  return (
    <div className="mx-auto flex w-full max-w-[760px] min-w-0 flex-col gap-8 pb-4">
      <header>
        <h1 className="text-[34px] font-extrabold leading-[0.95] tracking-[-0.04em]">
          Meu perfil
        </h1>
      </header>

      <section aria-labelledby="profile-data-heading">
        <h2
          id="profile-data-heading"
          className="border-b-2 border-[var(--preto)] pb-3 text-[28px] font-extrabold tracking-[-0.03em]"
        >
          Seus dados
        </h2>
        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-[14px] font-semibold text-[color:var(--cinza)]">Nome</dt>
            <dd className="mt-1 text-[17px] font-semibold">{valueOrMissing(student.name)}</dd>
          </div>
          <div>
            <dt className="text-[14px] font-semibold text-[color:var(--cinza)]">Telefone</dt>
            <dd className="mt-1 text-[17px]">{valueOrMissing(student.phone)}</dd>
          </div>
          <div>
            <dt className="text-[14px] font-semibold text-[color:var(--cinza)]">E-mail</dt>
            <dd className="mt-1 break-words text-[17px]">{valueOrMissing(student.email)}</dd>
          </div>
          <div>
            <dt className="text-[14px] font-semibold text-[color:var(--cinza)]">Data de nascimento</dt>
            <dd className="mt-1 text-[17px]">{dateOrMissing(student.birthDate)}</dd>
          </div>
          <div>
            <dt className="text-[14px] font-semibold text-[color:var(--cinza)]">Plano</dt>
            <dd className="mt-1 text-[17px]">{valueOrMissing(plan?.name)}</dd>
          </div>
          <div>
            <dt className="text-[14px] font-semibold text-[color:var(--cinza)]">Data de matrícula</dt>
            <dd className="mt-1 text-[17px]">{dateOrMissing(student.enrollmentDate)}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="profile-fixed-heading">
        <h2
          id="profile-fixed-heading"
          className="border-b-2 border-[var(--preto)] pb-3 text-[28px] font-extrabold tracking-[-0.03em]"
        >
          Aulas fixas ativas
        </h2>
        {fixedEnrollments.length === 0 ? (
          <p data-state="empty" className="mt-4 text-[15px] text-[color:var(--grafite)]">
            Nenhuma aula fixa ativa
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--linha)]">
            {fixedEnrollments.map((enrollment) => (
              <li key={enrollment.id} className="py-3">
                <p className="text-[17px] font-semibold">
                  {WEEKDAYS[enrollment.weekday] ?? "Dia"}, {hourLabel(enrollment.startTime)} -{" "}
                  {enrollment.classTypeName}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
