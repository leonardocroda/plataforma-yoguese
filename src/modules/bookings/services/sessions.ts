import { and, eq, gte, inArray, notExists, or } from "drizzle-orm";
import { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../../../db/schema";
import {
  bookings,
  classDateBlocks,
  classSessions,
  classSlots,
  classTypes,
  credits,
  experimentals,
  experimentalReschedules,
  holidays,
  studioClosures,
} from "../../../db/schema";
import {
  todayInStudio,
  isDatePast,
  weekdayOf,
} from "../../classes/domain/occurrences";
import {
  cancelOccurrenceByScheduleEdit,
  cancelOccurrenceByStudio,
} from "../../credits/services/cancellations";
import {
  BlockDate,
  isOccurrenceCoveredByBlocks,
} from "../domain/blocks";

export type DbClient = NodePgDatabase<typeof schema>;

export type Session = typeof classSessions.$inferSelect;

export type SessionResult =
  | { ok: true; value: Session }
  | { ok: false; error: string; field?: string };

/**
 * Get-or-create da ocorrencia de (slot, data) - RES-06. Idempotente, sem job
 * e sem horizonte fixo (AD-008). Marca BLOQUEADA em feriado/recesso (RES-07)
 * e recusa materializar data passada para agendamento (RES-10).
 *
 * Turma ou modalidade inativa nao materializa nem aceita reserva: a recusa
 * vale tambem para a ocorrencia que ja existia (RES-04, AD-014). A
 * ocorrencia de uma turma so existe no dia da semana dela.
 */
export async function materializeSession(
  db: DbClient,
  input: { classSlotId: string; date: string },
  now: Date = new Date(),
): Promise<SessionResult> {
  const blocks = await loadBlockDates(db);
  return materializeSessionWithBlocks(db, input, blocks, now);
}

/**
 * Materializa a ocorrencia com os bloqueios ja carregados pelo chamador. O
 * leitor em lote usa esta variante para consultar os bloqueios uma vez so.
 */
export async function materializeSessionWithBlocks(
  db: DbClient,
  input: { classSlotId: string; date: string },
  blocks: BlockDate[],
  now: Date = new Date(),
): Promise<SessionResult> {
  const today = todayInStudio(now);
  if (isDatePast(input.date, today)) {
    return {
      ok: false,
      error: "data passada nao permite materializacao para agendamento",
      field: "date",
    };
  }

  const [slot] = await db
    .select()
    .from(classSlots)
    .where(eq(classSlots.id, input.classSlotId));

  if (!slot) {
    return { ok: false, error: "turma nao encontrada" };
  }

  const [classType] = await db
    .select()
    .from(classTypes)
    .where(eq(classTypes.id, slot.classTypeId));

  if (!classType) {
    return { ok: false, error: "modalidade nao encontrada" };
  }

  if (slot.status === "INATIVA") {
    return {
      ok: false,
      error: "turma inativa nao gera ocorrencias nem aceita reservas",
      field: "status",
    };
  }
  if (classType.status === "INATIVA") {
    return {
      ok: false,
      error: "modalidade inativa nao gera ocorrencias nem aceita reservas",
      field: "status",
    };
  }

  const [existing] = await db
    .select()
    .from(classSessions)
    .where(
      and(
        eq(classSessions.classSlotId, input.classSlotId),
        eq(classSessions.sessionDate, input.date),
      ),
    );

  const blocked = await hasBlock(
    db,
    input.date,
    input.classSlotId,
    blocks,
  );

  if (existing) {
    // Bloqueio registrado depois da materializacao reflete na ocorrencia
    if (blocked && existing.status === "AGENDADA") {
      const [updated] = await db
        .update(classSessions)
        .set({ status: "BLOQUEADA", updatedAt: now })
        .where(eq(classSessions.id, existing.id))
        .returning();
      return { ok: true, value: updated };
    }
    return { ok: true, value: existing };
  }

  // A ocorrencia de uma turma so existe no dia da semana dela (RES-06)
  if (weekdayOf(input.date) !== slot.weekday) {
    return {
      ok: false,
      error: "data nao corresponde ao dia da semana da turma",
      field: "date",
    };
  }

  const [created] = await db
    .insert(classSessions)
    .values({
      classSlotId: input.classSlotId,
      sessionDate: input.date,
      status: blocked ? "BLOQUEADA" : "AGENDADA",
    })
    // Idempotencia em corrida de duas leituras simultaneas (RES-19 do spec)
    .onConflictDoNothing({
      target: [classSessions.classSlotId, classSessions.sessionDate],
    })
    .returning();

  if (created) return { ok: true, value: created };

  // Perdeu a corrida de insercao: a sessao ja existe, devolve a existente
  const [winner] = await db
    .select()
    .from(classSessions)
    .where(
      and(
        eq(classSessions.classSlotId, input.classSlotId),
        eq(classSessions.sessionDate, input.date),
      ),
    );
  return winner
    ? { ok: true, value: winner }
    : { ok: false, error: "falha ao materializar ocorrencia" };
}

/**
 * Resumo do cancelamento das ocorrencias futuras de uma turma (TURM-16).
 */
export type ScheduleEditSummary = {
  /** Ocorrencias futuras da grade antiga canceladas que ficaram no historico. */
  cancelledOccurrences: number;
  /** Ocorrencias futuras da grade antiga apagadas por nao terem historico. */
  removedOccurrences: number;
  /** Creditos CANCELAMENTO_ESTUDIO gerados (1 por aluno fixo afetado, por ocorrencia). */
  grantedCredits: number;
};

/**
 * Cancela as ocorrencias futuras de uma turma e libera as vagas das reservas
 * ativas delas (AD-013). O historico e preservado: as reservas ficam
 * CANCELADA, nao sao apagadas. Cada ocorrencia AGENDADA cancelada gera 1
 * credito CANCELAMENTO_ESTUDIO por aluno fixo afetado (AD-017, CRD-32), pelo
 * mesmo caminho do cancelamento de aula pelo estudio.
 *
 * As ocorrencias que esta chamada cancelou e que nao tem nenhum vinculo
 * (reserva, credito, experimental ou reagendamento) sao apagadas: sem isso elas
 * ficariam CANCELADA na grade para sempre (AD-051).
 *
 * A ocorrencia BLOQUEADA da grade antiga tambem fecha: sem isso ela
 * ressuscitaria quando o bloqueio fosse removido (AD-027). Nao gera credito -
 * a data esta de feriado/recesso, que veda credito (PRD 7.1, AD-031).
 *
 * Devolve o resumo da operacao: quantas ocorrencias da grade antiga ficaram
 * canceladas com historico, quantas foram apagadas e quantos creditos de
 * estudio foram gerados (TURM-16, AD-051).
 */
export async function cancelFutureSessions(
  db: DbClient,
  input: { classSlotId: string; fromDate: string },
  now: Date = new Date(),
): Promise<ScheduleEditSummary> {
  const sessions = await db
    .select({ id: classSessions.id, status: classSessions.status })
    .from(classSessions)
    .where(
      and(
        eq(classSessions.classSlotId, input.classSlotId),
        gte(classSessions.sessionDate, input.fromDate),
        inArray(classSessions.status, ["AGENDADA", "BLOQUEADA"]),
      ),
    );

  let cancelledOccurrences = 0;
  let grantedCredits = 0;
  const cancelledSessionIds: string[] = [];

  // O cancelamento pelo estudio cancela a ocorrencia, as reservas e devolve
  // o credito das reposicoes, e da o credito do estudio aos fixos afetados
  for (const session of sessions) {
    const cancelled =
      session.status === "BLOQUEADA"
        ? await cancelOccurrenceByScheduleEdit(
            db,
            { classSessionId: session.id },
            now,
          )
        : await cancelOccurrenceByStudio(
            db,
            { classSessionId: session.id },
            now,
          );
    if (!cancelled.ok) continue;
    cancelledSessionIds.push(session.id);
    cancelledOccurrences += 1;
    grantedCredits += cancelled.value.grantedCredits;
  }

  // Sem nenhum vinculo, a ocorrencia cancelada e lixo na grade: o resíduo da
  // grade antiga e apagado junto com a edicao (AD-051). O historico fica: o
  // que tem reserva, credito, experimental ou reagendamento continua CANCELADA.
  const removedOccurrences = await deleteEmptyCancelledSessions(
    db,
    cancelledSessionIds,
  );

  return {
    cancelledOccurrences: cancelledOccurrences - removedOccurrences,
    removedOccurrences,
    grantedCredits,
  };
}

/**
 * Apaga as sessoes informadas que nao tem reserva, credito, experimental nem
 * reagendamento. A lista vem de quem acabou de cancela-las, entao residuo de
 * edicoes anteriores nunca entra na limpeza (AD-051).
 */
async function deleteEmptyCancelledSessions(
  db: DbClient,
  sessionIds: string[],
): Promise<number> {
  if (sessionIds.length === 0) return 0;

  const removed = await db
    .delete(classSessions)
    .where(
      and(
        inArray(classSessions.id, sessionIds),
        notExists(
          db
            .select({ id: bookings.id })
            .from(bookings)
            .where(eq(bookings.classSessionId, classSessions.id)),
        ),
        notExists(
          db
            .select({ id: credits.id })
            .from(credits)
            .where(eq(credits.sourceSessionId, classSessions.id)),
        ),
        notExists(
          db
            .select({ id: experimentals.id })
            .from(experimentals)
            .where(eq(experimentals.classSessionId, classSessions.id)),
        ),
        notExists(
          db
            .select({ id: experimentalReschedules.id })
            .from(experimentalReschedules)
            .where(
              or(
                eq(experimentalReschedules.fromSessionId, classSessions.id),
                eq(experimentalReschedules.toSessionId, classSessions.id),
              ),
            ),
        ),
      ),
    )
    .returning({ id: classSessions.id });

  return removed.length;
}

/** Carrega todos os bloqueios globais e por turma/data. */
export async function loadBlockDates(db: DbClient): Promise<BlockDate[]> {
  const holidayRows = await db.select({ date: holidays.date }).from(holidays);
  const closureRows = await db
    .select({
      startDate: studioClosures.startDate,
      endDate: studioClosures.endDate,
    })
    .from(studioClosures);
  const classBlockRows = await db
    .select({
      classSlotId: classDateBlocks.classSlotId,
      date: classDateBlocks.sessionDate,
    })
    .from(classDateBlocks);

  return [
    ...holidayRows.map((row) => ({ kind: "holiday" as const, date: row.date })),
    ...closureRows.map((row) => ({
      kind: "closure" as const,
      startDate: row.startDate,
      endDate: row.endDate,
    })),
    ...classBlockRows.map((row) => ({
      kind: "classSlot" as const,
      classSlotId: row.classSlotId,
      date: row.date,
    })),
  ];
}

/**
 * A ocorrencia da turma esta bloqueada por um bloqueio global ou pelo
 * bloqueio da propria turma na data. Os bloqueios pre-carregados evitam uma
 * nova consulta quando o chamador ja os carregou em lote.
 */
export async function hasBlock(
  db: DbClient,
  date: string,
  classSlotId: string,
  preloadedBlocks?: BlockDate[],
): Promise<boolean> {
  const blocks = preloadedBlocks ?? (await loadBlockDates(db));
  return isOccurrenceCoveredByBlocks(date, classSlotId, blocks);
}
