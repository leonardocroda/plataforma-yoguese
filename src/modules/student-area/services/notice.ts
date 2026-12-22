// Aviso de nao comparecimento do aluno na area do aluno (ALU-42 a ALU-54).
// Adapta o servico de aviso do fixo: valida entrada, exige vinculo fixo
// ativo, sessao AGENDADA e inicio futuro, materializa a ocorrencia se
// preciso e registra o aviso com o responsavel "aluno".

import { and, eq, gt, isNull, lte, or } from "drizzle-orm";
import {
  classSlots,
  classTypes,
  fixedEnrollments,
} from "../../../db/schema";
import type { DbClient } from "../../bookings/services/sessions";
import {
  hasBlock,
  materializeSession,
} from "../../bookings/services/sessions";
import {
  isDatePast,
  todayInStudio,
  weekdayOf,
} from "../../classes/domain/occurrences";
import { hoursUntilOccurrence } from "../../credits/domain/credit-rules";
import { registerNonAttendance } from "../../credits/services/cancellations";
import { isUuid } from "../../shared/uuid";
import { isValidDate } from "../../students/domain/validators";

export type { DbClient };

export type ServiceResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string; field?: string };

export type NotifyFixedAbsenceInput = {
  studentId: string;
  classSlotId: string;
  date: string;
};

export type NoticeOutcome = {
  bookingId: string;
  sessionId: string;
  classSlotId: string;
  date: string;
  status: "CANCELADA" | "FALTA";
  noticeHours: number;
  creditId: string | null;
  /** Vencimento do credito gerado; nulo quando o aviso nao gera credito. */
  creditExpiresAt: Date | null;
};

export const STUDENT_NOTICE_ERROR_MESSAGES = {
  invalidInput: "Não foi possível registrar o aviso. Confira a aula e a data.",
  unavailable: "Esta aula não está disponível para aviso.",
  cancelled:
    "Esta aula foi cancelada ou está bloqueada. Não é possível registrar o aviso.",
  started: "Esta aula já começou e não aceita mais aviso.",
  notEnrolled: "Você não está inscrito nesta aula fixa.",
  duplicate: "Você já registrou aviso para esta aula.",
  fallback: "Não foi possível registrar o aviso. Tente novamente.",
} as const;

/** Traduz os erros crus do servico de aviso para a voz neutra do aluno. */
export function mapStudentNoticeError(
  raw: string | null | undefined,
): string {
  const message = (raw ?? "").toLowerCase();

  if (message.includes("ocorrencia cancelada")) {
    return STUDENT_NOTICE_ERROR_MESSAGES.cancelled;
  }
  if (
    message.includes("bloqueada") ||
    message.includes("feriado") ||
    message.includes("recesso")
  ) {
    return STUDENT_NOTICE_ERROR_MESSAGES.cancelled;
  }
  if (message.includes("ja existe registro")) {
    return STUDENT_NOTICE_ERROR_MESSAGES.duplicate;
  }
  if (
    message.includes("nao e horario fixo") ||
    message.includes("nao e aluno fixo")
  ) {
    return STUDENT_NOTICE_ERROR_MESSAGES.notEnrolled;
  }
  if (
    message.includes("passado") ||
    message.includes("ja comecou") ||
    message.includes("ja iniciada") ||
    message.includes("aula iniciada")
  ) {
    return STUDENT_NOTICE_ERROR_MESSAGES.started;
  }
  if (
    message.includes("nao encontrad") ||
    message.includes("inativa") ||
    message.includes("modalidade") ||
    message.includes("data nao corresponde")
  ) {
    return STUDENT_NOTICE_ERROR_MESSAGES.unavailable;
  }

  return STUDENT_NOTICE_ERROR_MESSAGES.fallback;
}

/**
 * Registra o aviso de falta do aluno numa aula fixa. Recusa sem efeitos
 * sessao iniciada, cancelada ou bloqueada, data sem vinculo fixo ativo e
 * aviso ja registrado. Com 24h ou mais o aviso vira CANCELADA com 1 credito
 * CANCELAMENTO_AULA_FIXA; abaixo de 24h vira FALTA sem credito.
 */
export async function notifyFixedAbsence(
  db: DbClient,
  input: NotifyFixedAbsenceInput,
  now: Date = new Date(),
): Promise<ServiceResult<NoticeOutcome>> {
  if (!isUuid(input.studentId)) {
    return {
      ok: false,
      error: STUDENT_NOTICE_ERROR_MESSAGES.invalidInput,
      field: "studentId",
    };
  }
  if (!isUuid(input.classSlotId)) {
    return {
      ok: false,
      error: STUDENT_NOTICE_ERROR_MESSAGES.invalidInput,
      field: "classSlotId",
    };
  }
  if (!isValidDate(input.date)) {
    return {
      ok: false,
      error: STUDENT_NOTICE_ERROR_MESSAGES.invalidInput,
      field: "date",
    };
  }

  const today = todayInStudio(now);
  if (isDatePast(input.date, today)) {
    return {
      ok: false,
      error: STUDENT_NOTICE_ERROR_MESSAGES.started,
      field: "date",
    };
  }

  const [slotRow] = await db
    .select({ slot: classSlots, classTypeStatus: classTypes.status })
    .from(classSlots)
    .innerJoin(classTypes, eq(classTypes.id, classSlots.classTypeId))
    .where(eq(classSlots.id, input.classSlotId));
  if (!slotRow) {
    return {
      ok: false,
      error: STUDENT_NOTICE_ERROR_MESSAGES.unavailable,
      field: "classSlotId",
    };
  }
  const { slot } = slotRow;
  if (slotRow.classTypeStatus !== "ATIVA" || slot.status !== "ATIVA") {
    return {
      ok: false,
      error: STUDENT_NOTICE_ERROR_MESSAGES.unavailable,
      field: "classSlotId",
    };
  }
  if (weekdayOf(input.date) !== slot.weekday) {
    return {
      ok: false,
      error: STUDENT_NOTICE_ERROR_MESSAGES.unavailable,
      field: "date",
    };
  }

  // O aviso e do aluno fixo da turma: sem vinculo ativo que cubra a data
  // nao ha aula fixa a avisar (CRD-45).
  const [fixed] = await db
    .select({ id: fixedEnrollments.id })
    .from(fixedEnrollments)
    .where(
      and(
        eq(fixedEnrollments.classSlotId, input.classSlotId),
        eq(fixedEnrollments.studentId, input.studentId),
        eq(fixedEnrollments.status, "ATIVA"),
        lte(fixedEnrollments.startDate, input.date),
        or(
          isNull(fixedEnrollments.endDate),
          gt(fixedEnrollments.endDate, input.date),
        ),
      ),
    );
  if (!fixed) {
    return {
      ok: false,
      error: STUDENT_NOTICE_ERROR_MESSAGES.notEnrolled,
      field: "classSlotId",
    };
  }

  // A aula ja iniciada nao aceita mais aviso; a checagem vem antes de
  // materializar para nao deixar efeito nenhum na recusa.
  if (hoursUntilOccurrence(input.date, slot.startTime, now) <= 0) {
    return {
      ok: false,
      error: STUDENT_NOTICE_ERROR_MESSAGES.started,
      field: "date",
    };
  }

  // Feriado/recesso ou bloqueio da turma na data: recusa sem materializar a
  // ocorrencia nem alterar reservas ou creditos.
  if (await hasBlock(db, input.date, input.classSlotId)) {
    return {
      ok: false,
      error: STUDENT_NOTICE_ERROR_MESSAGES.cancelled,
      field: "date",
    };
  }

  const materialized = await materializeSession(
    db,
    { classSlotId: input.classSlotId, date: input.date },
    now,
  );
  if (!materialized.ok) {
    return {
      ok: false,
      error: mapStudentNoticeError(materialized.error),
      field: materialized.field,
    };
  }
  const session = materialized.value;
  if (session.status !== "AGENDADA") {
    return {
      ok: false,
      error: STUDENT_NOTICE_ERROR_MESSAGES.cancelled,
      field: "date",
    };
  }

  const result = await registerNonAttendance(
    db,
    {
      studentId: input.studentId,
      classSessionId: session.id,
      adminLabel: "aluno",
    },
    now,
  );

  if (!result.ok) {
    return {
      ok: false,
      error: mapStudentNoticeError(result.error),
      field: result.field,
    };
  }

  const { booking, status, noticeHours, credit } = result.value;
  return {
    ok: true,
    value: {
      bookingId: booking.id,
      sessionId: session.id,
      classSlotId: input.classSlotId,
      date: input.date,
      status,
      noticeHours,
      creditId: credit?.id ?? null,
      creditExpiresAt: credit?.expiresAt ?? null,
    },
  };
}
