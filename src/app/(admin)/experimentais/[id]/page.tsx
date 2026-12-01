import Link from "next/link";
import {
  STUDIO_TIMEZONE,
  studioDateTimeToInstant,
} from "../../../../modules/classes/domain/occurrences";
import { listActiveSlots } from "../../../../modules/classes/services/classes";
import {
  canCancel,
  canConvert,
  cancellationKeepsRight,
  canReschedule,
  occurrenceHasEnded,
} from "../../../../modules/experimentals/domain/rules";
import {
  EXPERIMENTAL_PRICE_CENTS,
  EXPERIMENTAL_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from "../../../../modules/experimentals/domain/validators";
import {
  getExperimental,
  listExperimentalOccurrences,
} from "../../../../modules/experimentals/services/experimentals";
import { listSelectablePlans } from "../../../../modules/plans/services/plans";
import {
  PageHeader,
  StatePanel,
} from "../../../../modules/ui/components/admin-primitives";
import { Chip } from "../../../../modules/ui/components/kit";
import { ExperimentalActions } from "./experimental-forms";

export const dynamic = "force-dynamic";

const sectionClass = "mt-6 min-w-0 border-t border-[var(--linha)] pt-4";
const headingClass = "mb-3 text-[22px] font-extrabold tracking-[-0.03em]";
const detailListClass = "grid gap-x-4 gap-y-2 text-[15px] sm:grid-cols-[10em_minmax(0,1fr)]";

function singleParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? undefined : value;
}

/** Somente a listagem local pode ser destino; o texto original fica intacto. */
function experimentalReturnHref(value: string | string[] | undefined): string {
  const candidate = singleParam(value);
  return candidate && /^\/experimentais(?:\?.*)?$/.test(candidate)
    ? candidate
    : "/experimentais";
}

function formatDate(value: Date): string {
  return value.toLocaleDateString("pt-BR", { timeZone: STUDIO_TIMEZONE });
}

function formatTime(value: Date): string {
  return value.toLocaleTimeString("pt-BR", {
    timeZone: STUDIO_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatMoment(value: Date | null): string {
  return value ? `${formatDate(value)} · ${formatTime(value)}` : "-";
}

function formatPrice(cents: number): string {
  return `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
}

function formatOccurrenceDate(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("pt-BR", {
    timeZone: "UTC",
  });
}

function formatOccurrenceTime(time: string): string {
  return time.slice(0, 5);
}

/** Dados e ações da solicitação, com o retorno completo ao recorte de origem. */
export default async function ExperimentalDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const [{ id }, requestedReturn] = await Promise.all([params, searchParams]);
  const returnHref = experimentalReturnHref(requestedReturn.from);

  // O client só é necessário em runtime: o build não exige DATABASE_URL.
  const { db } = await import("../../../../db");
  const detail = await getExperimental(db, { experimentalId: id });

  if (!detail.ok) {
    return (
      <main>
        <StatePanel
          kind="empty"
          title="Solicitação não encontrada"
          body="O endereço não corresponde a uma experimental existente."
        />
        <a href={returnHref} className="btn btn-txt peq mt-3 min-h-11">
          Voltar para experimentais
        </a>
      </main>
    );
  }

  const { experimental, occurrence, convertedStudent, reschedules } = detail.value;
  const now = new Date();
  const startsAt = studioDateTimeToInstant(occurrence.date, occurrence.startTime);
  const endsAt = studioDateTimeToInstant(occurrence.date, occurrence.endTime);
  const hoursBeforeStart = (startsAt.getTime() - now.getTime()) / 3_600_000;
  const cancelLosesRight = !cancellationKeepsRight(hoursBeforeStart);
  const cancelAvailable = now.getTime() < startsAt.getTime();
  const noShowAvailable = now.getTime() >= startsAt.getTime();
  const conversionAvailable = canConvert(experimental.status) && occurrenceHasEnded(endsAt, now);

  const occurrences = canCancel(experimental.status) || canReschedule(experimental.status)
    ? await listExperimentalOccurrences(db, {}, now)
    : [];
  const plans = conversionAvailable
    ? (await listSelectablePlans(db)).map((plan) => ({ id: plan.id, name: plan.name }))
    : [];
  const schedules = conversionAvailable
    ? (await listActiveSlots(db)).map((slot) => ({
        id: slot.id,
        weekday: slot.weekday,
        startTime: slot.startTime,
        classTypeName: slot.classTypeName,
      }))
    : [];

  return (
    <main>
      <div className="min-w-0">
        <PageHeader
          title={experimental.name}
          description={`Aula experimental · ${formatPrice(EXPERIMENTAL_PRICE_CENTS)}`}
          action={
            <a href={returnHref} className="btn btn-sec peq min-h-11">
              Voltar para experimentais
            </a>
          }
        />

        <section data-detail-section="summary" aria-labelledby="experimental-summary" className={sectionClass}>
          <h2 id="experimental-summary" className={headingClass}>Solicitação</h2>
          <dl className={detailListClass}>
            <dt className="text-[color:var(--cinza)]">Nome</dt>
            <dd className="min-w-0 break-words">{experimental.name}</dd>
            <dt className="text-[color:var(--cinza)]">Telefone</dt>
            <dd>{experimental.phone}</dd>
            <dt className="text-[color:var(--cinza)]">Modalidade</dt>
            <dd>{occurrence.classTypeName}</dd>
            <dt className="text-[color:var(--cinza)]">Data e horário</dt>
            <dd className="tnum">
              {formatOccurrenceDate(occurrence.date)} · {formatOccurrenceTime(occurrence.startTime)}
            </dd>
          </dl>
          <p className="mt-4 text-[13.5px] text-[color:var(--cinza)]">Declaração de saúde</p>
          <p className="mt-1 text-[15px]">{experimental.healthDeclaration}</p>
        </section>

        <section data-detail-section="status" aria-labelledby="experimental-status" className={sectionClass}>
          <h2 id="experimental-status" className={headingClass}>Status e pagamento</h2>
          <dl className={detailListClass}>
            <dt className="text-[color:var(--cinza)]">Solicitação</dt>
            <dd>
              <Chip variant={experimental.status === "PENDENTE" ? undefined : "cl"}>
                {EXPERIMENTAL_STATUS_LABELS[experimental.status]}
              </Chip>
            </dd>
            <dt className="text-[color:var(--cinza)]">Pagamento</dt>
            <dd data-experimental-payment>
              {PAYMENT_STATUS_LABELS[experimental.paymentStatus]}
            </dd>
          </dl>
          {experimental.duplicateOfId ? (
            <div className="mt-4 rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)] p-4">
              <p className="text-[15px]">
                Esta tentativa duplicada é somente leitura. As ações ficam na solicitação canônica.
              </p>
              <a
                href={`/experimentais/${experimental.duplicateOfId}?from=${encodeURIComponent(returnHref)}`}
                className="btn btn-txt peq min-h-11"
              >
                Abrir solicitação canônica
              </a>
            </div>
          ) : null}
        </section>

        <div data-detail-section="actions" className="mt-6">
          <ExperimentalActions
            experimentalId={experimental.id}
            status={experimental.status}
            paymentStatus={experimental.paymentStatus}
            cancelLosesRight={cancelLosesRight}
            cancelAvailable={cancelAvailable}
            noShowAvailable={noShowAvailable}
            conversionAvailable={conversionAvailable}
            occurrences={occurrences.map((option) => ({
              classSlotId: option.classSlotId,
              date: option.date,
              label: `${option.classTypeName} · ${formatOccurrenceDate(option.date)} ${formatOccurrenceTime(option.startTime)} (${option.availableSpots} ${option.availableSpots === 1 ? "vaga" : "vagas"})`,
            }))}
            plans={plans}
            schedules={schedules}
          />
        </div>

        <section data-detail-section="history" aria-labelledby="experimental-history" className={sectionClass}>
          <h2 id="experimental-history" className={headingClass}>Histórico</h2>
          {convertedStudent ? (
            <div className="mb-5">
              <h3 className="mb-2 text-[17px] font-extrabold">Aluna convertida</h3>
              <p className="text-[15px]">
                <Link href={`/alunos/${convertedStudent.id}`} className="underline decoration-2 underline-offset-4">
                  {convertedStudent.name}
                </Link>{" "}
                · {convertedStudent.email}
              </p>
            </div>
          ) : null}

          <dl className={detailListClass}>
            <dt className="text-[color:var(--cinza)]">Solicitada em</dt>
            <dd className="tnum">{formatMoment(experimental.requestedAt)}</dd>
            <dt className="text-[color:var(--cinza)]">Aprovada em</dt>
            <dd className="tnum">{formatMoment(experimental.approvedAt)}</dd>
            <dt className="text-[color:var(--cinza)]">Cancelada em</dt>
            <dd className="tnum">{formatMoment(experimental.cancelledAt)}</dd>
            <dt className="text-[color:var(--cinza)]">Falta em</dt>
            <dd className="tnum">{formatMoment(experimental.noShowAt)}</dd>
            <dt className="text-[color:var(--cinza)]">Contato via WhatsApp em</dt>
            <dd className="tnum">{formatMoment(experimental.whatsappContactedAt)}</dd>
            <dt className="text-[color:var(--cinza)]">Realizada em</dt>
            <dd className="tnum">{formatMoment(experimental.attendedAt)}</dd>
          </dl>

          <h3 className="mb-2 mt-5 text-[17px] font-extrabold">Reagendamentos</h3>
          {reschedules.length > 0 ? (
            <ul className="m-0 list-none p-0 text-[15px]">
              {reschedules.map((entry) => (
                <li key={entry.id} className="border-t border-[var(--linha)] py-2 first:border-t-0">
                  {entry.reason} · {formatMoment(entry.rescheduledAt)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-[color:var(--cinza)]">Nenhum reagendamento registrado.</p>
          )}
        </section>
      </div>
    </main>
  );
}
