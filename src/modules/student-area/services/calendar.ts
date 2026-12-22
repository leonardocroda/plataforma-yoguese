// Leitura do calendario do aluno (ALU-81 a ALU-86): reservas do proprio
// aluno (todos os tipos e status) mescladas com as ocorrencias dos vinculos
// fixos, sem duplicar quando ja existe reserva/sessao do aluno na ocorrencia.
// A janela futura materializa so os proximos 60 dias; o historico fixo e
// gerado para tras ate 20 ocorrencias por vinculo.

import { and, asc, eq, gte, inArray, lte } from "drizzle-orm";
import {
  bookings,
  classSessions,
  classSlots,
  classTypes,
  fixedEnrollments,
} from "../../../db/schema";
import { isUuid } from "../../shared/uuid";
import {
  addDays,
  occurrenceDates,
  todayInStudio,
  weekdayOf,
} from "../../classes/domain/occurrences";
import {
  buildCalendarLists,
  type CalendarBookingType,
  type CalendarBookingStatus,
  type CalendarSessionStatus,
  type CalendarSourceEntry,
  type StudentCalendar,
} from "../domain/calendar";
import {
  loadBlockDates,
  materializeSessionWithBlocks,
  type DbClient,
} from "../../bookings/services/sessions";

export type { DbClient };

const FUTURE_WINDOW_DAYS = 60;
const HISTORY_PER_ENROLLMENT = 20;

type EnrollmentSlot = {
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
};

/**
 * Ocorrencias passadas de um vinculo fixo, da mais recente para tras,
 * limitadas a 20 por vinculo (ALU-85).
 */
function pastOccurrenceDates(
  slot: { weekday: number },
  startDate: string,
  lastDate: string,
): string[] {
  if (lastDate < startDate) return [];

  let cursor = lastDate;
  for (let step = 0; step < 7 && weekdayOf(cursor) !== slot.weekday; step++) {
    cursor = addDays(cursor, -1);
  }

  const dates: string[] = [];
  while (
    dates.length < HISTORY_PER_ENROLLMENT &&
    cursor >= startDate
  ) {
    dates.push(cursor);
    cursor = addDays(cursor, -7);
  }
  return dates;
}

/**
 * Calendario do aluno: proximas em ordem cronologica e historico do mais
 * recente ao mais antigo, com no maximo as 20 ultimas aulas passadas.
 * Apenas aulas do proprio aluno entram nas listas.
 */
export async function getStudentCalendar(
  db: DbClient,
  studentId: string,
  now: Date = new Date(),
): Promise<StudentCalendar> {
  if (!isUuid(studentId)) return { upcoming: [], history: [] };

  const today = todayInStudio(now);
  const yesterday = addDays(today, -1);
  const horizonEnd = addDays(today, FUTURE_WINDOW_DAYS);

  const [bookingRows, enrollmentRows] = await Promise.all([
    db
      .select({
        id: bookings.id,
        classSlotId: classSessions.classSlotId,
        bookingType: bookings.bookingType,
        bookingStatus: bookings.status,
        sessionStatus: classSessions.status,
        date: classSessions.sessionDate,
        startTime: classSlots.startTime,
        endTime: classSlots.endTime,
        classTypeName: classTypes.name,
      })
      .from(bookings)
      .innerJoin(classSessions, eq(bookings.classSessionId, classSessions.id))
      .innerJoin(classSlots, eq(classSessions.classSlotId, classSlots.id))
      .innerJoin(classTypes, eq(classSlots.classTypeId, classTypes.id))
      .where(eq(bookings.studentId, studentId))
      .orderBy(asc(classSessions.sessionDate), asc(classSlots.startTime)),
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
      })
      .from(fixedEnrollments)
      .innerJoin(classSlots, eq(fixedEnrollments.classSlotId, classSlots.id))
      .innerJoin(classTypes, eq(classSlots.classTypeId, classTypes.id))
      .where(eq(fixedEnrollments.studentId, studentId))
      .orderBy(asc(fixedEnrollments.startDate), asc(fixedEnrollments.id)),
  ]);

  const sources: CalendarSourceEntry[] = [];
  const existingBySlotDate = new Map<string, CalendarSourceEntry>();

  for (const row of bookingRows) {
    const entry: CalendarSourceEntry = {
      key: `booking:${row.id}`,
      bookingId: row.id,
      date: row.date,
      startTime: row.startTime,
      endTime: row.endTime,
      classTypeName: row.classTypeName,
      bookingType: row.bookingType as CalendarBookingType,
      bookingStatus: row.bookingStatus as CalendarBookingStatus,
      sessionStatus: row.sessionStatus as CalendarSessionStatus,
    };
    sources.push(entry);
    existingBySlotDate.set(`${row.classSlotId}|${row.date}`, entry);
  }

  const pastCandidates: Array<{
    enrollment: EnrollmentSlot;
    date: string;
    key: string;
  }> = [];
  const futureCandidates: Array<{
    enrollment: EnrollmentSlot;
    date: string;
    key: string;
  }> = [];
  const virtualSeen = new Set<string>();

  for (const enrollment of enrollmentRows) {
    const slotDateKey = (date: string) =>
      `${enrollment.classSlotId}|${date}`;
    const virtualKey = (date: string) =>
      `fixed:${enrollment.classSlotId}:${date}`;

    // Historico: datas estritamente anteriores a hoje, respeitando o
    // encerramento do vinculo e no maximo 20 ocorrencias por vinculo.
    const endedDay = enrollment.endDate
      ? addDays(enrollment.endDate, -1)
      : enrollment.status === "INATIVA"
        ? todayInStudio(enrollment.updatedAt)
        : yesterday;
    const lastHistoryDate = endedDay < yesterday ? endedDay : yesterday;
    for (const date of pastOccurrenceDates(
      { weekday: enrollment.weekday },
      enrollment.startDate,
      lastHistoryDate,
    )) {
      const key = virtualKey(date);
      if (virtualSeen.has(key)) continue;
      if (existingBySlotDate.has(slotDateKey(date))) continue;
      virtualSeen.add(key);
      pastCandidates.push({ enrollment, date, key });
    }

    // Janela futura materializada: apenas vinculos ativos que cobrem a data.
    if (enrollment.status !== "ATIVA") continue;
    const from = enrollment.startDate > today ? enrollment.startDate : today;
    const endLimit = enrollment.endDate
      ? addDays(enrollment.endDate, -1)
      : horizonEnd;
    const to = endLimit < horizonEnd ? endLimit : horizonEnd;
    if (from > to) continue;

    for (const date of occurrenceDates(
      { weekday: enrollment.weekday },
      from,
      to,
    )) {
      const key = virtualKey(date);
      if (virtualSeen.has(key)) continue;
      if (existingBySlotDate.has(slotDateKey(date))) continue;
      virtualSeen.add(key);
      futureCandidates.push({ enrollment, date, key });
    }
  }

  // Status das ocorrencias ja materializadas, inclusive as passadas (que nao
  // podem ser materializadas pela retaguarda).
  const slotIds = Array.from(
    new Set(
      [...pastCandidates, ...futureCandidates].map(
        (candidate) => candidate.enrollment.classSlotId,
      ),
    ),
  );
  const sessionStatusByKey = new Map<string, CalendarSessionStatus>();
  if (slotIds.length > 0) {
    const earliestSessionDate = pastCandidates.reduce(
      (earliest, candidate) =>
        candidate.date < earliest ? candidate.date : earliest,
      today,
    );
    const sessionRows = await db
      .select({
        classSlotId: classSessions.classSlotId,
        sessionDate: classSessions.sessionDate,
        status: classSessions.status,
      })
      .from(classSessions)
      .where(
        and(
          inArray(classSessions.classSlotId, slotIds),
          gte(classSessions.sessionDate, earliestSessionDate),
          lte(classSessions.sessionDate, horizonEnd),
        ),
      );
    for (const row of sessionRows) {
      sessionStatusByKey.set(
        `${row.classSlotId}|${row.sessionDate}`,
        row.status as CalendarSessionStatus,
      );
    }
  }

  for (const candidate of pastCandidates) {
    const { enrollment, date, key } = candidate;
    const sessionStatus =
      sessionStatusByKey.get(`${enrollment.classSlotId}|${date}`) ?? null;
    sources.push({
      key,
      bookingId: null,
      date,
      startTime: enrollment.startTime,
      endTime: enrollment.endTime,
      classTypeName: enrollment.classTypeName,
      bookingType: "FIXED",
      bookingStatus: null,
      sessionStatus,
    });
  }

  if (futureCandidates.length > 0) {
    const blocks = await loadBlockDates(db);
    for (const candidate of futureCandidates) {
      const { enrollment, date, key } = candidate;
      const materialized = await materializeSessionWithBlocks(
        db,
        { classSlotId: enrollment.classSlotId, date },
        blocks,
        now,
      );
      const sessionStatus = materialized.ok
        ? (materialized.value.status as CalendarSessionStatus)
        : (sessionStatusByKey.get(`${enrollment.classSlotId}|${date}`) ??
          null);
      sources.push({
        key,
        bookingId: null,
        date,
        startTime: enrollment.startTime,
        endTime: enrollment.endTime,
        classTypeName: enrollment.classTypeName,
        bookingType: "FIXED",
        bookingStatus: null,
        sessionStatus,
      });
    }
  }

  return buildCalendarLists(sources, now);
}
