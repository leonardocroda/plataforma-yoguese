import { and, eq, gt, ne } from "drizzle-orm";
import {
  bookingCreditUses,
  bookings,
  classSessions,
  classSlots,
  credits,
  creditTransactions,
} from "../../../db/schema";
import type { Booking } from "../../bookings/services/bookings";
import { getOccurrenceComposition } from "../../bookings/services/composition";
import type { DbClient } from "../../bookings/services/sessions";
import {
  absenceCreditExpiresAt,
  hoursUntilOccurrence,
} from "../domain/credit-rules";
import { resolveAbsence } from "../domain/absence-policy";
import {
  cancelCredit,
  grantCredit,
  returnCredit,
  type Credit,
} from "./credits";
import { recordCreditTransaction } from "./transactions";

export type { DbClient };

export type BookingNonAttendanceInput = {
  bookingId: string;
  adminLabel?: string;
  /** Guarda opcional: so cancela reserva deste aluno (ALU-78). */
  expectedStudentId?: string;
  /** Guarda opcional: so cancela reserva deste tipo (ALU-78). */
  expectedBookingType?: "FIXED" | "MAKEUP" | "EXPERIMENTAL" | "SINGLE";
};

export type BookingCreditEffect = "RETURNED" | "CANCELLED" | "GRANTED" | "NONE";

export type BookingNonAttendanceResult =
  | {
      ok: true;
      value: {
        booking: Booking;
        noticeHours: number;
        status: "CANCELADA" | "FALTA";
        credit: Credit | null;
        creditEffect: BookingCreditEffect;
      };
    }
  | { ok: false; error: string; field?: string };

class CreditMovementFailure extends Error {
  constructor(
    message: string,
    readonly field?: string,
  ) {
    super(message);
  }
}

/**
 * Aviso de nao comparecimento de reposicao, experimental cadastrada (AD-050)
 * e avulsa (SINGLE). A reposicao segue a regra de 24h e movimenta o credito
 * original. A experimental sempre fica CANCELADA e recebe um credito novo de
 * reposicao com vencimento ancorado na aula perdida. A avulsa segue a mesma
 * antecedencia, mas nao gera, devolve nem cancela credito. O status e o
 * efeito vem da politica unica (resolveAbsence). Tudo grava em uma unica
 * transacao.
 */
export async function registerBookingNonAttendance(
  db: DbClient,
  input: BookingNonAttendanceInput,
  now: Date = new Date(),
): Promise<BookingNonAttendanceResult> {
  const [reference] = await db
    .select({ classSessionId: bookings.classSessionId })
    .from(bookings)
    .where(eq(bookings.id, input.bookingId));
  if (!reference) {
    return { ok: false, error: "reserva nao encontrada", field: "bookingId" };
  }

  try {
    return await db.transaction(async (tx): Promise<BookingNonAttendanceResult> => {
      const [session] = await tx
        .select()
        .from(classSessions)
        .where(eq(classSessions.id, reference.classSessionId))
        .for("update");
      if (!session) {
        return {
          ok: false,
          error: "ocorrencia nao encontrada",
          field: "classSessionId",
        };
      }

      const [booking] = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.id, input.bookingId))
        .for("update");
      if (!booking) {
        return { ok: false, error: "reserva nao encontrada", field: "bookingId" };
      }
      if (
        input.expectedStudentId !== undefined &&
        booking.studentId !== input.expectedStudentId
      ) {
        return {
          ok: false,
          error: "reserva nao pertence ao aluno",
          field: "bookingId",
        };
      }
      if (
        input.expectedBookingType !== undefined &&
        booking.bookingType !== input.expectedBookingType
      ) {
        return {
          ok: false,
          error:
            input.expectedBookingType === "MAKEUP"
              ? "reserva nao e reposicao"
              : "tipo de reserva nao corresponde ao esperado",
          field: "bookingId",
        };
      }
      if (
        booking.bookingType !== "MAKEUP" &&
        booking.bookingType !== "EXPERIMENTAL" &&
        booking.bookingType !== "SINGLE"
      ) {
        return {
          ok: false,
          error: "reserva nao e reposicao, experimental ou avulsa",
          field: "bookingId",
        };
      }
      if (booking.status !== "ATIVA") {
        return { ok: false, error: "reserva nao esta ativa", field: "bookingId" };
      }
      if (session.status === "CANCELADA" || session.status === "BLOQUEADA") {
        return {
          ok: false,
          error: "ocorrencia nao aceita aviso",
          field: "classSessionId",
        };
      }

      const [slot] = await tx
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
      if (noticeHours <= 0) {
        return {
          ok: false,
          error: "aula ja comecou: o aviso nao pode ser registrado",
          field: "classSessionId",
        };
      }

      const outcome = resolveAbsence({
        bookingType: booking.bookingType,
        accessChannel: booking.accessChannel,
        noticeHours,
      });

      // A avulsa nao movimenta credito: 24h ou mais vira CANCELADA, abaixo
      // vira FALTA, sempre com a vaga liberada (AVU-23, AVU-24, AVU-25).
      if (booking.bookingType === "SINGLE") {
        const [cancelled] = await tx
          .update(bookings)
          .set({
            status: outcome.status,
            cancelledAt: now,
            cancelledBy: "ALUNO",
            updatedAt: now,
          })
          .where(eq(bookings.id, booking.id))
          .returning();
        if (!cancelled) throw new CreditMovementFailure("falha ao gravar o aviso");

        return {
          ok: true,
          value: {
            booking: cancelled,
            noticeHours,
            status: outcome.status,
            credit: null,
            creditEffect: "NONE",
          },
        };
      }

      if (booking.bookingType === "EXPERIMENTAL") {
        const [cancelled] = await tx
          .update(bookings)
          .set({
            status: outcome.status,
            cancelledAt: now,
            cancelledBy: "ALUNO",
            updatedAt: now,
          })
          .where(eq(bookings.id, booking.id))
          .returning();
        if (!cancelled) throw new CreditMovementFailure("falha ao gravar o aviso");

        const granted = await grantCredit(
          tx,
          {
            studentId: booking.studentId,
            source: "CANCELAMENTO_AULA_EXPERIMENTAL",
            sourceBookingId: booking.id,
            sourceSessionId: session.id,
            reason: "Cancelamento de aula experimental com aviso da aluna",
            adminLabel: input.adminLabel ?? "aluno",
            generatedAt: now,
            expiresAt: absenceCreditExpiresAt(session.sessionDate),
          },
          now,
        );
        if (!granted.ok) {
          throw new CreditMovementFailure(granted.error, granted.field);
        }

        return {
          ok: true,
          value: {
            booking: cancelled,
            noticeHours,
            status: "CANCELADA",
            credit: granted.value.credit,
            creditEffect: "GRANTED",
          },
        };
      }

      const [use] = await tx
        .select()
        .from(bookingCreditUses)
        .where(eq(bookingCreditUses.bookingId, booking.id));
      if (!use) {
        return {
          ok: false,
          error: "credito original da reposicao nao identificado",
          field: "creditId",
        };
      }

      const [credit] = await tx
        .select()
        .from(credits)
        .where(eq(credits.id, use.creditId))
        .for("update");
      if (
        !credit ||
        credit.studentId !== booking.studentId ||
        credit.status !== "RESERVADO" ||
        credit.usedBookingId !== booking.id
      ) {
        return {
          ok: false,
          error: "credito original da reposicao nao esta reservado nesta aula",
          field: "creditId",
        };
      }

      const eligible = outcome.credit === "RETURN";
      const status = outcome.status;
      const [cancelled] = await tx
        .update(bookings)
        .set({
          status,
          cancelledAt: now,
          cancelledBy: "ALUNO",
          updatedAt: now,
        })
        .where(eq(bookings.id, booking.id))
        .returning();
      if (!cancelled) throw new CreditMovementFailure("falha ao gravar o aviso");

      const adminLabel = input.adminLabel ?? "aluno";
      const changed = eligible
        ? await returnCredit(
            tx,
            {
              creditId: credit.id,
              reason: "Reposicao cancelada com 24h ou mais de antecedencia",
              adminLabel,
            },
            now,
          )
        : await cancelCredit(
            tx,
            {
              creditId: credit.id,
              reason: "Reposicao cancelada com menos de 24h de antecedencia",
              adminLabel,
            },
            now,
          );
      if (!changed.ok) {
        throw new CreditMovementFailure(changed.error, changed.field);
      }

      return {
        ok: true,
        value: {
          booking: cancelled,
          noticeHours,
          status,
          credit: changed.value.credit,
          creditEffect: eligible ? "RETURNED" : "CANCELLED",
        },
      };
    });
  } catch (error) {
    if (error instanceof CreditMovementFailure) {
      return { ok: false, error: error.message, field: error.field };
    }
    throw error;
  }
}

export type WithdrawBookingNonAttendanceResult =
  | {
      ok: true;
      value: {
        booking: Booking;
        credit: Credit | null;
        classSessionId: string;
      };
    }
  | { ok: false; error: string; field?: string };

/**
 * Retira o aviso de reposicao, experimental ou avulsa antes do inicio. A vaga
 * e revalidada. Na reposicao, o credito original volta a RESERVADO; na
 * experimental, o credito gerado e removido se ainda nao estiver em uso; na
 * avulsa, nao ha credito a restaurar, so a reserva volta a ATIVA.
 */
export async function withdrawBookingNonAttendance(
  db: DbClient,
  input: BookingNonAttendanceInput,
  now: Date = new Date(),
): Promise<WithdrawBookingNonAttendanceResult> {
  const [reference] = await db
    .select({ classSessionId: bookings.classSessionId })
    .from(bookings)
    .where(eq(bookings.id, input.bookingId));
  if (!reference) {
    return { ok: false, error: "reserva nao encontrada", field: "bookingId" };
  }

  try {
    return await db.transaction(async (tx): Promise<WithdrawBookingNonAttendanceResult> => {
      const [session] = await tx
        .select()
        .from(classSessions)
        .where(eq(classSessions.id, reference.classSessionId))
        .for("update");
      if (!session) {
        return {
          ok: false,
          error: "ocorrencia nao encontrada",
          field: "classSessionId",
        };
      }

      const [booking] = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.id, input.bookingId))
        .for("update");
      if (!booking) {
        return { ok: false, error: "reserva nao encontrada", field: "bookingId" };
      }
      if (
        booking.bookingType !== "MAKEUP" &&
        booking.bookingType !== "EXPERIMENTAL" &&
        booking.bookingType !== "SINGLE"
      ) {
        return {
          ok: false,
          error: "reserva nao e reposicao, experimental ou avulsa",
          field: "bookingId",
        };
      }
      if (
        (booking.status !== "CANCELADA" && booking.status !== "FALTA") ||
        booking.cancelledBy !== "ALUNO" ||
        !booking.cancelledAt
      ) {
        return {
          ok: false,
          error: "registro nao e um aviso da aluna",
          field: "bookingId",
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
        return { ok: false, error: "turma nao encontrada", field: "classSessionId" };
      }
      if (hoursUntilOccurrence(session.sessionDate, slot.startTime, now) <= 0) {
        return {
          ok: false,
          error: "aula ja comecou: o aviso nao pode ser retirado",
          field: "classSessionId",
        };
      }

      const composition = await getOccurrenceComposition(tx, {
        classSlotId: slot.id,
        sessionId: session.id,
        date: session.sessionDate,
        capacity: slot.capacity,
      });
      if (composition.availableSpots <= 0) {
        return {
          ok: false,
          error: "a vaga liberada ja foi ocupada",
          field: "classSessionId",
        };
      }

      // A avulsa nao tem credito a restaurar: a retirada reativa a reserva e
      // ocupa a vaga novamente, depois da revalidacao da capacidade (AVU-29).
      if (booking.bookingType === "SINGLE") {
        const [reactivated] = await tx
          .update(bookings)
          .set({
            status: "ATIVA",
            cancelledAt: null,
            cancelledBy: null,
            updatedAt: now,
          })
          .where(eq(bookings.id, booking.id))
          .returning();
        if (!reactivated) throw new CreditMovementFailure("falha ao retirar o aviso");

        return {
          ok: true,
          value: { booking: reactivated, credit: null, classSessionId: session.id },
        };
      }

      if (booking.bookingType === "EXPERIMENTAL") {
        const [credit] = await tx
          .select()
          .from(credits)
          .where(
            and(
              eq(credits.sourceBookingId, booking.id),
              eq(credits.source, "CANCELAMENTO_AULA_EXPERIMENTAL"),
            ),
          )
          .for("update");
        if (!credit) {
          return {
            ok: false,
            error: "credito do aviso experimental nao encontrado",
            field: "creditId",
          };
        }
        if (credit.status === "RESERVADO" || credit.status === "UTILIZADO") {
          return {
            ok: false,
            error: "credito ja reservado ou utilizado: resolva a reposicao antes",
            field: "creditId",
          };
        }

        await tx
          .delete(creditTransactions)
          .where(eq(creditTransactions.creditId, credit.id));
        await tx.delete(credits).where(eq(credits.id, credit.id));

        const [reactivated] = await tx
          .update(bookings)
          .set({
            status: "ATIVA",
            cancelledAt: null,
            cancelledBy: null,
            updatedAt: now,
          })
          .where(eq(bookings.id, booking.id))
          .returning();
        if (!reactivated) throw new CreditMovementFailure("falha ao retirar o aviso");

        return {
          ok: true,
          value: { booking: reactivated, credit: null, classSessionId: session.id },
        };
      }

      const [use] = await tx
        .select()
        .from(bookingCreditUses)
        .where(eq(bookingCreditUses.bookingId, booking.id));
      if (!use) {
        return {
          ok: false,
          error: "credito original da reposicao nao identificado",
          field: "creditId",
        };
      }
      const [credit] = await tx
        .select()
        .from(credits)
        .where(eq(credits.id, use.creditId))
        .for("update");
      if (!credit || credit.studentId !== booking.studentId) {
        return {
          ok: false,
          error: "credito original da reposicao nao identificado",
          field: "creditId",
        };
      }

      const [laterUse] = await tx
        .select({ bookingId: bookingCreditUses.bookingId })
        .from(bookingCreditUses)
        .where(
          and(
            eq(bookingCreditUses.creditId, credit.id),
            ne(bookingCreditUses.bookingId, booking.id),
            gt(bookingCreditUses.createdAt, use.createdAt),
          ),
        )
        .limit(1);
      if (
        laterUse ||
        (credit.usedBookingId && credit.usedBookingId !== booking.id)
      ) {
        return {
          ok: false,
          error: "credito ja utilizado em outra reposicao",
          field: "creditId",
        };
      }
      if (credit.status !== "DISPONIVEL" && credit.status !== "CANCELADO") {
        return {
          ok: false,
          error: "credito nao pode ser restaurado no status atual",
          field: "creditId",
        };
      }

      const restored = await recordCreditTransaction(
        tx,
        {
          creditId: credit.id,
          action: "RETIRADA_AVISO",
          previousStatus: credit.status,
          newStatus: "RESERVADO",
          reason: "Retirada de aviso de reposicao",
          adminLabel: input.adminLabel ?? "aluno",
          usedBookingId: booking.id,
          manual: false,
        },
        now,
      );
      if (!restored.ok) {
        throw new CreditMovementFailure(restored.error, restored.field);
      }

      const [reactivated] = await tx
        .update(bookings)
        .set({
          status: "ATIVA",
          cancelledAt: null,
          cancelledBy: null,
          updatedAt: now,
        })
        .where(eq(bookings.id, booking.id))
        .returning();
      if (!reactivated) throw new CreditMovementFailure("falha ao retirar o aviso");

      const [storedCredit] = await tx
        .select()
        .from(credits)
        .where(eq(credits.id, credit.id));
      return {
        ok: true,
        value: {
          booking: reactivated,
          credit: storedCredit,
          classSessionId: session.id,
        },
      };
    });
  } catch (error) {
    if (error instanceof CreditMovementFailure) {
      return { ok: false, error: error.message, field: error.field };
    }
    throw error;
  }
}
