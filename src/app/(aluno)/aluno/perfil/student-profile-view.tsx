import { formatGradeDate, hourLabel } from "../../../../modules/bookings/domain/presentation";
import type {
  StudentFixedEnrollment,
  StudentProfile,
} from "../../../../modules/students/services/students";
import { PageHeader } from "../../../../modules/ui/components/admin-primitives";
import { StudentPage } from "../student-page";

// Meu perfil somente leitura (ALUV-38, ALUV-39, ALUV-44, ALUV-45, ALUV-46,
// ALUV-53): cabecalho e paineis leves no padrao administrativo, mostrando
// somente os dados do proprio aluno da sessao, sem nenhum controle de edicao
// ou acao de escrita. Dados ausentes caem em "nao informado" ou no estado
// vazio claro.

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

function isMissing(value: string | null | undefined): boolean {
  return !value || value.trim() === "";
}

function valueOrMissing(value: string | null | undefined): string {
  return isMissing(value) ? "não informado" : (value as string);
}

function dateOrMissing(value: string | null | undefined): string {
  return isMissing(value) ? "não informado" : formatGradeDate(value as string);
}

function valueClass(value: string | null | undefined): string {
  return isMissing(value)
    ? "mt-1 text-[17px] text-[color:var(--cinza)]"
    : "mt-1 text-[17px]";
}

const FIELD_LABEL_CLASS =
  "text-[14px] font-semibold text-[color:var(--cinza)]";

/** Composicao visual do perfil, separada da leitura para testes. */
export function StudentProfileView({ data }: { data: ProfileViewData }) {
  const { student, plan, fixedEnrollments } = data;

  return (
    <StudentPage>
      <PageHeader
        title="Meu perfil"
        description="Seus dados e aulas fixas ativas."
      />

      <section
        aria-labelledby="profile-data-heading"
        className="rounded-[var(--r-lg)] border border-[var(--linha)] bg-[var(--pena)] p-5 sm:p-6"
      >
        <h2
          id="profile-data-heading"
          className="text-[20px] font-extrabold tracking-[-0.02em]"
        >
          Seus dados
        </h2>
        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className={FIELD_LABEL_CLASS}>Nome</dt>
            <dd className={valueClass(student.name)}>
              {valueOrMissing(student.name)}
            </dd>
          </div>
          <div>
            <dt className={FIELD_LABEL_CLASS}>Telefone</dt>
            <dd className={valueClass(student.phone)}>
              {valueOrMissing(student.phone)}
            </dd>
          </div>
          <div>
            <dt className={FIELD_LABEL_CLASS}>E-mail</dt>
            <dd className={`${valueClass(student.email)} break-words`}>
              {valueOrMissing(student.email)}
            </dd>
          </div>
          <div>
            <dt className={FIELD_LABEL_CLASS}>Data de nascimento</dt>
            <dd className={valueClass(student.birthDate)}>
              {dateOrMissing(student.birthDate)}
            </dd>
          </div>
          <div>
            <dt className={FIELD_LABEL_CLASS}>Plano</dt>
            <dd className={valueClass(plan?.name)}>{valueOrMissing(plan?.name)}</dd>
          </div>
          <div>
            <dt className={FIELD_LABEL_CLASS}>Data de matrícula</dt>
            <dd className={valueClass(student.enrollmentDate)}>
              {dateOrMissing(student.enrollmentDate)}
            </dd>
          </div>
        </dl>
      </section>

      <section
        aria-labelledby="profile-fixed-heading"
        className="rounded-[var(--r-lg)] border border-[var(--linha)] bg-[var(--pena)] p-5 sm:p-6"
      >
        <h2
          id="profile-fixed-heading"
          className="text-[20px] font-extrabold tracking-[-0.02em]"
        >
          Aulas fixas ativas
        </h2>
        {fixedEnrollments.length === 0 ? (
          <p
            data-state="empty"
            className="mt-3 text-[15px] text-[color:var(--grafite)]"
          >
            Nenhuma aula fixa ativa
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--linha)]">
            {fixedEnrollments.map((enrollment) => (
              <li key={enrollment.id} className="py-3">
                <p className="text-[17px] font-extrabold tracking-[-0.02em]">
                  {WEEKDAYS[enrollment.weekday] ?? "Dia"}, {hourLabel(enrollment.startTime)} -{" "}
                  {enrollment.classTypeName}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </StudentPage>
  );
}
