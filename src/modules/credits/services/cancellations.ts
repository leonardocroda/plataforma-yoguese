// Aviso de nao comparecimento do aluno fixo (CRD-01 a CRD-08, CRD-10) e
// cancelamento de aula pelo estudio (CRD-28 a CRD-31, CRD-33). O servico
// mexe em bookings/credits direto do schema: nao importa os servicos do
// modulo de reservas.

import { and, asc, eq, gt, inArray, isNull, lte, ne, or } from "drizzle-orm";
import {
  bookings,
  classSessions,
  classSlots,
  creditTransactions,
  credits,
  fixedEnrollments,
} from "../../../db/schema";
import type { DbClient } from "../../bookings/services/sessions";
import {
  isDatePast,
  todayInStudio,
} from "../../classes/domain/occurrences";
import { cancelExperimentalsForOccurrence } from "../../experimentals/services/cancellations";
import {
  absenceCreditExpiresAt,
  hoursUntilOccurrence,
} from "../domain/credit-rules";
import { resolveAbsence } from "../domain/absence-policy";
import {
  grantCredit,
  returnCredit,
  type Credit,
} from "./credits";

export type { DbClient };

export type Booking = typeof bookings.$inferSelect;

export type NonAttendanceInput = {
  studentId: string;
  classSessionId: string;
  /** Rotulo do responsavel pelo registro (AD-023). */
  adminLabel?: string;
};

export type NonAttendanceResult =
  | {
      ok: true;
      value: {
        booking: Booking;
        /** Antecedencia do aviso, em horas (CRD-10). */
        noticeHours: number;
        status: "CANCELADA" | "FALTA";
        credit: Credit | null;
      };
    }
  | { ok: false; error: string; field?: string };

/**
 * Registra, em nome do aluno, o aviso de nao comparecimento numa ocorrencia
 * (AD-023). O aviso vira uma linha BOOKING do tipo FIXED na ocorrencia, com
 * status CANCELADA quando ha 24h ou mais de antecedencia e FALTA quando nao
 * ha (CRD-02, CRD-03, AD-022). Com 24h ou mais o aluno ganha 1 credito
 * CANCELAMENTO_AULA_FIXA (CRD-04); com menos, nao ganha nada (CRD-06).
 * O vinculo fixo do aluno nao muda: o cancelamento e pontual (CRD-08).
 */
export async function registerNonAttendance(
  db: DbClient,
  input: NonAttendanceInput,
  now: Date = new Date(),
): Promise<NonAttendanceResult> {
  const [session] = await db
    .select()
    .from(classSessions)
    .where(eq(classSessions.id, input.classSessionId));
  if (!session) {
    return {
      ok: false,
      error: "ocorrencia nao encontrada",
      field: "classSessionId",
    };
  }
  if (session.status === "CANCELADA") {
    return {
      ok: false,
      error: "ocorrencia cancelada",
      field: "classSessionId",
    };
  }

  const [slot] = await db
    .select()
    .from(classSlots)
    .where(eq(classSlots.id, session.classSlotId));
  if (!slot) {
    return { ok: false, error: "turma nao encontrada", field: "classSessionId" };
  }

  const noticeHours = hoursUntilOccurrence(
    session.sessionDate,
    slot.startTime,
    now,
  );
  if (noticeHours < 0) {
    return {
      ok: false,
      error: "ocorrencia no passado nao aceita aviso",
      field: "classSessionId",
    };
  }

  // Status e credito vem da politica unica (AVU-35, AVU-37): a fixa gera
  // credito com 24h ou mais e fica sem credito abaixo disso.
  const outcome = resolveAbsence({
    bookingType: "FIXED",
    accessChannel: null,
    noticeHours,
  });
  const status = outcome.status;
  const eligible = outcome.credit === "GENERATE";

  // O aviso e do aluno fixo da turma: sem vinculo fixo ativo que cubra a
  // ocorrencia nao ha cancelamento de aula fixa a compensar (CRD-45).
  const [fixed] = await db
    .select({ id: fixedEnrollments.id })
    .from(fixedEnrollments)
    .where(
      and(
        eq(fixedEnrollments.classSlotId, session.classSlotId),
        eq(fixedEnrollments.studentId, input.studentId),
        eq(fixedEnrollments.status, "ATIVA"),
        lte(fixedEnrollments.startDate, session.sessionDate),
        or(
          isNull(fixedEnrollments.endDate),
          gt(fixedEnrollments.endDate, session.sessionDate),
        ),
      ),
    );
  if (!fixed) {
    return {
      ok: false,
      error: "aluno nao e horario fixo nesta ocorrencia",
      field: "studentId",
    };
  }

  return db.transaction(async (tx): Promise<NonAttendanceResult> => {
    // Trava a ocorrencia antes de ler o aviso: dois avisos simultaneos da
    // mesma ocorrencia se serializam e o segundo enxerga o registro gravado
    // pelo primeiro, recusando com duplicidade em vez de violar o indice
    // unico (AD-022, ALU-52).
    const [lockedSession] = await tx
      .select({ id: classSessions.id })
      .from(classSessions)
      .where(eq(classSessions.id, session.id))
      .for("update");
    if (!lockedSession) {
      return {
        ok: false,
        error: "ocorrencia nao encontrada",
        field: "classSessionId",
      };
    }

    // O indice unico do fixo permite um registro por aluno e ocorrencia: o
    // aviso ocupa a linha do aluno naquela ocorrencia
    const [existing] = await tx
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.classSessionId, session.id),
          eq(bookings.studentId, input.studentId),
          eq(bookings.bookingType, "FIXED"),
        ),
      )
      .for("update");

    if (existing && existing.status !== "ATIVA") {
      return {
        ok: false,
        error: "ja existe registro de cancelamento ou falta nesta ocorrencia",
        field: "classSessionId",
      };
    }

    let booking: Booking | undefined;
    if (existing) {
      [booking] = await tx
        .update(bookings)
        .set({
          status,
          // O aviso e o momento em que a reserva do aluno deixa de valer
          cancelledAt: now,
          cancelledBy: "ALUNO",
          updatedAt: now,
        })
        .where(eq(bookings.id, existing.id))
        .returning();
    } else {
      [booking] = await tx
        .insert(bookings)
        .values({
          studentId: input.studentId,
          classSessionId: session.id,
          bookingType: "FIXED",
          status,
          cancelledAt: now,
          cancelledBy: "ALUNO",
          createdAt: now,
        })
        .returning();
    }
    if (!booking) {
      return { ok: false, error: "falha ao gravar o aviso" };
    }

    if (!eligible) {
      return { ok: true, value: { booking, noticeHours, status, credit: null } };
    }

    const granted = await grantCredit(
      tx,
      {
        studentId: input.studentId,
        source: "CANCELAMENTO_AULA_FIXA",
        sourceBookingId: booking.id,
        sourceSessionId: session.id,
        reason: `Cancelamento da aula fixa com ${Math.floor(noticeHours)}h de antecedencia`,
        adminLabel: input.adminLabel ?? "admin",
        generatedAt: now,
        // O prazo de reposicao conta da aula perdida, nao do aviso (AD-047)
        expiresAt: absenceCreditExpiresAt(session.sessionDate),
      },
      now,
    );
    if (!granted.ok) return granted;

    return {
      ok: true,
      value: {
        booking,
        noticeHours,
        status,
        credit: granted.value.credit,
      },
    };
  });
}

export type WithdrawNonAttendanceInput = {
  /** O registro FIXED que guarda o aviso do aluno. */
  bookingId: string;
};

export type WithdrawNonAttendanceResult =
  | {
      ok: true;
      value: {
        booking: Booking;
        classSessionId: string;
        sessionDate: string;
        startTime: string;
        studentId: string;
        /** Havia credito gerado pelo aviso e ele foi apagado. */
        removedCredit: boolean;
      };
    }
  | { ok: false; error: string; field?: string };

/**
 * Retira um aviso de falta registrado por engano (AD-048): apaga o registro
 * FIXED do aviso e, quando o credito gerado ainda nao foi reservado nem
 * utilizado, apaga tambem o credito e as transacoes dele. O aluno volta a
 * contar pelo vinculo fixo ativo (AD-008). A retirada so vale antes do inicio
 * da aula e recusa ocorrencia cancelada pelo estudio, registro que nao e um
 * aviso do aluno e credito RESERVADO/UTILIZADO. Tudo em uma transacao: uma
 * recusa nao altera nada.
 */
export async function withdrawNonAttendance(
  db: DbClient,
  input: WithdrawNonAttendanceInput,
  now: Date = new Date(),
): Promise<WithdrawNonAttendanceResult> {
  return db.transaction(async (tx): Promise<WithdrawNonAttendanceResult> => {
    // Trava o aviso: duas retiradas simultaneas nao se cruzam e a segunda
    // nao encontra o registro
    const [booking] = await tx
      .select()
      .from(bookings)
      .where(eq(bookings.id, input.bookingId))
      .for("update");
    if (!booking) {
      return {
        ok: false,
        error: "aviso de falta nao encontrado",
        field: "bookingId",
      };
    }
    if (
      booking.bookingType !== "FIXED" ||
      (booking.status !== "CANCELADA" && booking.status !== "FALTA") ||
      booking.cancelledBy !== "ALUNO"
    ) {
      return {
        ok: false,
        error: "registro nao e um aviso de falta do aluno",
        field: "bookingId",
      };
    }

    const [session] = await tx
      .select()
      .from(classSessions)
      .where(eq(classSessions.id, booking.classSessionId));
    if (!session) {
      return {
        ok: false,
        error: "ocorrencia nao encontrada",
        field: "classSessionId",
      };
    }
    if (session.status === "CANCELADA") {
      return {
        ok: false,
        error: "ocorrencia cancelada pelo estudio",
        field: "classSessionId",
      };
    }

    const [slot] = await tx
      .select()
      .from(classSlots)
      .where(eq(classSlots.id, session.classSlotId));
    if (!slot) {
      return { ok: false, error: "turma nao encontrada" };
    }

    // A partir do inicio da aula o aviso vira historico (AD-048)
    if (hoursUntilOccurrence(session.sessionDate, slot.startTime, now) <= 0) {
      return {
        ok: false,
        error: "aula ja comecou: o aviso nao pode ser retirado",
        field: "classSessionId",
      };
    }

    const [credit] = await tx
      .select()
      .from(credits)
      .where(
        and(
          eq(credits.sourceBookingId, booking.id),
          eq(credits.source, "CANCELAMENTO_AULA_FIXA"),
        ),
      )
      .for("update");
    // O admin precisa resolver a reposicao antes de retirar o aviso (AD-048)
    if (credit && (credit.status === "RESERVADO" || credit.status === "UTILIZADO")) {
      return {
        ok: false,
        error: "credito ja reservado ou utilizado: resolva a reposicao antes",
        field: "creditId",
      };
    }

    // O credito sai antes do aviso: as FKs apontam do credito para a reserva
    if (credit) {
      await tx
        .delete(creditTransactions)
        .where(eq(creditTransactions.creditId, credit.id));
      await tx.delete(credits).where(eq(credits.id, credit.id));
    }
    await tx.delete(bookings).where(eq(bookings.id, booking.id));

    return {
      ok: true,
      value: {
        booking,
        classSessionId: session.id,
        sessionDate: session.sessionDate,
        startTime: slot.startTime,
        studentId: booking.studentId,
        removedCredit: Boolean(credit),
      },
    };
  });
}

export type AttendanceHistoryEntry = {
  bookingId: string;
  classSessionId: string;
  sessionDate: string;
  startTime: string;
  status: "CANCELADA" | "FALTA";
  /** Antecedencia do aviso, em horas (CRD-10). */
  noticeHours: number;
  cancelledAt: Date | null;
  cancelledBy: string | null;
  /** Data e hora do aviso. */
  createdAt: Date;
};

/**
 * Historico do aluno: os cancelamentos e faltas registrados, com data, hora,
 * ocorrencia, antecedencia e responsavel (CRD-10).
 */
export async function listStudentAttendanceHistory(
  db: DbClient,
  studentId: string,
): Promise<AttendanceHistoryEntry[]> {
  const rows = await db
    .select({
      booking: bookings,
      sessionDate: classSessions.sessionDate,
      startTime: classSlots.startTime,
    })
    .from(bookings)
    .innerJoin(classSessions, eq(classSessions.id, bookings.classSessionId))
    .innerJoin(classSlots, eq(classSlots.id, classSessions.classSlotId))
    .where(
      and(
        eq(bookings.studentId, studentId),
        eq(bookings.bookingType, "FIXED"),
        inArray(bookings.status, ["CANCELADA", "FALTA"]),
      ),
    )
    .orderBy(asc(bookings.createdAt));

  return rows.map((row) => ({
    bookingId: row.booking.id,
    classSessionId: row.booking.classSessionId,
    sessionDate: row.sessionDate,
    startTime: row.startTime,
    status: row.booking.status as "CANCELADA" | "FALTA",
    noticeHours: hoursUntilOccurrence(
      row.sessionDate,
      row.startTime,
      // O aviso e o instante em que a reserva deixou de valer
      row.booking.cancelledAt ?? row.booking.createdAt,
    ),
    cancelledAt: row.booking.cancelledAt,
    cancelledBy: row.booking.cancelledBy,
    createdAt: row.booking.createdAt,
  }));
}

export type StudioCancellationInput = {
  classSessionId: string;
  /** Rotulo do responsavel pelo cancelamento (AD-016). */
  adminLabel?: string;
};

export type StudioCancellationResult =
  | {
      ok: true;
      value: {
        session: typeof classSessions.$inferSelect;
        cancelledBookings: number;
        returnedCredits: number;
        grantedCredits: number;
      };
    }
  | { ok: false; error: string; field?: string };

/**
 * Cancela uma ocorrencia pelo estudio (CRD-28): a ocorrencia passa a
 * CANCELADA e as reservas ativas dela sao canceladas. O credito de uma
 * reposicao cancelada volta a DISPONIVEL com o vencimento original
 * (AD-020, CRD-30) e cada aluno fixo afetado recebe 1 credito
 * CANCELAMENTO_ESTUDIO (CRD-29). Repetir o cancelamento nao duplica credito
 * (CRD-31) e quem ja tem credito da ocorrencia nao recebe um segundo
 * (CRD-33). Ocorrencia BLOQUEADA por feriado/recesso e recusada (FER-09,
 * AD-031): o bloqueio ja comunica que a aula nao acontece e o PRD 7.1 veda
 * credito no feriado, entao o cancelamento - que geraria creditos - nao se
 * aplica. Ocorrencia de data passada tambem e recusada sem alterar nenhum
 * estado (AD-045).
 */
export async function cancelOccurrenceByStudio(
  db: DbClient,
  input: StudioCancellationInput,
  now: Date = new Date(),
): Promise<StudioCancellationResult> {
  return cancelOccurrence(
    db,
    input,
    { allowBlocked: false, allowPast: false, grantStudioCredits: true },
    now,
  );
}

/**
 * Cancela uma ocorrencia pela mudanca de agenda da turma (AD-013): a grade
 * antiga fecha e a ocorrencia futura dela vira CANCELADA. Diferente do
 * cancelamento pelo studio, a ocorrencia BLOQUEADA tambem e fechada - sem
 * isso ela ressuscitaria quando o bloqueio fosse removido (AD-027) - e nenhum
 * credito de estudio e gerado: a data esta de feriado/recesso, que veda
 * credito (PRD 7.1, AD-031).
 */
export async function cancelOccurrenceByScheduleEdit(
  db: DbClient,
  input: StudioCancellationInput,
  now: Date = new Date(),
): Promise<StudioCancellationResult> {
  return cancelOccurrence(
    db,
    input,
    { allowBlocked: true, allowPast: true, grantStudioCredits: false },
    now,
  );
}

type CancelOccurrenceOptions = {
  /** Fecha tambem a ocorrencia bloqueada por feriado/recesso. */
  allowBlocked: boolean;
  /** Permite alterar uma ocorrencia que ja passou. */
  allowPast: boolean;
  /** Gera credito CANCELAMENTO_ESTUDIO para cada aluno fixo afetado. */
  grantStudioCredits: boolean;
};

async function cancelOccurrence(
  db: DbClient,
  input: StudioCancellationInput,
  options: CancelOccurrenceOptions,
  now: Date,
): Promise<StudioCancellationResult> {
  const adminLabel = input.adminLabel ?? "admin";

  return db.transaction(async (tx): Promise<StudioCancellationResult> => {
    // Trava a ocorrencia: dois cancelamentos simultaneos nao se cruzam
    const [session] = await tx
      .select()
      .from(classSessions)
      .where(eq(classSessions.id, input.classSessionId))
      .for("update");
    if (!session) {
      return {
        ok: false,
        error: "ocorrencia nao encontrada",
        field: "classSessionId",
      };
    }
    if (
      !options.allowPast &&
      isDatePast(session.sessionDate, todayInStudio(now))
    ) {
      return {
        ok: false,
        error: "ocorrencia no passado nao pode ser cancelada pelo estudio",
        field: "classSessionId",
      };
    }
    if (session.status === "BLOQUEADA" && !options.allowBlocked) {
      return {
        ok: false,
        error: "ocorrencia bloqueada por feriado/recesso",
        field: "classSessionId",
      };
    }

    const [slot] = await tx
      .select()
      .from(classSlots)
      .where(eq(classSlots.id, session.classSlotId));
    if (!slot) {
      return { ok: false, error: "turma nao encontrada" };
    }

    await tx
      .update(classSessions)
      .set({ status: "CANCELADA", updatedAt: now })
      .where(eq(classSessions.id, session.id));

    // As reservas ativas da ocorrencia sao canceladas
    const activeBookings = await tx
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.classSessionId, session.id),
          eq(bookings.status, "ATIVA"),
        ),
      );

    let cancelledBookings = 0;
    let returnedCredits = 0;
    for (const booking of activeBookings) {
      const [cancelled] = await tx
        .update(bookings)
        .set({
          status: "CANCELADA",
          cancelledAt: now,
          cancelledBy: "ESTUDIO",
          updatedAt: now,
        })
        .where(eq(bookings.id, booking.id))
        .returning();
      if (!cancelled) continue;
      cancelledBookings += 1;

      // O credito da reposicao cancelada volta a DISPONIVEL (AD-020)
      const [credit] = await tx
        .select()
        .from(credits)
        .where(eq(credits.usedBookingId, booking.id));
      if (credit && credit.status === "RESERVADO") {
        const returned = await returnCredit(
          tx,
          {
            creditId: credit.id,
            reason: "Aula cancelada pelo estudio",
            adminLabel,
          },
          now,
        );
        if (returned.ok) returnedCredits += 1;
      }
    }

    // As experimentais da ocorrencia cancelada pelo estudio perdem o
    // direito a reagendar nao: viram CANCELADA_COM_DIREITO, porque a
    // impossibilidade foi do estudio (EXP-45)
    await cancelExperimentalsForOccurrence(tx, session.id, now);

    // Alunos fixos afetados: os do vinculo fixo e os da reserva fixa da
    // ocorrencia (inclusive quem ja avisou falta). Sem credito de estudio
    // (mudanca de agenda em data de feriado/recesso, PRD 7.1) nao ha quem
    // receba.
    const affected = new Set<string>();
    if (options.grantStudioCredits) {
      const fixedStudents = await tx
        .select({ studentId: fixedEnrollments.studentId })
        .from(fixedEnrollments)
        .where(
          and(
            eq(fixedEnrollments.classSlotId, slot.id),
            eq(fixedEnrollments.status, "ATIVA"),
            lte(fixedEnrollments.startDate, session.sessionDate),
            or(
              isNull(fixedEnrollments.endDate),
              gt(fixedEnrollments.endDate, session.sessionDate),
            ),
          ),
        );

      const fixedBookings = await tx
        .select({ studentId: bookings.studentId })
        .from(bookings)
        .where(
          and(
            eq(bookings.classSessionId, session.id),
            eq(bookings.bookingType, "FIXED"),
          ),
        );

      for (const row of fixedStudents) affected.add(row.studentId);
      for (const row of fixedBookings) affected.add(row.studentId);
    }

    let grantedCredits = 0;
    for (const studentId of affected) {
      // Quem ja tem credito da ocorrencia nao recebe um segundo (CRD-33)
      const existing = await tx
        .select({ id: credits.id })
        .from(credits)
        .where(
          and(
            eq(credits.studentId, studentId),
            eq(credits.sourceSessionId, session.id),
            ne(credits.status, "CANCELADO"),
          ),
        );
      if (existing.length > 0) continue;

      const granted = await grantCredit(
        tx,
        {
          studentId,
          source: "CANCELAMENTO_ESTUDIO",
          sourceSessionId: session.id,
          reason: "Aula cancelada pelo estudio",
          adminLabel,
          generatedAt: now,
        },
        now,
      );
      if (granted.ok) grantedCredits += 1;
    }

    const [cancelled] = await tx
      .select()
      .from(classSessions)
      .where(eq(classSessions.id, session.id));

    return {
      ok: true,
      value: {
        session: cancelled,
        cancelledBookings,
        returnedCredits,
        grantedCredits,
      },
    };
  });
}
