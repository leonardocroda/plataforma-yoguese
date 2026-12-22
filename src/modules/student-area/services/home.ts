// Leitura da Home do aluno (ALU-33 a ALU-41, ALU-45, ALU-48, ALU-55):
// resumo de creditos disponiveis, proxima ocorrencia ativa de cada vinculo
// fixo (janela de 8 semanas) com composicao e estado de aviso, e reposicoes
// ativas futuras em ordem cronologica.

import { and, asc, eq, gt, isNull, or } from "drizzle-orm";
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
import { absenceCreditExpiresAt } from "../../credits/domain/credit-rules";
import { getComposition } from "../../bookings/services/composition";
import { listStudentCredits } from "../../credits/services/credits";
import {
  formatDayMonth,
  formatRelativeFuture,
  summarizeAvailableCredits,
} from "../domain/presentation";
import type { DbClient } from "./calendar";

export type { DbClient };

const FIXED_WINDOW_DAYS = 8 * 7;

export type UpcomingFixedClass = {
  enrollmentId: string;
  classSlotId: string;
  sessionId: string;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
  weekday: number;
  startInstant: Date;
  relativeLabel: string;
  capacity: number;
  composition: {
    fixedCount: number;
    makeupCount: number;
    experimentalCount: number;
    singleCount: number;
    availableSpots: number;
    own: boolean;
  };
  notice: null | {
    status: "CANCELADA" | "FALTA";
    message: string;
  };
  canNotice: boolean;
};

export type UpcomingMakeup = {
  bookingId: string;
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
};

export type StudentHome = {
  studentName: string;
  availableCredits: {
    count: number;
    expiryHint: string | null;
    canBook: boolean;
  };
  fixedClasses: UpcomingFixedClass[];
  makeups: UpcomingMakeup[];
};

function noticeMessage(status: "CANCELADA" | "FALTA", date: string): string {
  if (status === "CANCELADA") {
    const expiryDay = todayInStudio(absenceCreditExpiresAt(date));
    return `Aviso registrado. Você ganhou 1 crédito de reposição, válido até ${formatDayMonth(expiryDay)}.`;
  }
  return "Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.";
}

/**
 * Home do aluno com dados sempre no fuso do estudio: resumo de creditos
 * disponiveis, proximas aulas fixas e reposicoes marcadas.
 */
export async function getStudentHome(
  db: DbClient,
  studentId: string,
  now: Date = new Date(),
): Promise<StudentHome> {
  const emptyCredits = {
    count: 0,
    expiryHint: null,
    canBook: false,
  };
  if (!isUuid(studentId)) {
    return {
      studentName: "",
      availableCredits: emptyCredits,
      fixedClasses: [],
      makeups: [],
    };
  }

  const [studentRows, studentCredits] = await Promise.all([
    db
      .select({ name: students.name })
      .from(students)
      .where(eq(students.id, studentId)),
    listStudentCredits(db, studentId, now),
  ]);
  const student = studentRows[0];
  if (!student) {
    return {
      studentName: "",
      availableCredits: emptyCredits,
      fixedClasses: [],
      makeups: [],
    };
  }

  const summary = summarizeAvailableCredits(studentCredits, now);
  const today = todayInStudio(now);
  const horizonEnd = addDays(today, FIXED_WINDOW_DAYS);

  const fixedClasses: UpcomingFixedClass[] = [];
  const enrollmentRows = await db
    .select({
      id: fixedEnrollments.id,
      classSlotId: fixedEnrollments.classSlotId,
      startDate: fixedEnrollments.startDate,
      endDate: fixedEnrollments.endDate,
      weekday: classSlots.weekday,
      startTime: classSlots.startTime,
      endTime: classSlots.endTime,
      capacity: classSlots.capacity,
      classTypeName: classTypes.name,
    })
    .from(fixedEnrollments)
    .innerJoin(classSlots, eq(fixedEnrollments.classSlotId, classSlots.id))
    .innerJoin(classTypes, eq(classSlots.classTypeId, classTypes.id))
    .where(
      and(
        eq(fixedEnrollments.studentId, studentId),
        eq(fixedEnrollments.status, "ATIVA"),
        or(
          isNull(fixedEnrollments.endDate),
          gt(fixedEnrollments.endDate, today),
        ),
      ),
    )
    .orderBy(asc(fixedEnrollments.startDate), asc(fixedEnrollments.id));

  for (const enrollment of enrollmentRows) {
    const from =
      enrollment.startDate > today ? enrollment.startDate : today;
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
      const startInstant = studioDateTimeToInstant(
        date,
        enrollment.startTime,
      );
      if (startInstant.getTime() <= now.getTime()) continue;

      const occurrence = await getComposition(
        db,
        { classSlotId: enrollment.classSlotId, date },
        now,
      );
      if (!occurrence.ok) break;
      if (occurrence.value.sessionStatus !== "AGENDADA") continue;

      const [noticeRow] = await db
        .select({ status: bookings.status })
        .from(bookings)
        .where(
          and(
            eq(bookings.studentId, studentId),
            eq(bookings.classSessionId, occurrence.value.sessionId),
            eq(bookings.bookingType, "FIXED"),
          ),
        );
      const noticeStatus =
        noticeRow &&
        (noticeRow.status === "CANCELADA" || noticeRow.status === "FALTA")
          ? (noticeRow.status as "CANCELADA" | "FALTA")
          : null;

      fixedClasses.push({
        enrollmentId: enrollment.id,
        classSlotId: enrollment.classSlotId,
        sessionId: occurrence.value.sessionId,
        date,
        startTime: enrollment.startTime,
        endTime: enrollment.endTime,
        classTypeName: enrollment.classTypeName,
        weekday: enrollment.weekday,
        startInstant,
        relativeLabel: formatRelativeFuture(now, startInstant),
        capacity: enrollment.capacity,
        composition: {
          fixedCount: occurrence.value.fixedCount,
          makeupCount: occurrence.value.makeupCount,
          experimentalCount: occurrence.value.experimentalCount,
          singleCount: occurrence.value.singleCount,
          availableSpots: occurrence.value.availableSpots,
          own: noticeStatus === null,
        },
        notice: noticeStatus
          ? { status: noticeStatus, message: noticeMessage(noticeStatus, date) }
          : null,
        canNotice: noticeStatus === null,
      });
      break;
    }
  }

  fixedClasses.sort((a, b) => {
    const byStart = a.startInstant.getTime() - b.startInstant.getTime();
    if (byStart !== 0) return byStart;
    return a.enrollmentId < b.enrollmentId ? -1 : a.enrollmentId > b.enrollmentId ? 1 : 0;
  });

  const makeupRows = await db
    .select({
      bookingId: bookings.id,
      date: classSessions.sessionDate,
      startTime: classSlots.startTime,
      endTime: classSlots.endTime,
      classTypeName: classTypes.name,
      sessionStatus: classSessions.status,
    })
    .from(bookings)
    .innerJoin(classSessions, eq(bookings.classSessionId, classSessions.id))
    .innerJoin(classSlots, eq(classSessions.classSlotId, classSlots.id))
    .innerJoin(classTypes, eq(classSlots.classTypeId, classTypes.id))
    .where(
      and(
        eq(bookings.studentId, studentId),
        eq(bookings.bookingType, "MAKEUP"),
        eq(bookings.status, "ATIVA"),
      ),
    )
    .orderBy(asc(classSessions.sessionDate), asc(classSlots.startTime));

  const makeups: UpcomingMakeup[] = makeupRows
    .filter(
      (row) =>
        row.sessionStatus === "AGENDADA" &&
        studioDateTimeToInstant(row.date, row.startTime).getTime() > now.getTime(),
    )
    .map((row) => ({
      bookingId: row.bookingId,
      date: row.date,
      startTime: row.startTime,
      endTime: row.endTime,
      classTypeName: row.classTypeName,
    }));

  return {
    studentName: student.name,
    availableCredits: {
      count: summary.count,
      expiryHint: summary.expiryHint,
      canBook: summary.canBook,
    },
    fixedClasses,
    makeups,
  };
}
