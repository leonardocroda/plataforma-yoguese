import { eq } from "drizzle-orm";
import {
  bookingCreditUses,
  bookings,
  classSessions,
  classSlots,
  credits,
} from "../../../db/schema";
import type { Booking } from "../../bookings/services/bookings";
import type { DbClient } from "../../bookings/services/sessions";
import {
  absenceCreditExpiresAt,
  hoursUntilOccurrence,
  isEligibleForCredit,
} from "../domain/credit-rules";
import {
  cancelCredit,
  grantCredit,
  returnCredit,
  type Credit,
} from "./credits";

export type { DbClient };

export type BookingNonAttendanceInput = {
  bookingId: string;
  adminLabel?: string;
};

export type BookingCreditEffect = "RETURNED" | "CANCELLED" | "GRANTED";

export type BookingNonAttendanceResult =
  | {
      ok: true;
      value: {
        booking: Booking;
        noticeHours: number;
        status: "CANCELADA" | "FALTA";
        credit: Credit;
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
 * Aviso de nao comparecimento de reposicao e experimental cadastrada (AD-050).
 * A reposicao segue a regra de 24h e movimenta o credito original. A
 * experimental sempre fica CANCELADA e recebe um credito novo de reposicao com
 * vencimento ancorado na aula perdida. Tudo grava em uma unica transacao.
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
      if (booking.bookingType !== "MAKEUP" && booking.bookingType !== "EXPERIMENTAL") {
        return {
          ok: false,
          error: "reserva nao e reposicao ou experimental cadastrada",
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

      if (booking.bookingType === "EXPERIMENTAL") {
        const [cancelled] = await tx
          .update(bookings)
          .set({
            status: "CANCELADA",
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

      const eligible = isEligibleForCredit(noticeHours);
      const status = eligible ? ("CANCELADA" as const) : ("FALTA" as const);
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
