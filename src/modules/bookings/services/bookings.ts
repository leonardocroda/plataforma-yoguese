import { and, asc, desc, eq, gt, isNull, lte, or } from "drizzle-orm";
import {
  bookingCreditUses,
  bookings,
  classSessions,
  classSlots,
  classTypes,
  fixedEnrollments,
  students,
} from "../../../db/schema";
import { todayInStudio, isDatePast } from "../../classes/domain/occurrences";
import {
  lockCreditForUse,
  reserveCredit,
  type Credit,
} from "../../credits/services/credits";
import { isCreditValidForOccurrence } from "../../credits/domain/credit-rules";
import { DbClient, materializeSession } from "./sessions";
import { getOccurrenceComposition } from "./composition";

export type { DbClient };

export type BookingType = (typeof bookings.bookingType.enumValues)[number];
export type AccessChannel = (typeof bookings.accessChannel.enumValues)[number];

function isAccessChannel(value: unknown): value is AccessChannel {
  return (
    typeof value === "string" &&
    (bookings.accessChannel.enumValues as readonly string[]).includes(value)
  );
}

export type Booking = typeof bookings.$inferSelect;

export type BookingResult =
  | { ok: true; value: Booking }
  | { ok: false; error: string; field?: string };

export type BookingInput = {
  studentId: string;
  classSlotId: string;
  date: string;
  type: BookingType;
  /** Canal de acesso: obrigatorio na avulsa e proibido nos demais tipos. */
  accessChannel?: AccessChannel | null;
  /** Credito usado na reposicao: obrigatorio no tipo MAKEUP (CRD-18). */
  creditId?: string | null;
  /** Responsavel pela reserva do credito (rotulo enquanto nao ha auth). */
  adminLabel?: string;
};

/**
 * Cria reserva individual transacional (RES-14 a RES-19). Nesta slice a
 * marcacao e admin-only, sem auth (AD-010): FIXED na ocorrencia especifica,
 * MAKEUP ou EXPERIMENTAL. Mesmo aluno em SEGUNDA turma no mesmo dia e
 * permitido (AD-011); duplicado e so bloqueado na MESMA ocorrencia (RES-17).
 * O mesmo aluno nao pode ser fixo e reserva na mesma ocorrencia: ele contaria
 * duas vezes na mesma vaga.
 * Capacidade e garantida no servidor com SELECT FOR UPDATE na ocorrencia:
 * N reservas concorrentes na ultima vaga geram exatamente 1 confirmada
 * (RES-16). Enrollment ativo conta como fixo ate a data encerrada (RES-23).
 * A reposicao (MAKEUP) exige 1 credito DISPONIVEL valido do aluno: o
 * credito fica RESERVADO e ligado a reserva criada (CRD-17, CRD-18).
 */
export async function createBooking(
  db: DbClient,
  input: BookingInput,
  now: Date = new Date(),
): Promise<BookingResult> {
  if (
    (input.type === "SINGLE" && !isAccessChannel(input.accessChannel)) ||
    (input.type !== "SINGLE" && input.accessChannel != null)
  ) {
    return {
      ok: false,
      error: "canal de acesso invalido para o tipo de reserva",
      field: "accessChannel",
    };
  }

  if (isDatePast(input.date, todayInStudio(now))) {
    return {
      ok: false,
      error: "reserva em data passada nao e permitida",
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
      error: materialized.error,
      field: materialized.field,
    };
  }

  const session = materialized.value;
  if (session.status === "BLOQUEADA") {
    return { ok: false, error: "ocorrencia bloqueada por feriado/recesso" };
  }
  if (session.status === "CANCELADA") {
    return { ok: false, error: "ocorrencia cancelada" };
  }

  const [slot] = await db
    .select()
    .from(classSlots)
    .where(eq(classSlots.id, input.classSlotId));
  if (!slot) return { ok: false, error: "turma nao encontrada" };

  return db.transaction(async (tx): Promise<BookingResult> => {
    // Serializa reservas na mesma ocorrencia: quem chega depois ve a
    // ocupacao confirmada por quem chegou antes (READ COMMITTED re-le o
    // commit mais recente quando o statement roda apos destravar a linha).
    await tx
      .select({ id: classSessions.id })
      .from(classSessions)
      .where(eq(classSessions.id, session.id))
      .for("update");

    if (input.type === "SINGLE") {
      const [student] = await tx
        .select({ status: students.status })
        .from(students)
        .where(eq(students.id, input.studentId));
      if (
        !student ||
        (student.status !== "ATIVO" && student.status !== "AVULSO")
      ) {
        return {
          ok: false,
          error: "reserva avulsa exige aluno ATIVO ou AVULSO",
          field: "studentId",
        };
      }
    }

    const [duplicate] = await tx
      .select({ id: bookings.id })
      .from(bookings)
      .where(
        and(
          eq(bookings.classSessionId, session.id),
          eq(bookings.studentId, input.studentId),
          eq(bookings.status, "ATIVA"),
        ),
      );
    if (duplicate) {
      return {
        ok: false,
        error: "aluno ja possui reserva ativa nesta ocorrencia",
        field: "studentId",
      };
    }

    // O aluno fixo desta turma ja ocupa a vaga na ocorrencia: a reserva seria
    // a mesma pessoa duas vezes no mesmo lugar (RES-17).
    const [fixed] = await tx
      .select({ id: fixedEnrollments.id })
      .from(fixedEnrollments)
      .where(
        and(
          eq(fixedEnrollments.classSlotId, input.classSlotId),
          eq(fixedEnrollments.studentId, input.studentId),
          eq(fixedEnrollments.status, "ATIVA"),
          lte(fixedEnrollments.startDate, session.sessionDate),
          or(
            isNull(fixedEnrollments.endDate),
            gt(fixedEnrollments.endDate, session.sessionDate),
          ),
        ),
      );
    if (fixed) {
      return {
        ok: false,
        error: "aluno ja e horario fixo nesta ocorrencia",
        field: "studentId",
      };
    }

    // Composicao pela fonte unica do modulo (RES-27)
    const composition = await getOccurrenceComposition(tx, {
      classSlotId: input.classSlotId,
      sessionId: session.id,
      date: session.sessionDate,
      capacity: slot.capacity,
    });
    if (composition.availableSpots <= 0) {
      return { ok: false, error: "sem vaga disponivel nesta ocorrencia" };
    }

    // A reposicao exige 1 credito DISPONIVEL valido do aluno (CRD-17,
    // CRD-18). A linha do credito fica travada ate o fim da reserva: duas
    // reservas concorrentes com o mesmo credito confirmam so uma (CRD-22).
    let credit: Credit | null = null;
    if (input.type === "MAKEUP") {
      if (!input.creditId) {
        return {
          ok: false,
          error: "reposicao exige credito disponivel",
          field: "creditId",
        };
      }
      const locked = await lockCreditForUse(
        tx,
        { creditId: input.creditId, studentId: input.studentId },
        now,
      );
      if (!locked.ok) {
        return {
          ok: false,
          error: locked.error,
          field: locked.field ?? "creditId",
        };
      }
      // A aula de reposicao precisa acontecer ate o vencimento do credito,
      // mesmo que a reserva seja feita antes (AD-047)
      if (
        !isCreditValidForOccurrence(
          locked.value.expiresAt,
          session.sessionDate,
          slot.startTime,
        )
      ) {
        return {
          ok: false,
          error: "aula de reposicao comeca depois do vencimento do credito",
          field: "creditId",
        };
      }
      credit = locked.value;
    }

    const [created] = await tx
      .insert(bookings)
      .values({
        studentId: input.studentId,
        classSessionId: session.id,
        bookingType: input.type,
        accessChannel: input.accessChannel ?? null,
        status: "ATIVA",
      })
      .returning();

    if (!created) return { ok: false, error: "falha ao gravar reserva" };

    // A reposicao consome o credito: ele fica RESERVADO e ligado a reserva
    // (CRD-17)
    if (credit) {
      const reserved = await reserveCredit(
        tx,
        {
          creditId: credit.id,
          studentId: input.studentId,
          usedBookingId: created.id,
          adminLabel: input.adminLabel,
        },
        now,
      );
      if (!reserved.ok) {
        return {
          ok: false,
          error: reserved.error,
          field: reserved.field ?? "creditId",
        };
      }

      // O vinculo atual pode sair numa devolucao; o historico identifica
      // sempre o credito que agendou esta reposicao (AD-050)
      await tx.insert(bookingCreditUses).values({
        bookingId: created.id,
        creditId: credit.id,
        createdAt: now,
      });
    }

    return { ok: true, value: created };
  });
}

export type StudentBooking = {
  id: string;
  classSlotId: string;
  bookingType: BookingType;
  status: (typeof bookings.status.enumValues)[number];
  date: string;
  startTime: string;
  endTime: string;
  classTypeName: string;
};

/**
 * Historico de reservas do aluno (STUD-08): todas as reservas, do mais
 * recente. Leitura simples para o detalhe do aluno - as regras de reserva
 * ficam no createBooking.
 */
export async function listStudentBookings(
  db: DbClient,
  studentId: string,
): Promise<StudentBooking[]> {
  const rows = await db
    .select({
      id: bookings.id,
      classSlotId: classSlots.id,
      bookingType: bookings.bookingType,
      status: bookings.status,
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
    .orderBy(desc(classSessions.sessionDate), asc(classSlots.startTime));

  return rows;
}
