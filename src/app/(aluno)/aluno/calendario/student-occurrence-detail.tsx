import { todayInStudio } from "../../../../modules/classes/domain/occurrences";
import {
  occupancyDuckProps,
  type StudentCalendarOccurrence,
} from "../../../../modules/student-area/domain/calendar";
import {
  formatLongDate,
  formatWeekdayTime,
} from "../../../../modules/student-area/domain/presentation";
import { Chip } from "../../../../modules/ui/components/kit";
import { VacancyDucks } from "../../../../modules/ui/components/vacancy-ducks";
import { CancelMakeupAction } from "../cancel-makeup-action";
import { MakeupBookingAction } from "../makeup-booking-action";
import { NoticeAction } from "../notice-action";

const REGISTERED_BUTTON_CLASS =
  "inline-flex min-h-[44px] w-full items-center justify-center rounded-[var(--r-pill)] border-2 border-[var(--cinza)] px-[18px] text-[14.5px] font-semibold text-[color:var(--cinza)] opacity-70";

// Detalhe da aula selecionada no calendario do aluno (ALUC-16, ALUC-33 a
// ALUC-38, ALUC-42): informativo com dia/hora, modalidade, data longa, chip
// conforme o rotulo resolvido no dominio, ocupacao agregada em VacancyDucks e
// a propria reserva quando existe. As acoes existentes vivem aqui, com
// prioridade aviso registrado, aviso elegivel, cancelamento de reposicao e
// agendamento; leitura bloqueada ou passada nao oferece controles. Nenhuma
// lista de pessoas ou dado de outra conta aparece aqui.

function statusChipVariant(
  label: string,
): "cl" | "pes" | undefined {
  if (label === "Agendada") return "cl";
  if (label === "Bloqueada") return "pes";
  return undefined;
}

export function StudentOccurrenceDetail({
  occurrence,
  today = todayInStudio(),
}: {
  occurrence: StudentCalendarOccurrence;
  today?: string;
}) {
  const ducks = occupancyDuckProps(occurrence.occupancy);
  const availableSpots = occurrence.occupancy.availableSpots;
  const spotLabel =
    availableSpots === 1 ? "1 vaga livre" : `${availableSpots} vagas livres`;
  const blocked = occurrence.status === "BLOQUEADA";
  const past = occurrence.date < today;
  const interactiveAllowed =
    !blocked && !past && occurrence.status !== "CANCELADA";
  const showOwnReservation =
    occurrence.own &&
    occurrence.ownTypeLabel !== null &&
    occurrence.noticeState !== "registered";

  return (
    <article
      data-student-occurrence-detail="true"
      aria-labelledby="student-occurrence-title"
    >
      <h2
        id="student-occurrence-title"
        className="text-[24px] font-extrabold tracking-[-0.03em]"
      >
        {formatWeekdayTime(occurrence.date, occurrence.startTime)}
      </h2>
      <p className="mt-1 text-[14px] text-[color:var(--cinza)]">
        {occurrence.classTypeName} · {formatLongDate(occurrence.date)}
      </p>

      <section
        aria-label="Vagas da aula"
        className="my-[18px] rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--papel)] p-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-[16px] font-extrabold">{spotLabel}</h3>
          {occurrence.statusLabel ? (
            <Chip variant={statusChipVariant(occurrence.statusLabel)}>
              {occurrence.statusLabel}
            </Chip>
          ) : null}
        </div>
        <div className="mt-2.5">
          <VacancyDucks {...ducks} size="md" />
        </div>
      </section>

      {showOwnReservation && occurrence.ownTypeLabel ? (
        <section>
          <h3 className="mb-2 mt-[22px] text-[12px] font-bold uppercase tracking-[0.04em] text-[color:var(--cinza)]">
            Sua reserva
          </h3>
          <p className="text-[15px]">
            {occurrence.ownTypeLabel === "Fixa" ? (
              "Aula fixa do seu plano, com presença confirmada pela reserva ativa."
            ) : (
              <>
                Você está agendada nesta aula como{" "}
                <b>{occurrence.ownTypeLabel}</b>.
              </>
            )}
          </p>
        </section>
      ) : null}

      {occurrence.noticeState === "registered" ? (
        <div
          data-panel-actions="true"
          className="mt-[18px] flex w-full flex-col items-start gap-2.5"
        >
          <button
            type="button"
            disabled
            aria-disabled="true"
            className={REGISTERED_BUTTON_CLASS}
          >
            Aviso registrado
          </button>
          {occurrence.notice ? (
            <p className="w-full rounded-[var(--r-md)] border border-[var(--preto)] bg-[var(--pena)] p-3 text-[14px]">
              {occurrence.notice.message}
            </p>
          ) : null}
        </div>
      ) : interactiveAllowed && occurrence.noticeState === "can-notice" ? (
        <div
          data-panel-actions="true"
          className="mt-[18px] flex w-full flex-col items-stretch gap-2.5 [&>div>button]:w-full"
        >
          <NoticeAction
            classSlotId={occurrence.classSlotId}
            date={occurrence.date}
          />
        </div>
      ) : interactiveAllowed && occurrence.cancelMakeupBookingId ? (
        <div
          data-panel-actions="true"
          className="mt-[18px] flex w-full flex-col items-stretch gap-2.5 [&>div>button]:w-full"
        >
          <CancelMakeupAction bookingId={occurrence.cancelMakeupBookingId} />
        </div>
      ) : interactiveAllowed && occurrence.makeupOption ? (
        <div
          data-panel-actions="true"
          className="mt-[18px] flex w-full flex-col items-stretch gap-2.5 [&>div>button]:w-full"
        >
          <MakeupBookingAction
            classSlotId={occurrence.classSlotId}
            date={occurrence.date}
            creditId={occurrence.makeupOption.creditId}
          />
        </div>
      ) : null}

      {blocked || past ? (
        <p
          role="note"
          className="mt-5 rounded-[var(--r-md)] border border-[var(--linha)] p-4 text-[14px] text-[color:var(--cinza)]"
        >
          {blocked
            ? "Esta turma está bloqueada pelo estúdio nesta data."
            : "Esta data já passou. A aula aparece em modo de leitura."}
        </p>
      ) : null}
    </article>
  );
}
