// Leitura do calendario do aluno em Dia/Semana/Mes (ALUV-17 a ALUV-28,
// ALUV-59 a ALUV-75): agenda completa do estudio na janela pedida, mesclada
// com vinculos fixos e reservas do proprio aluno, opcoes elegiveis de aula
// extra e ocupacao apenas agregada. O modelo devolvido e sanitizado: nenhum
// nome, identidade ou dado de outro aluno sai deste servico.

import { and, asc, eq, gte, lte } from "drizzle-orm";
import {
  bookings,
  classSessions,
  classSlots,
  classTypes,
  fixedEnrollments,
  students,
} from "../../../db/schema";
import { isUuid } from "../../shared/uuid";
import {
  addDays,
  occurrenceDates,
  studioDateTimeToInstant,
  todayInStudio,
} from "../../classes/domain/occurrences";
import { hoursUntilOccurrence } from "../../credits/domain/credit-rules";
import type { Composition } from "../../bookings/domain/composition";
import { getOccurrenceComposition } from "../../bookings/services/composition";
import { listOccurrences } from "../../bookings/services/occurrences";
import type { DbClient } from "../../bookings/services/sessions";
import {
  noticeRegisteredMessage,
  resolveCalendarStatus,
  studentOwnTypeLabel,
  studentStatusLabel,
  type CalendarBookingType,
  type CalendarStatus,
  type StudentCalendarAgenda,
  type StudentCalendarBookOption,
  type StudentCalendarDay,
  type StudentCalendarNotice,
  type StudentCalendarNoticeState,
  type StudentCalendarOccupancy,
  type StudentCalendarOccurrence,
  type StudentCalendarStatus,
  type StudentCalendarWindow,
} from "../domain/calendar";
import { getStudentMakeupOptionsInWindow } from "./makeups";

export type { DbClient };

type OwnBookingRow = {
  id: string;
  sessionId: string;
  classSlotId: string;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
  capacity: number;
  bookingType: CalendarBookingType;
  bookingStatus: "ATIVA" | "CANCELADA" | "FALTA";
  sessionStatus: "AGENDADA" | "BLOQUEADA" | "CANCELADA";
  createdAt: Date;
};

type OwnEnrollmentRow = {
  id: string;
  classSlotId: string;
  startDate: string;
  endDate: string | null;
  status: "ATIVA" | "INATIVA";
  updatedAt: Date;
  weekday: number;
  startTime: string;
  endTime: string;
  classTypeName: string;
  capacity: number;
};

type WorkingOccurrence = {
  key: string;
  classSlotId: string;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
  capacity: number;
  sessionId: string | null;
  sessionStatus: "AGENDADA" | "BLOQUEADA" | "CANCELADA" | null;
  studioComposition: Composition | null;
  studioPresent: boolean;
  studioBlocked: boolean;
  hasEnrollmentCover: boolean;
  hasActiveEnrollmentCover: boolean;
  bookings: OwnBookingRow[];
};

function keyOf(classSlotId: string, date: string): string {
  return `${classSlotId}|${date}`;
}

function datesInRange(from: string, to: string): string[] {
  const dates: string[] = [];
  let current = from;
  while (current <= to) {
    dates.push(current);
    current = addDays(current, 1);
  }
  return dates;
}

function emptyAgenda(window: StudentCalendarWindow): StudentCalendarAgenda {
  return {
    window,
    days: datesInRange(window.from, window.to).map((date) => ({
      date,
      occurrences: [],
      ownCount: 0,
      eligibleOptionCount: 0,
    })),
  };
}

function bookingPriority(row: OwnBookingRow): number {
  const isExtra = row.bookingType !== "FIXED";
  if (isExtra && row.bookingStatus === "ATIVA") return 4;
  if (isExtra) return 3;
  if (row.bookingStatus === "ATIVA") return 2;
  return 1;
}

function compareOwnBookings(a: OwnBookingRow, b: OwnBookingRow): number {
  const byPriority = bookingPriority(b) - bookingPriority(a);
  if (byPriority !== 0) return byPriority;
  const byCreatedAt = b.createdAt.getTime() - a.createdAt.getTime();
  if (byCreatedAt !== 0) return byCreatedAt;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

function addOwnHistoricalFixed(composition: Composition): Composition {
  const fixedCount = composition.fixedCount + 1;
  return {
    ...composition,
    fixedCount,
    total: composition.total + 1,
    availableSpots: composition.availableSpots - 1,
  };
}

/**
 * Agenda completa do estudio em uma janela Dia/Semana/Mes. Roda a leitura
 * em lote da agenda primeiro (materializa sessoes futuras) e so depois le
 * reservas/vinculos/opcoes do aluno para evitar corrida de materializacao.
 */
export async function getStudentCalendarAgenda(
  db: DbClient,
  studentId: string,
  window: StudentCalendarWindow,
  now: Date = new Date(),
): Promise<StudentCalendarAgenda> {
  if (!isUuid(studentId)) return emptyAgenda(window);

  const studioResult = await listOccurrences(
    db,
    { from: window.from, to: window.to, now },
  );
  if (!studioResult.ok) {
    throw new Error(`Falha ao ler a agenda do estudio: ${studioResult.error}`);
  }

  const [bookingRows, enrollmentRows, studentRows, optionRows] =
    await Promise.all([
      db
        .select({
          id: bookings.id,
          sessionId: classSessions.id,
          classSlotId: classSessions.classSlotId,
          date: classSessions.sessionDate,
          startTime: classSlots.startTime,
          endTime: classSlots.endTime,
          classTypeName: classTypes.name,
          capacity: classSlots.capacity,
          bookingType: bookings.bookingType,
          bookingStatus: bookings.status,
          sessionStatus: classSessions.status,
          createdAt: bookings.createdAt,
        })
        .from(bookings)
        .innerJoin(classSessions, eq(bookings.classSessionId, classSessions.id))
        .innerJoin(classSlots, eq(classSessions.classSlotId, classSlots.id))
        .innerJoin(classTypes, eq(classSlots.classTypeId, classTypes.id))
        .where(
          and(
            eq(bookings.studentId, studentId),
            gte(classSessions.sessionDate, window.from),
            lte(classSessions.sessionDate, window.to),
          ),
        )
        .orderBy(
          asc(classSessions.sessionDate),
          asc(classSlots.startTime),
          asc(bookings.id),
        ),
      db
        .select({
          id: fixedEnrollments.id,
          classSlotId: fixedEnrollments.classSlotId,
          startDate: fixedEnrollments.startDate,
          endDate: fixedEnrollments.endDate,
          status: fixedEnrollments.status,
          updatedAt: fixedEnrollments.updatedAt,
          weekday: classSlots.weekday,
          startTime: classSlots.startTime,
          endTime: classSlots.endTime,
          classTypeName: classTypes.name,
          capacity: classSlots.capacity,
        })
        .from(fixedEnrollments)
        .innerJoin(classSlots, eq(fixedEnrollments.classSlotId, classSlots.id))
        .innerJoin(classTypes, eq(classSlots.classTypeId, classTypes.id))
        .where(eq(fixedEnrollments.studentId, studentId))
        .orderBy(asc(fixedEnrollments.startDate), asc(fixedEnrollments.id)),
      db
        .select({ status: students.status })
        .from(students)
        .where(eq(students.id, studentId)),
      getStudentMakeupOptionsInWindow(
        db,
        studentId,
        { from: window.from, to: window.to },
        now,
      ),
    ]);

  const studentStatus = studentRows[0]?.status ?? null;
  const occurrences = new Map<string, WorkingOccurrence>();

  for (const row of studioResult.value) {
    const key = keyOf(row.classSlotId, row.date);
    occurrences.set(key, {
      key,
      classSlotId: row.classSlotId,
      date: row.date,
      startTime: row.startTime,
      endTime: row.endTime,
      classTypeName: row.classTypeName,
      capacity: row.capacity,
      sessionId: row.sessionId,
      sessionStatus: row.sessionStatus,
      studioComposition: row.composition,
      studioPresent: true,
      studioBlocked: row.classBlocked || row.blockSource !== null,
      hasEnrollmentCover: false,
      hasActiveEnrollmentCover: false,
      bookings: [],
    });
  }

  const enrollmentRowsTyped = enrollmentRows as OwnEnrollmentRow[];
  for (const enrollment of enrollmentRowsTyped) {
    const endLimit = enrollment.endDate
      ? addDays(enrollment.endDate, -1)
      : enrollment.status === "INATIVA"
        ? todayInStudio(enrollment.updatedAt)
        : window.to;
    const from =
      enrollment.startDate > window.from
        ? enrollment.startDate
        : window.from;
    const to = endLimit < window.to ? endLimit : window.to;
    if (from > to) continue;

    for (const date of occurrenceDates(
      { weekday: enrollment.weekday },
      from,
      to,
    )) {
      const key = keyOf(enrollment.classSlotId, date);
      const existing = occurrences.get(key);
      if (existing) {
        existing.hasEnrollmentCover = true;
        if (enrollment.status === "ATIVA") {
          existing.hasActiveEnrollmentCover = true;
        }
        continue;
      }
      occurrences.set(key, {
        key,
        classSlotId: enrollment.classSlotId,
        date,
        startTime: enrollment.startTime,
        endTime: enrollment.endTime,
        classTypeName: enrollment.classTypeName,
        capacity: enrollment.capacity,
        sessionId: null,
        sessionStatus: null,
        studioComposition: null,
        studioPresent: false,
        studioBlocked: false,
        hasEnrollmentCover: true,
        hasActiveEnrollmentCover: enrollment.status === "ATIVA",
        bookings: [],
      });
    }
  }

  for (const booking of bookingRows as OwnBookingRow[]) {
    const key = keyOf(booking.classSlotId, booking.date);
    const existing = occurrences.get(key);
    if (!existing) {
      occurrences.set(key, {
        key,
        classSlotId: booking.classSlotId,
        date: booking.date,
        startTime: booking.startTime,
        endTime: booking.endTime,
        classTypeName: booking.classTypeName,
        capacity: booking.capacity,
        sessionId: booking.sessionId,
        sessionStatus: booking.sessionStatus,
        studioComposition: null,
        studioPresent: false,
        studioBlocked: false,
        hasEnrollmentCover: false,
        hasActiveEnrollmentCover: false,
        bookings: [booking],
      });
      continue;
    }
    existing.bookings.push(booking);
    if (!existing.studioPresent && existing.sessionId === null) {
      existing.sessionId = booking.sessionId;
      existing.sessionStatus = booking.sessionStatus;
    }
  }

  const optionByKey = new Map(
    optionRows.map((option) => [keyOf(option.classSlotId, option.date), option]),
  );
  const optionCountByDate = new Map<string, number>();
  for (const option of optionRows) {
    optionCountByDate.set(
      option.date,
      (optionCountByDate.get(option.date) ?? 0) + 1,
    );
  }

  const byDate = new Map<string, StudentCalendarOccurrence[]>();

  for (const working of occurrences.values()) {
    const sortedBookings = [...working.bookings].sort(compareOwnBookings);
    const selectedBooking = sortedBookings[0] ?? null;
    const fixedNotice =
      sortedBookings.find(
        (booking) =>
          booking.bookingType === "FIXED" &&
          (booking.bookingStatus === "CANCELADA" ||
            booking.bookingStatus === "FALTA"),
      ) ?? null;
    const hasFixedAbsence = fixedNotice !== null;
    const own =
      working.hasEnrollmentCover ||
      selectedBooking !== null;
    const ownType: CalendarBookingType | null = selectedBooking
      ? selectedBooking.bookingType
      : working.hasEnrollmentCover
        ? "FIXED"
        : null;
    const effectiveSessionStatus =
      working.sessionStatus ?? selectedBooking?.sessionStatus ?? null;

    const status: StudentCalendarStatus = own
      ? resolveCalendarStatus({
          date: working.date,
          endTime: working.endTime,
          bookingStatus: selectedBooking?.bookingStatus ?? null,
          sessionStatus: effectiveSessionStatus,
          now,
        })
      : (effectiveSessionStatus ?? "AGENDADA");

    let composition: Composition;
    if (working.studioComposition) {
      composition = working.studioComposition;
    } else {
      composition = await getOccurrenceComposition(db, {
        classSlotId: working.classSlotId,
        sessionId: selectedBooking?.sessionId ?? null,
        date: working.date,
        capacity: working.capacity,
      });
    }

    let ownOccupancyType: CalendarBookingType | null = null;
    if (own) {
      const fixedIncluded =
        working.hasActiveEnrollmentCover &&
        studentStatus === "ATIVO" &&
        !hasFixedAbsence;
      const activeExtra =
        selectedBooking !== null &&
        selectedBooking.bookingType !== "FIXED" &&
        selectedBooking.bookingStatus === "ATIVA";
      const activeFixedBooking =
        selectedBooking?.bookingType === "FIXED" &&
        selectedBooking.bookingStatus === "ATIVA" &&
        studentStatus === "ATIVO";

      if (fixedIncluded) {
        ownOccupancyType = "FIXED";
      } else if (activeExtra && selectedBooking) {
        ownOccupancyType = selectedBooking.bookingType;
      } else if (activeFixedBooking) {
        ownOccupancyType = "FIXED";
      } else if (
        !selectedBooking &&
        working.hasEnrollmentCover &&
        status === "PRESENCA"
      ) {
        // Vinculo inativo em data historica nao entra nos fixos ativos:
        // representa a propria presenca sem gravar nada no banco.
        composition = addOwnHistoricalFixed(composition);
        ownOccupancyType = "FIXED";
      }
    }

    const occupancy: StudentCalendarOccupancy = {
      fixedCount: composition.fixedCount,
      makeupCount: composition.makeupCount,
      experimentalCount: composition.experimentalCount,
      singleCount: composition.singleCount,
      availableSpots: composition.availableSpots,
      capacity: working.capacity,
      ownType: ownOccupancyType,
    };

    const startFuture =
      hoursUntilOccurrence(working.date, working.startTime, now) > 0;
    let noticeState: StudentCalendarNoticeState = "none";
    let notice: StudentCalendarNotice | null = null;

    if (fixedNotice) {
      const noticeStatus = fixedNotice.bookingStatus as "CANCELADA" | "FALTA";
      noticeState = "registered";
      notice = {
        status: noticeStatus,
        message: noticeRegisteredMessage(noticeStatus, working.date),
      };
    } else if (
      own &&
      ownType === "FIXED" &&
      working.hasActiveEnrollmentCover &&
      startFuture &&
      working.studioPresent &&
      effectiveSessionStatus === "AGENDADA" &&
      !working.studioBlocked
    ) {
      noticeState = "can-notice";
    }

    const cancelMakeupBookingId =
      own &&
      selectedBooking !== null &&
      selectedBooking.bookingType === "MAKEUP" &&
      selectedBooking.bookingStatus === "ATIVA" &&
      status === "AGENDADA" &&
      effectiveSessionStatus === "AGENDADA" &&
      startFuture
        ? selectedBooking.id
        : null;

    const option = optionByKey.get(working.key);
    const makeupOption: StudentCalendarBookOption | null = option
      ? {
          creditId: option.creditId,
          availableSpots: option.availableSpots,
          capacity: option.capacity,
        }
      : null;

    const occurrence: StudentCalendarOccurrence = {
      key: working.key,
      classSlotId: working.classSlotId,
      date: working.date,
      startTime: working.startTime,
      endTime: working.endTime,
      classTypeName: working.classTypeName,
      capacity: working.capacity,
      own,
      ownTypeLabel:
        own && ownType ? studentOwnTypeLabel(ownType) : null,
      status,
      statusLabel: studentStatusLabel(status),
      occupancy,
      noticeState,
      notice,
      cancelMakeupBookingId,
      makeupOption,
    };

    const list = byDate.get(working.date) ?? [];
    list.push(occurrence);
    byDate.set(working.date, list);
  }

  const days: StudentCalendarDay[] = datesInRange(
    window.from,
    window.to,
  ).map((date) => {
    const dayOccurrences = byDate.get(date) ?? [];
    dayOccurrences.sort(
      (a, b) =>
        a.startTime.localeCompare(b.startTime) ||
        a.key.localeCompare(b.key),
    );
    return {
      date,
      occurrences: dayOccurrences,
      ownCount: dayOccurrences.filter((occurrence) => occurrence.own).length,
      eligibleOptionCount: optionCountByDate.get(date) ?? 0,
    };
  });

  return { window, days };
}

/**
 * Compatibilidade temporaria com a pagina antiga ate a troca de rota da
 * tarefa T31. Nao aplica o corte de 20: deriva as listas da nova agenda.
 */
export async function getStudentCalendar(
  db: DbClient,
  studentId: string,
  now: Date = new Date(),
) {
  const today = todayInStudio(now);
  const agenda = await getStudentCalendarAgenda(
    db,
    studentId,
    {
      view: "dia",
      date: today,
      from: addDays(today, -30),
      to: addDays(today, 60),
    },
    now,
  );
  const upcoming: Array<{
    key: string;
    bookingId: string | null;
    date: string;
    startTime: string;
    endTime: string;
    classTypeName: string;
    bookingType: CalendarBookingType;
    typeLabel: string;
    status: CalendarStatus;
    statusLabel: string;
  }> = [];
  const history: typeof upcoming = [];

  for (const day of agenda.days) {
    for (const occurrence of day.occurrences) {
      if (!occurrence.own) continue;
      const endInstant = studioDateTimeToInstant(
        occurrence.date,
        occurrence.endTime,
      );
      const entry = {
        key: occurrence.key,
        bookingId: null,
        date: occurrence.date,
        startTime: occurrence.startTime,
        endTime: occurrence.endTime,
        classTypeName: occurrence.classTypeName,
        bookingType: (occurrence.ownTypeLabel === "Fixa"
          ? "FIXED"
          : "MAKEUP") as CalendarBookingType,
        typeLabel: occurrence.ownTypeLabel ?? "",
        status: (occurrence.status === "BLOQUEADA"
          ? "CANCELADA"
          : occurrence.status) as CalendarStatus,
        statusLabel: occurrence.statusLabel,
      };
      if (endInstant.getTime() <= now.getTime()) {
        history.push(entry);
      } else {
        upcoming.push(entry);
      }
    }
  }
  history.reverse();
  return { upcoming, history };
}
