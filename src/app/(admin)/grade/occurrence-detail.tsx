import Link from "next/link";
import type { ReactNode } from "react";

import { buildGradeOccurrenceHref, type CalendarView } from "../../../modules/bookings/domain/calendar";
import { formatGradeDate, formatOccurrenceTitle } from "../../../modules/bookings/domain/presentation";
import { Chip } from "../../../modules/ui/components/kit";
import { VacancyDucks } from "../../../modules/ui/components/vacancy-ducks";
import type { GradeOccurrence, GradeParticipant } from "./agenda-overview";

function ParticipantGroup({
  label,
  participants,
  profileHref,
}: {
  label: string;
  participants: GradeParticipant[];
  profileHref: (studentId: string) => string;
}) {
  if (participants.length === 0) return null;
  return (
    <section className="mt-4">
      <h3 className="text-[16px] font-extrabold">{label} · {participants.length}</h3>
      <ul className="m-0 mt-2 list-none divide-y divide-[var(--linha)] p-0">
        {participants.map((participant) => (
          <li key={`${label}-${participant.id}`} className="flex min-h-11 flex-wrap items-center justify-between gap-2 py-2">
            <span>{participant.name}</span>
            {participant.studentId ? (
              <Link className="btn btn-txt peq min-h-11" href={profileHref(participant.studentId)}>
                Ver cadastro
              </Link>
            ) : (
              <Chip variant="pes">Experimental</Chip>
            )}
          </li>
        ))}
      </ul>
    </section>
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
  const fixed = occurrence.participants.filter((participant) => participant.kind === "fixo");
  const makeup = occurrence.participants.filter((participant) => participant.kind === "reposição");
  const experimental = occurrence.participants.filter((participant) => participant.kind === "experimental");

  return (
    <article aria-labelledby="occurrence-title">
      <header>
        <p className="text-[13px] font-semibold text-[color:var(--cinza)]">
          {formatGradeDate(occurrence.date)}
        </p>
        <h2 id="occurrence-title" className="mt-1 text-[26px] font-extrabold tracking-[-0.03em]">
          {formatOccurrenceTitle(occurrence)}
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Chip variant={occurrence.sessionStatus === "AGENDADA" ? "cl" : occurrence.sessionStatus === "BLOQUEADA" ? "pes" : "erro"}>
            {occurrence.sessionStatus === "AGENDADA" ? "Agendada" : occurrence.sessionStatus === "BLOQUEADA" ? "Bloqueada" : "Cancelada"}
          </Chip>
          <span className="text-[14px] text-[color:var(--cinza)]">
            {occurrence.availableSpots} {occurrence.availableSpots === 1 ? "vaga livre" : "vagas livres"}
          </span>
        </div>
        <div className="mt-3">
          <VacancyDucks
            fixed={occurrence.fixedCount}
            makeup={occurrence.makeupCount}
            experimental={occurrence.experimentalCount}
            capacity={occurrence.capacity}
            size="lg"
          />
        </div>
      </header>

      <div className="mt-5 border-t border-[var(--linha)] pt-2">
        <ParticipantGroup label="Fixas" participants={fixed} profileHref={profileHref} />
        <ParticipantGroup label="Reposições" participants={makeup} profileHref={profileHref} />
        <ParticipantGroup label="Experimentais" participants={experimental} profileHref={profileHref} />
        {occurrence.participants.length === 0 ? (
          <p className="py-3 text-[15px] text-[color:var(--cinza)]">Nenhuma pessoa inscrita ainda.</p>
        ) : null}
      </div>

      {readOnly ? (
        <p role="note" className="mt-5 rounded-[var(--r-md)] border border-[var(--linha)] p-4 text-[14px] text-[color:var(--cinza)]">
          Esta data já passou. A turma aparece em modo de leitura.
        </p>
      ) : actions ? (
        <div className="mt-6 border-t border-[var(--linha)] pt-5">{actions}</div>
      ) : null}
    </article>
  );
}
