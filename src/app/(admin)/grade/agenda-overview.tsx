import Link from "next/link";

import {
  MONTH_WEEKDAY_LABELS,
  buildGradeHref,
  buildGradeOccurrenceHref,
  monthGridDates,
  type CalendarView,
} from "../../../modules/bookings/domain/calendar";
import {
  formatMonthDaySummary,
  hourLabel,
  shortClassName,
} from "../../../modules/bookings/domain/presentation";
import { weekdayOf } from "../../../modules/classes/domain/occurrences";
import { StatePanel } from "../../../modules/ui/components/admin-primitives";
import { Icon } from "../../../modules/ui/components/icon";
import { Chip } from "../../../modules/ui/components/kit";
import { VacancyDucks } from "../../../modules/ui/components/vacancy-ducks";
import type { AccessChannel } from "../../../modules/bookings/domain/access-channel";
import type { AttendanceOption } from "../../../modules/credits/domain/attendance-options";
import type { CreditStatus } from "../../../modules/credits/domain/credit-status";

export type StudentOption = { id: string; name: string };
export type CreditOption = { id: string; label: string };
export type GradeParticipant = {
  id: string;
  name: string;
  kind: "fixo" | "reposição" | "experimental" | "avulsa";
  accessChannel: AccessChannel | null;
  studentId: string | null;
  bookingId: string | null;
};
export type GradeNotice = {
  id: string;
  name: string;
  status: "CANCELADA" | "FALTA";
  bookingType: "FIXED" | "MAKEUP" | "EXPERIMENTAL" | "SINGLE";
  accessChannel: AccessChannel | null;
  creditId: string | null;
  creditStatus: CreditStatus | null;
  creditExpiresAt: string | null;
};
export type GradeOccurrence = {
  key: string;
  classSlotId: string;
  classSessionId: string;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
  capacity: number;
  sessionStatus: "AGENDADA" | "BLOQUEADA" | "CANCELADA";
  classBlocked: boolean;
  fixedCount: number;
  makeupCount: number;
  experimentalCount: number;
  singleCount: number;
  availableSpots: number;
  fixedStudents: StudentOption[];
  attendanceOptions: AttendanceOption[];
  participants: GradeParticipant[];
  notices: GradeNotice[];
  studioCancelled: number;
  studioCredits: number;
  started: boolean;
};
export type GradeDay = { date: string; occurrences: GradeOccurrence[] };

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;

function dayNumber(date: string): string {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}`;
}

function StatusChip({ status }: { status: GradeOccurrence["sessionStatus"] }) {
  if (status === "AGENDADA") return <Chip variant="cl">Agendada</Chip>;
  if (status === "BLOQUEADA") return <Chip variant="pes">Bloqueada</Chip>;
  return <Chip variant="erro">Cancelada</Chip>;
}

function OccurrenceSummary({
  occurrence,
  view,
  date,
  selectedKey,
  compact = false,
}: {
  occurrence: GradeOccurrence;
  view: CalendarView;
  date: string;
  selectedKey?: string;
  compact?: boolean;
}) {
  const selected = occurrence.key === selectedKey;
  const meta = [`${occurrence.fixedCount} fixas`];
  if (occurrence.makeupCount > 0) meta.push(`${occurrence.makeupCount} reposições`);
  if (occurrence.experimentalCount > 0) meta.push(`${occurrence.experimentalCount} experimentais`);
  if (occurrence.singleCount > 0) meta.push(`${occurrence.singleCount} avulsas`);
  if (
    occurrence.makeupCount === 0 &&
    occurrence.experimentalCount === 0 &&
    occurrence.singleCount === 0
  ) {
    meta.push(`${occurrence.availableSpots} vagas`);
  }
  if (occurrence.sessionStatus !== "AGENDADA") {
    meta.unshift(occurrence.sessionStatus === "BLOQUEADA" ? "Bloqueada" : "Cancelada");
  }

  if (compact) {
    return (
      <Link
        href={buildGradeOccurrenceHref({ view, date, occurrence: occurrence.key })}
        aria-current={selected ? "true" : undefined}
        className={`block min-w-0 rounded-[var(--r-md)] border p-3 text-[12px] focus-visible:shadow-[var(--foco)] focus-visible:outline-none ${
          selected
            ? "border-[var(--preto)] bg-[var(--pessego-claro)]"
            : "border-[var(--linha)] bg-[var(--pena)] hover:border-[var(--preto)]"
        }`}
      >
        <span className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <time className="font-extrabold">{hourLabel(occurrence.startTime)}</time>
          <StatusChip status={occurrence.sessionStatus} />
        </span>
        <span className="mt-2 block truncate font-bold">{shortClassName(occurrence.classTypeName)}</span>
        <span className="mt-2 block">
          <VacancyDucks
            fixed={occurrence.fixedCount}
            makeup={occurrence.makeupCount}
            experimental={occurrence.experimentalCount}
            single={occurrence.singleCount}
            capacity={occurrence.capacity}
            size="sm"
          />
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={buildGradeOccurrenceHref({ view, date, occurrence: occurrence.key })}
      aria-current={selected ? "true" : undefined}
      className={`grid min-w-0 grid-cols-[58px_minmax(0,1fr)_auto] items-center gap-3 rounded-[var(--r-md)] border p-4 focus-visible:shadow-[var(--foco)] focus-visible:outline-none lg:grid-cols-[68px_minmax(0,1fr)_auto] ${
        selected
          ? "border-[var(--preto)] bg-[var(--pessego-claro)]"
          : "border-[var(--linha)] bg-[var(--pena)] hover:border-[var(--preto)]"
      }`}
    >
      <time className="tnum text-[18px] font-extrabold tracking-[-0.02em]">
        {hourLabel(occurrence.startTime)}
      </time>
      <span className="min-w-0">
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="truncate text-[15px] font-bold lg:text-[16px]">
            {occurrence.classTypeName}
          </span>
          {occurrence.sessionStatus !== "AGENDADA" ? <StatusChip status={occurrence.sessionStatus} /> : null}
        </span>
        <span className="mt-1 block text-[12px] text-[color:var(--cinza)]">
          {meta.join(" · ")}
        </span>
      </span>
      <span className="flex flex-col items-end gap-2 text-[color:var(--cinza)]">
        <VacancyDucks
          fixed={occurrence.fixedCount}
          makeup={occurrence.makeupCount}
          experimental={occurrence.experimentalCount}
          single={occurrence.singleCount}
          capacity={occurrence.capacity}
          size="sm"
        />
        <Icon name="proximo" />
      </span>
    </Link>
  );
}

function DayList({
  days,
  view,
  date,
  selectedKey,
}: {
  days: GradeDay[];
  view: CalendarView;
  date: string;
  selectedKey?: string;
}) {
  const occurrences = days.flatMap((day) => day.occurrences);
  if (occurrences.length === 0) {
    return (
      <StatePanel
        kind="empty"
        title="Nenhuma aula neste dia"
        body="Escolha outra data ou navegue pelo período para encontrar a próxima turma."
      />
    );
  }

  return (
    <section aria-label="Aulas do dia" className="flex flex-col gap-[10px]">
      {occurrences.map((occurrence) => (
        <OccurrenceSummary
          key={occurrence.key}
          occurrence={occurrence}
          view={view}
          date={date}
          selectedKey={selectedKey}
        />
      ))}
    </section>
  );
}

function WeekOverview(props: {
  days: GradeDay[];
  date: string;
  selectedKey?: string;
}) {
  return (
    <>
      <section aria-label="Escolha um dia da semana" className="flex flex-col gap-3 lg:hidden">
        {props.days.map((day) => (
          <Link
            key={day.date}
            href={buildGradeHref({ view: "dia", date: day.date })}
            className="flex min-h-[64px] items-center justify-between gap-4 rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)] p-4"
          >
            <span className="font-bold">
              {WEEKDAYS[weekdayOf(day.date) - 1]} · {dayNumber(day.date)}
            </span>
            <span className="text-[14px] text-[color:var(--cinza)]">
              {day.occurrences.length} {day.occurrences.length === 1 ? "aula" : "aulas"}
            </span>
          </Link>
        ))}
      </section>

      <section aria-label="Grade da semana" className="hidden grid-cols-7 gap-2 lg:grid">
        {props.days.map((day) => (
          <div key={day.date} className="min-w-0">
            <h2 className="mb-2 text-center text-[13px] font-bold">
              {WEEKDAYS[weekdayOf(day.date) - 1]}<br />{dayNumber(day.date)}
            </h2>
            <div className="flex min-w-0 flex-col gap-2">
              {day.occurrences.map((occurrence) => (
                <OccurrenceSummary
                  key={occurrence.key}
                  occurrence={occurrence}
                  view="semana"
                  date={props.date}
                  selectedKey={props.selectedKey}
                  compact
                />
              ))}
            </div>
          </div>
        ))}
      </section>
    </>
  );
}

function MonthOverview({ days }: { days: GradeDay[] }) {
  const firstDate = days[0]?.date;
  const lastDate = days.at(-1)?.date;
  if (!firstDate || !lastDate) return null;
  const month = firstDate.slice(0, 7);
  const occurrencesByDate = new Map(days.map((day) => [day.date, day.occurrences]));
  const daysWithOccurrences = days.filter((day) => day.occurrences.length > 0);

  return (
    <>
      <section aria-label="Resumo do mês" className="flex flex-col gap-3 lg:hidden">
        {daysWithOccurrences.length === 0 ? (
          <StatePanel kind="empty" title="Nenhuma aula neste mês" />
        ) : (
          daysWithOccurrences.map((day) => (
            <Link
              key={day.date}
              href={buildGradeHref({ view: "dia", date: day.date })}
              className="flex min-h-[64px] items-center justify-between gap-4 rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)] p-4"
            >
              <span className="font-bold">{formatMonthDaySummary(day.date, day.occurrences.length)}</span>
              <span className="text-[14px] text-[color:var(--cinza)]">Abrir dia</span>
            </Link>
          ))
        )}
      </section>

      <section aria-label="Grade do mês" className="hidden lg:block">
        <div className="grid grid-cols-7">
          {MONTH_WEEKDAY_LABELS.map((label) => (
            <h2 key={label} className="border-b border-[var(--linha)] p-2 text-center text-[12px] font-bold">
              {label}
            </h2>
          ))}
          {monthGridDates(firstDate, lastDate).map((date) => {
            const inMonth = date.slice(0, 7) === month;
            const occurrences = occurrencesByDate.get(date) ?? [];
            const content = (
              <>
                <span className="block font-bold">{Number(date.slice(8, 10))}</span>
                {inMonth ? (
                  <span className="mt-2 block text-[12px] text-[color:var(--cinza)]">
                    {occurrences.length} {occurrences.length === 1 ? "aula" : "aulas"}
                  </span>
                ) : null}
              </>
            );
            return inMonth ? (
              <Link
                key={date}
                href={buildGradeHref({ view: "dia", date })}
                className="min-h-[92px] min-w-0 border-b border-r border-[var(--linha)] bg-[var(--pena)] p-2 last:border-r-0"
              >
                {content}
              </Link>
            ) : (
              <div key={date} className="min-h-[92px] min-w-0 border-b border-r border-[var(--linha)] bg-[var(--papel-2)] p-2 text-[color:var(--cinza)]">
                {content}
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

export function AgendaOverview({
  days,
  view,
  date,
  selectedKey,
}: {
  days: GradeDay[];
  view: CalendarView;
  date: string;
  selectedKey?: string;
}) {
  if (view === "semana") {
    return <WeekOverview days={days} date={date} selectedKey={selectedKey} />;
  }
  if (view === "mes") return <MonthOverview days={days} />;
  return <DayList days={days} view={view} date={date} selectedKey={selectedKey} />;
}
