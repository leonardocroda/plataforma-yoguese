import { hourLabel } from "../../../../modules/bookings/domain/presentation";
import { formatLongDate } from "../../../../modules/student-area/domain/presentation";
import {
  occupancyDuckProps,
  type StudentCalendarOccurrence,
} from "../../../../modules/student-area/domain/calendar";
import { Chip } from "../../../../modules/ui/components/kit";
import { VacancyDucks } from "../../../../modules/ui/components/vacancy-ducks";
import { CancelMakeupAction } from "../cancel-makeup-action";
import { NoticeAction } from "../notice-action";
import { MakeupBookingAction } from "../repor/makeup-booking-action";

// Card/linha de ocorrencia do calendario do aluno (ALUV-18 a ALUV-21,
// ALUV-28, ALUV-30 a ALUV-35, ALUV-59 a ALUV-75): a propria aula usa acento
// pessego e borda preta; as demais ficam neutras. A ocupacao e sempre
// agregada em VacancyDucks, nunca por participantes. Somente a vista Dia
// recebe acoes, dentro do proprio card, reutilizando os fluxos existentes.

const DAY_ACTION_REGISTERED =
  "inline-flex min-h-[44px] items-center rounded-[var(--r-pill)] border-2 border-[var(--cinza)] px-[18px] text-[14.5px] font-semibold text-[color:var(--cinza)] opacity-70";

function statusChipVariant(
  label: string,
): "cl" | "pes" | "erro" | undefined {
  if (label === "Agendada") return "cl";
  if (label === "Cancelada") return "erro";
  if (label === "Bloqueada" || label === "Falta") return "pes";
  return undefined;
}

function cardToneClass(own: boolean): string {
  return own
    ? "border-[var(--preto)] bg-[var(--pessego)]"
    : "border-[var(--linha)] bg-[var(--pena)]";
}

function noticeMessageClass(status: "CANCELADA" | "FALTA"): string {
  return status === "CANCELADA"
    ? "mt-2 rounded-[var(--r-md)] bg-[var(--pena)] p-3 text-[14px]"
    : "mt-2 rounded-[var(--r-md)] border border-[var(--preto)] bg-[var(--pena)] p-3 text-[14px]";
}

function DayActions({
  occurrence,
}: {
  occurrence: StudentCalendarOccurrence;
}) {
  const hasRegistered =
    occurrence.own &&
    occurrence.ownTypeLabel === "Fixa" &&
    occurrence.noticeState === "registered";
  const canNotice =
    occurrence.own &&
    occurrence.ownTypeLabel === "Fixa" &&
    occurrence.noticeState === "can-notice";

  return (
    <div className="mt-3 flex flex-wrap items-start gap-2">
      {hasRegistered ? (
        <div>
          <button
            type="button"
            disabled
            aria-disabled="true"
            className={DAY_ACTION_REGISTERED}
          >
            Aviso registrado
          </button>
          {occurrence.notice ? (
            <p className={noticeMessageClass(occurrence.notice.status)}>
              {occurrence.notice.message}
            </p>
          ) : null}
        </div>
      ) : null}

      {canNotice ? (
        <NoticeAction
          classSlotId={occurrence.classSlotId}
          date={occurrence.date}
        />
      ) : null}

      {occurrence.cancelMakeupBookingId ? (
        <CancelMakeupAction bookingId={occurrence.cancelMakeupBookingId} />
      ) : null}

      {occurrence.makeupOption ? (
        <MakeupBookingAction
          classSlotId={occurrence.classSlotId}
          date={occurrence.date}
          creditId={occurrence.makeupOption.creditId}
        />
      ) : null}
    </div>
  );
}

/** Card de ocorrencia compacto (Semana) ou completo (Dia). */
export function StudentCalendarCard({
  occurrence,
  variant,
  selected = false,
}: {
  occurrence: StudentCalendarOccurrence;
  variant: "day" | "week";
  selected?: boolean;
}) {
  const ducks = occupancyDuckProps(occurrence.occupancy);
  const tone = selected
    ? "border-2 border-[var(--preto)] bg-[var(--pessego-claro)]"
    : cardToneClass(occurrence.own);
  const selectedClass = selected ? "is-selected" : "";

  if (variant === "week") {
    return (
      <article
        data-calendar-card="week"
        data-testid="calendar-card"
        data-own={occurrence.own ? "true" : "false"}
        aria-current={selected ? "true" : undefined}
        className={`flex min-w-0 flex-col gap-1.5 rounded-[var(--r-md)] border p-2.5 text-[12px] ${tone} ${selectedClass}`}
      >
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-1.5">
          <time className="tnum text-[13px] font-extrabold">
            {hourLabel(occurrence.startTime)}
          </time>
          {occurrence.statusLabel ? (
            <Chip variant={statusChipVariant(occurrence.statusLabel)}>
              {occurrence.statusLabel}
            </Chip>
          ) : null}
        </div>
        <p className="break-words text-[12.5px] font-bold leading-tight">
          {occurrence.classTypeName}
        </p>
        {occurrence.own && occurrence.ownTypeLabel ? (
          <p className="text-[11.5px] font-semibold text-[color:var(--grafite)]">
            {occurrence.ownTypeLabel}
          </p>
        ) : null}
        <span className="block">
          <VacancyDucks {...ducks} size="sm" />
        </span>
      </article>
    );
  }

  return (
    <article
      data-calendar-card="day"
      data-testid="calendar-card"
      data-own={occurrence.own ? "true" : "false"}
      aria-current={selected ? "true" : undefined}
      className={`flex items-start gap-3 rounded-[var(--r-md)] border p-4 ${tone} ${selectedClass}`}
    >
      <time className="tnum w-12 flex-none text-[20px] font-extrabold leading-[1.1] tracking-[-0.02em]">
        {hourLabel(occurrence.startTime)}
      </time>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <h2 className="min-w-0 break-words text-[17px] font-extrabold leading-tight tracking-[-0.02em]">
            {occurrence.classTypeName}
          </h2>
          {occurrence.statusLabel ? (
            <Chip variant={statusChipVariant(occurrence.statusLabel)}>
              {occurrence.statusLabel}
            </Chip>
          ) : null}
        </div>
        <p className="mt-1 text-[15px] text-[color:var(--cinza)]">
          {occurrence.own && occurrence.ownTypeLabel
            ? `${occurrence.ownTypeLabel} · ${formatLongDate(occurrence.date)}`
            : formatLongDate(occurrence.date)}
        </p>
        <div className="mt-2">
          <VacancyDucks {...ducks} size="sm" />
        </div>
        <DayActions occurrence={occurrence} />
      </div>
    </article>
  );
}
