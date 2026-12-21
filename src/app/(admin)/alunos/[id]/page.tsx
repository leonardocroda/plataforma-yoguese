import Link from "next/link";
import { getStudentProfileAction } from "../../../../modules/students/actions";
import { getStudentAccessStateAction } from "../../../../modules/auth/student-access-actions";
import { todayInStudio } from "../../../../modules/classes/domain/occurrences";
import { buildGradeOccurrenceHref } from "../../../../modules/bookings/domain/calendar";
import { formatGradeDate } from "../../../../modules/bookings/domain/presentation";
import { Chip } from "../../../../modules/ui/components/kit";
import { StudentStatusButton } from "../student-forms";
import { EnrollmentsSection } from "./enrollment-forms";
import { StudentAccessCard } from "./student-access";

export const dynamic = "force-dynamic";

const statusLabel: Record<string, string> = {
  EXPERIMENTAL: "Experimental",
  AGUARDANDO_MATRICULA: "Aguardando matrícula",
  ATIVO: "Ativa",
  AVULSO: "Avulsa",
  INATIVO: "Inativa",
  ATIVA: "Ativa",
  CANCELADA: "Cancelada",
  FALTA: "Falta",
};

const bookingTypeLabel: Record<string, string> = {
  FIXED: "Fixa",
  MAKEUP: "Reposição",
  EXPERIMENTAL: "Experimental",
  SINGLE: "Avulsa",
};

const sectionClass = "border-t-2 border-t-[var(--preto)] pt-4";
const headingClass = "mb-2 text-[22px]";
const emptyClass = "text-[15px] text-[color:var(--cinza)]";
const listClass = "m-0 list-none p-0 text-[15px]";

function formatTime(value: string): string {
  return value.slice(0, 5);
}

function safeGradeReturnPath(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return undefined;
  return value === "/grade" || value?.startsWith("/grade?") ? value : undefined;
}

/** Identidade e próximas ações primeiro; o agregado STUD-08 permanece completo. */
export default async function StudentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const [{ id }, requestedFrom] = await Promise.all([params, searchParams]);
  const [profile, accessResult] = await Promise.all([
    getStudentProfileAction(id),
    // Erro de leitura do acesso nao quebra o restante do detalhe (ALU-08)
    getStudentAccessStateAction(id).catch(() => null),
  ]);
  const access = accessResult?.ok
    ? accessResult.value
    : { hasAccess: false, loginEmail: null };

  if (!profile.ok) {
    return (
      <div>
        <p className="text-[15px]">Aluna não encontrada.</p>
        <p className="mt-2 text-[14px]">
          <Link
            href="/alunos"
            className="underline decoration-2 underline-offset-4"
          >
            Voltar para alunas
          </Link>
        </p>
      </div>
    );
  }

  const { student, plan, fixedEnrollments, credits, bookings } = profile.value;
  const returnPath = safeGradeReturnPath(requestedFrom.from);

  return (
    <div>
      <header data-student-identity="true" className="mb-6">
        <p className="text-[13.5px] text-[color:var(--cinza)]">
          <Link
            href={returnPath ?? "/alunos"}
            className="inline-flex min-h-11 min-w-11 items-center underline decoration-2 underline-offset-4"
          >
            {returnPath ? "Voltar para a aula" : "Alunas"}
          </Link>
          {returnPath ? null : <> / {student.name}</>}
        </p>
        <h1 className="mt-1 text-[30px] lg:text-[34px]">{student.name}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Chip variant={student.status === "ATIVO" ? undefined : "cl"}>
            {statusLabel[student.status]}
          </Chip>
          <span className="text-[14px] text-[color:var(--cinza)]">
            {plan?.name ?? "Sem plano"} · {student.phone}
          </span>
        </div>
        <nav aria-label="Ações da aluna" className="mt-5 flex flex-wrap items-center gap-3">
          <Link className="btn btn-prim peq min-h-11" href={`/alunos?editar=${student.id}`}>
            Editar
          </Link>
          <Link className="btn btn-sec peq min-h-11" href={`/creditos?aluno=${student.id}`}>
            Ver créditos
          </Link>
          <StudentStatusButton
            studentId={student.id}
            status={student.status}
            hasPlan={Boolean(student.planId)}
          />
        </nav>
      </header>

      <div className="grid gap-8 xl:grid-cols-2">
        <section id="student-registration" className={sectionClass}>
          <h2 className={headingClass}>Dados cadastrais</h2>
          <dl className="grid grid-cols-1 gap-x-4 gap-y-1 text-[15px] sm:grid-cols-[9em_minmax(0,1fr)]">
            <dt className="text-[color:var(--cinza)]">Telefone</dt>
            <dd className="break-words">{student.phone}</dd>
            <dt className="text-[color:var(--cinza)]">E-mail</dt>
            <dd className="break-words">{student.email}</dd>
            <dt className="text-[color:var(--cinza)]">Nascimento</dt>
            <dd>
              {student.birthDate
                ? formatGradeDate(student.birthDate)
                : "Não informado"}
            </dd>
            <dt className="text-[color:var(--cinza)]">Matrícula</dt>
            <dd>{formatGradeDate(student.enrollmentDate)}</dd>
            <dt className="text-[color:var(--cinza)]">Status</dt>
            <dd>
              <Chip variant={student.status === "ATIVO" ? undefined : "cl"}>
                {statusLabel[student.status]}
              </Chip>
            </dd>
            <dt className="text-[color:var(--cinza)]">Plano</dt>
            {/* A aluna mantém o plano visível mesmo com ele inativo (PLAN-05). */}
            <dd>
              {plan
                ? `${plan.name} (${plan.status === "ATIVO" ? "Ativo" : "Inativo"})`
                : "Sem plano"}
            </dd>
            <dt className="text-[color:var(--cinza)]">Observações</dt>
            <dd className="break-words">{student.notes ?? "-"}</dd>
          </dl>
        </section>

        <StudentAccessCard
          studentId={student.id}
          hasAccess={access.hasAccess}
          loginEmail={access.loginEmail}
        />

        <section id="student-fixed-schedules" className={sectionClass}>
          <h2 className={headingClass}>Horários fixos ativos</h2>
          <EnrollmentsSection
            enrollments={fixedEnrollments.map((enrollment) => ({
              id: enrollment.id,
              classTypeName: enrollment.classTypeName,
              weekday: enrollment.weekday,
              startTime: enrollment.startTime,
              endTime: enrollment.endTime,
              startDate: enrollment.startDate,
            }))}
            today={todayInStudio(new Date())}
          />
        </section>

        <section id="student-credits" className={sectionClass}>
          <h2 className={headingClass}>Créditos disponíveis</h2>
          {credits.length === 0 ? (
            <p className={emptyClass}>Nenhum crédito disponível.</p>
          ) : (
            <ul className={listClass}>
              {credits.map((credit) => (
                <li
                  key={credit.id}
                  className="border-t border-t-[var(--linha)] py-2 first:border-t-0"
                >
                  Vence em {formatGradeDate(credit.expiresAt)} - origem{" "}
                  {credit.source} (gerado em {formatGradeDate(credit.generatedAt)})
                </li>
              ))}
            </ul>
          )}
        </section>

        <section id="student-history" className={sectionClass}>
          <h2 className={headingClass}>Histórico de reservas</h2>
          {bookings.length === 0 ? (
            <p className={emptyClass}>Nenhuma reserva registrada.</p>
          ) : (
            <ul className={listClass}>
              {bookings.map((booking) => {
                const gradeHref = buildGradeOccurrenceHref({
                  view: "dia",
                  date: booking.date,
                  occurrence: `${booking.classSlotId}|${booking.date}`,
                });
                const href = `${gradeHref}&from=${encodeURIComponent(`/alunos/${student.id}`)}`;
                return (
                  <li
                    key={booking.id}
                    className="border-t border-t-[var(--linha)] first:border-t-0"
                  >
                    <Link
                      data-student-history="true"
                      href={href}
                      aria-label={`Abrir reserva de ${formatGradeDate(booking.date)} na Agenda`}
                      className="block min-h-11 py-3 underline-offset-4 hover:underline"
                    >
                      {formatGradeDate(booking.date)} - {booking.classTypeName} das{" "}
                      {formatTime(booking.startTime)} às {formatTime(booking.endTime)} -{" "}
                      {bookingTypeLabel[booking.bookingType]} - {statusLabel[booking.status]}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
