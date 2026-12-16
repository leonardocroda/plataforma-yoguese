import Link from "next/link";
import type { ReactNode } from "react";

import { ACCESS_CHANNEL_LABELS } from "../../../modules/bookings/domain/access-channel";
import { buildGradeOccurrenceHref, type CalendarView } from "../../../modules/bookings/domain/calendar";
import {
  formatCalendarDayMonth,
  hourLabel,
} from "../../../modules/bookings/domain/presentation";
import { todayInStudio, weekdayOf } from "../../../modules/classes/domain/occurrences";
import { Chip } from "../../../modules/ui/components/kit";
import { VacancyDucks } from "../../../modules/ui/components/vacancy-ducks";
import type { GradeOccurrence, GradeParticipant } from "./agenda-overview";

const WEEKDAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"] as const;

function ParticipantRow({
  participant,
  profileHref,
}: {
  participant: GradeParticipant;
  profileHref: (studentId: string) => string;
}) {
  const channel = participant.accessChannel
    ? ` · ${ACCESS_CHANNEL_LABELS[participant.accessChannel]}`
    : "";
  const chip = participant.kind === "fixo"
    ? <span className="inline-flex min-h-[26px] items-center rounded-full border border-[var(--preto)] bg-[var(--preto)] px-[10px] py-[2px] text-[11.5px] font-semibold text-[color:var(--pena)]">Fixa</span>
    : participant.kind === "reposição"
      ? <span className="inline-flex min-h-[26px] items-center rounded-full border border-[var(--linha)] bg-[var(--pena)] px-[10px] py-[2px] text-[11.5px] font-semibold">Reposição</span>
      : participant.kind === "avulsa"
        ? <span className="inline-flex min-h-[26px] items-center rounded-full border border-[var(--pessego)] bg-[var(--pessego-claro)] px-[10px] py-[2px] text-[11.5px] font-semibold">Avulsa{channel}</span>
        : <span className="inline-flex min-h-[26px] items-center rounded-full border border-[var(--pessego)] bg-[var(--pessego-claro)] px-[10px] py-[2px] text-[11.5px] font-semibold">Experimental</span>;

  return (
    <li className="flex min-h-[50px] flex-wrap items-center justify-between gap-3 border-t border-[var(--linha)]">
      {participant.studentId ? (
        <Link
          className="flex min-h-11 flex-1 items-center font-semibold underline-offset-4 hover:underline focus-visible:shadow-[var(--foco)] focus-visible:outline-none"
          href={profileHref(participant.studentId)}
        >
          {participant.name}
        </Link>
      ) : (
        <span className="flex min-h-11 flex-1 items-center font-semibold">{participant.name}</span>
      )}
      {chip}
    </li>
  );
}

/** Resumo e participantes sempre vem antes das acoes recebidas pelo caller. */
export function OccurrenceDetail({
  occurrence,
  view,
  date,
  readOnly = false,
  actions,
}: {
  occurrence: GradeOccurrence;
  view: CalendarView;
  date: string;
  readOnly?: boolean;
  actions?: ReactNode;
}) {
  const currentHref = buildGradeOccurrenceHref({ view, date, occurrence: occurrence.key });
  const profileHref = (studentId: string) =>
    `/alunos/${studentId}?from=${encodeURIComponent(currentHref)}`;
  const dayTitle = occurrence.date === todayInStudio()
    ? `Hoje, ${hourLabel(occurrence.startTime)}`
    : `${WEEKDAYS[weekdayOf(occurrence.date) - 1]}, ${hourLabel(occurrence.startTime)}`;

  return (
    <article aria-labelledby="occurrence-title">
      <header>
        <h2 id="occurrence-title" className="text-[24px] font-extrabold tracking-[-0.03em]">
          {dayTitle}
        </h2>
        <p className="mt-1 text-[14px] text-[color:var(--cinza)]">
          {occurrence.classTypeName} · {formatCalendarDayMonth(occurrence.date)}
        </p>
      </header>

      <section
        aria-label="Vagas da aula"
        className="my-[18px] rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--papel)] p-4"
      >
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h3 className="text-[16px] font-extrabold">
            {occurrence.availableSpots} {occurrence.availableSpots === 1 ? "vaga livre" : "vagas livres"}
          </h3>
          {occurrence.sessionStatus !== "AGENDADA" ? (
            <Chip variant={occurrence.sessionStatus === "BLOQUEADA" ? "pes" : "erro"}>
              {occurrence.sessionStatus === "BLOQUEADA" ? "Bloqueada" : "Cancelada"}
            </Chip>
          ) : null}
        </div>
        <VacancyDucks
          fixed={occurrence.fixedCount}
          makeup={occurrence.makeupCount}
          experimental={occurrence.experimentalCount}
          single={occurrence.singleCount}
          capacity={occurrence.capacity}
          size="xs"
        />
      </section>

      <section aria-label="Participantes">
        <h3 className="mb-2 mt-[22px] text-[12px] font-bold uppercase tracking-[0.04em] text-[color:var(--cinza)]">
          {"Participantes · "}{occurrence.participants.length}
        </h3>
        {occurrence.participants.length > 0 ? (
          <ul className="m-0 list-none p-0">
            {occurrence.participants.map((participant) => (
              <ParticipantRow
                key={`${participant.kind}-${participant.id}`}
                participant={participant}
                profileHref={profileHref}
              />
            ))}
          </ul>
        ) : (
          <p className="border-t border-[var(--linha)] py-3 text-[15px] text-[color:var(--cinza)]">
            Nenhuma pessoa inscrita ainda.
          </p>
        )}
      </section>

      {readOnly ? (
        <p role="note" className="mt-5 rounded-[var(--r-md)] border border-[var(--linha)] p-4 text-[14px] text-[color:var(--cinza)]">
          Esta data já passou. A turma aparece em modo de leitura.
        </p>
      ) : actions ? (
        <div className="mt-[18px]">{actions}</div>
      ) : null}
    </article>
  );
}
