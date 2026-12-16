import { addDays, todayInStudio } from "../../../modules/classes/domain/occurrences";
import {
  buildGradeHref,
  buildGradeOccurrenceHref,
  resolveGradeParams,
} from "../../../modules/bookings/domain/calendar";
import {
  formatGradeDate,
  formatGradeTime,
  formatOccurrenceTitle,
} from "../../../modules/bookings/domain/presentation";
import { listOccurrences } from "../../../modules/bookings/services/occurrences";
import {
  listActiveStudents,
  listBookableStudents,
} from "../../../modules/students/services/students";
import { listStudentCredits } from "../../../modules/credits/services/credits";
import { buildAttendanceOptions } from "../../../modules/credits/domain/attendance-options";
import { hoursUntilOccurrence } from "../../../modules/credits/domain/credit-rules";
import { StatePanel } from "../../../modules/ui/components/admin-primitives";
import { ResponsiveWorkflow } from "../../../modules/ui/components/responsive-workflow";
import {
  AgendaOverview,
  type CreditOption,
  type GradeDay,
  type StudentOption,
} from "./agenda-overview";
import { AttendanceActions } from "./attendance-actions";
import { BookingForm } from "./booking-form";
import { CalendarNav } from "./calendar-nav";
import { FixedEnrollmentForm } from "./fixed-enrollment-form";
import { OccurrenceActions } from "./occurrence-actions";
import { OccurrenceDetail } from "./occurrence-detail";

export const dynamic = "force-dynamic";

/** A URL escolhe a janela e a aula; nenhuma ocorrencia e selecionada por fallback. */
export default async function AdminGradePage({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string;
    data?: string;
    ocorrencia?: string;
    acao?: string;
  }>;
}) {
  // O build nao precisa de DATABASE_URL; a conexao so entra no render dinamico.
  const { db } = await import("../../../db");
  const params = await searchParams;
  const today = todayInStudio();
  const calendar = resolveGradeParams({
    view: params.view,
    data: params.data,
    today,
  });
  const retryQuery = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) retryQuery.set(key, value);
  }
  const retrySuffix = retryQuery.toString();
  const currentHref = `/grade${retrySuffix ? `?${retrySuffix}` : ""}`;

  const listed = await listOccurrences(db, {
    from: calendar.from,
    to: calendar.to,
  }).catch(() => null);

  if (!listed || !listed.ok) {
    return (
      <div>
        <CalendarNav view={calendar.view} date={calendar.date} today={today} />
        <StatePanel
          kind="error"
          title="Não foi possível carregar a agenda"
          body="As aulas não foram carregadas. Tente novamente sem perder a data escolhida."
          retryHref={currentHref}
        />
      </div>
    );
  }

  const occurrences = listed.value;
  const occurrencesByDate = new Map<string, typeof occurrences>();
  for (const occurrence of occurrences) {
    const day = occurrencesByDate.get(occurrence.date) ?? [];
    day.push(occurrence);
    occurrencesByDate.set(occurrence.date, day);
  }

  const days: GradeDay[] = [];
  const now = new Date();
  let currentDate = calendar.from;
  while (currentDate <= calendar.to) {
    days.push({
      date: currentDate,
      occurrences: (occurrencesByDate.get(currentDate) ?? []).map((occurrence) => ({
        key: `${occurrence.classSlotId}|${occurrence.date}`,
        classSlotId: occurrence.classSlotId,
        classSessionId: occurrence.sessionId,
        date: occurrence.date,
        startTime: formatGradeTime(occurrence.startTime),
        endTime: formatGradeTime(occurrence.endTime),
        classTypeName: occurrence.classTypeName,
        capacity: occurrence.capacity,
        sessionStatus: occurrence.sessionStatus,
        classBlocked: occurrence.classBlocked,
        fixedCount: occurrence.composition.fixedCount,
        makeupCount: occurrence.composition.makeupCount,
        experimentalCount: occurrence.composition.experimentalCount,
        singleCount: occurrence.composition.singleCount,
        availableSpots: occurrence.composition.availableSpots,
        fixedStudents: occurrence.fixedStudents,
        attendanceOptions: buildAttendanceOptions(
          occurrence.fixedStudents,
          occurrence.participants,
        ),
        participants: occurrence.participants,
        notices: occurrence.notices.map((notice) => ({
          id: notice.id,
          name: notice.name,
          status: notice.status,
          bookingType: notice.bookingType,
          accessChannel: notice.accessChannel,
          creditId: notice.creditId,
          creditStatus: notice.creditStatus,
          creditExpiresAt: notice.creditExpiresAt
            ? formatGradeDate(notice.creditExpiresAt)
            : null,
        })),
        studioCancelled: occurrence.studioCancelled,
        studioCredits: occurrence.studioCredits,
        started:
          hoursUntilOccurrence(occurrence.date, occurrence.startTime, now) <= 0,
      })),
    });
    currentDate = addDays(currentDate, 1);
  }

  const selectedOccurrence = params.ocorrencia
    ? days.flatMap((day) => day.occurrences).find(
        (occurrence) => occurrence.key === params.ocorrencia,
      )
    : undefined;
  const invalidSelection = Boolean(params.ocorrencia && !selectedOccurrence);
  const readOnly = selectedOccurrence ? selectedOccurrence.date < today : false;
  const requestedAction =
    params.acao === "reserva" || params.acao === "fixo" ? params.acao : undefined;
  const action = selectedOccurrence && !readOnly ? requestedAction : undefined;

  let students: StudentOption[] = [];
  const creditsByStudent: Record<string, CreditOption[]> = {};
  if (selectedOccurrence && action) {
    const selectableStudents = action === "reserva"
      ? await listBookableStudents(db)
      : await listActiveStudents(db);
    students = selectableStudents.map((student) => ({ id: student.id, name: student.name }));

    if (action === "reserva") {
      const creditLists = await Promise.all(
        selectableStudents.map((student) => listStudentCredits(db, student.id)),
      );
      for (const [index, student] of selectableStudents.entries()) {
        creditsByStudent[student.id] = (creditLists[index] ?? [])
          .filter((credit) => credit.status === "DISPONIVEL")
          .map((credit) => ({
            id: credit.id,
            label: `Vence em ${formatGradeDate(credit.expiresAt)}`,
          }));
      }
    }
  }

  const overviewHref = buildGradeHref({ view: calendar.view, date: calendar.date });
  const overview = (
    <div className="min-w-0">
      <AgendaOverview
        days={days}
        view={calendar.view}
        date={calendar.date}
        selectedKey={params.ocorrencia}
      />
    </div>
  );

  const selectedHref = selectedOccurrence
    ? buildGradeOccurrenceHref({
        view: calendar.view,
        date: calendar.date,
        occurrence: selectedOccurrence.key,
      })
    : overviewHref;
  const occurrenceTitle = selectedOccurrence
    ? formatOccurrenceTitle(selectedOccurrence)
    : "";
  const actionForm = selectedOccurrence && action === "reserva" ? (
    <BookingForm
      students={students}
      classSlotId={selectedOccurrence.classSlotId}
      date={selectedOccurrence.date}
      creditsByStudent={creditsByStudent}
      quando={occurrenceTitle}
      availableSpots={selectedOccurrence.availableSpots}
    />
  ) : selectedOccurrence && action === "fixo" ? (
    <FixedEnrollmentForm
      students={students}
      classSlotId={selectedOccurrence.classSlotId}
      date={selectedOccurrence.date}
      quando={occurrenceTitle}
    />
  ) : null;
  const actions = selectedOccurrence ? actionForm ?? (
    <>
      <section aria-label="Atendimento da aula" className="space-y-5">
        <div className="grid gap-2">
          <a className="btn btn-prim min-h-11 w-full" href={`${selectedHref}&acao=reserva`}>
            <span aria-hidden="true" className="text-[20px] leading-none">+</span>
            Adicionar agendamento
          </a>
          <a className="btn btn-sec min-h-11 w-full" href={`${selectedHref}&acao=fixo`}>
            Vincular horário fixo
          </a>
        </div>
        <AttendanceActions
          options={selectedOccurrence.attendanceOptions}
          classSessionId={selectedOccurrence.classSessionId}
          notices={selectedOccurrence.notices}
          started={selectedOccurrence.started}
          sessionStatus={selectedOccurrence.sessionStatus}
          studioCancelled={selectedOccurrence.studioCancelled}
          studioCredits={selectedOccurrence.studioCredits}
        />
      </section>
      <OccurrenceActions occurrence={selectedOccurrence} />
    </>
  ) : null;

  return (
    <div>
      <div className={selectedOccurrence ? "hidden lg:block" : undefined}>
        <CalendarNav view={calendar.view} date={calendar.date} today={today} />
      </div>

      {invalidSelection ? (
        <div className="mb-6">
          <StatePanel
            kind="empty"
            title="A aula não encontrada"
            body="Ela não existe neste período. Escolha uma aula da agenda para continuar."
          />
        </div>
      ) : null}

      {selectedOccurrence ? (
        <ResponsiveWorkflow
          title={action === "reserva" ? "Adicionar agendamento" : action === "fixo" ? "Vincular horário fixo" : "Detalhe da aula"}
          closeHref={action ? selectedHref : overviewHref}
          overview={overview}
          detail={!action}
        >
          <OccurrenceDetail
            key={selectedOccurrence.key}
            occurrence={selectedOccurrence}
            view={calendar.view}
            date={calendar.date}
            readOnly={readOnly}
            actions={actions}
          />
        </ResponsiveWorkflow>
      ) : (
        overview
      )}
    </div>
  );
}
