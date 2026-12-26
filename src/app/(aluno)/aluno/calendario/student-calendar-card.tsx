import Link from "next/link";

import { hourLabel } from "../../../../modules/bookings/domain/presentation";
import { formatLongDate } from "../../../../modules/student-area/domain/presentation";
import {
  buildStudentCalendarHref,
  occupancyDuckProps,
  type StudentCalendarOccurrence,
} from "../../../../modules/student-area/domain/calendar";
import { Chip } from "../../../../modules/ui/components/kit";
import { VacancyDucks } from "../../../../modules/ui/components/vacancy-ducks";

// Card/linha de ocorrencia do calendario do aluno (ALUC-13, ALUC-18,
// ALUC-23, ALUC-40): todas as aulas usam o mesmo card branco e o proprio
// aluno aparece pela etiqueta de tipo. Cada card e um link que seleciona a
// ocorrencia na URL e abre o painel de detalhe; nenhum controle de acao
// vive aqui. A ocupacao e sempre agregada em VacancyDucks, nunca por
// participantes.

function statusChipVariant(
  label: string,
): "cl" | "pes" | "erro" | undefined {
  if (label === "Agendada") return "cl";
  if (label === "Cancelada") return "erro";
  if (label === "Bloqueada" || label === "Falta") return "pes";
  return undefined;
}

function cardToneClass(selected: boolean): string {
  return selected
    ? "border-2 border-[var(--preto)] bg-[var(--pessego-claro)]"
    : "border-[var(--linha)] bg-[var(--pena)]";
}

/** Card de ocorrencia compacto (Semana) ou completo (Dia). */
export function StudentCalendarCard({
  occurrence,
  variant,
  view,
  date,
  selected = false,
}: {
  occurrence: StudentCalendarOccurrence;
  variant: "day" | "week";
  view: "dia" | "semana";
  date: string;
  selected?: boolean;
}) {
  const ducks = occupancyDuckProps(occurrence.occupancy);
  const tone = cardToneClass(selected);
  const selectedClass = selected ? "is-selected" : "";
  const href = buildStudentCalendarHref({
    view,
    date,
    occurrence: occurrence.key,
  });

  if (variant === "week") {
    return (
      <Link
        href={href}
        data-calendar-card="week"
        data-testid="calendar-card"
        data-own={occurrence.own ? "true" : "false"}
        aria-current={selected ? "true" : undefined}
        className={`flex min-w-0 flex-col gap-1.5 rounded-[var(--r-md)] border p-2.5 text-[12px] focus-visible:shadow-[var(--foco)] focus-visible:outline-none ${tone} ${selectedClass}`}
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
      </Link>
    );
  }

  return (
    <Link
      href={href}
      data-calendar-card="day"
      data-testid="calendar-card"
      data-own={occurrence.own ? "true" : "false"}
      aria-current={selected ? "true" : undefined}
      className={`flex items-start gap-3 rounded-[var(--r-md)] border p-4 focus-visible:shadow-[var(--foco)] focus-visible:outline-none ${tone} ${selectedClass}`}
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
      </div>
    </Link>
  );
}
