import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { bookings, credits } from "../../../../db/schema";
import {
  createStudents,
  createTestClass,
  clearTables,
  grantTestCredit,
} from "../../../../test/fixtures";
import { PostgresTestInstance, startPostgres } from "../../../../test/postgres";
import {
  addDays,
  nextOccurrence,
  studioDateTimeToInstant,
  todayInStudio,
} from "../../../classes/domain/occurrences";
import { hoursUntilOccurrence } from "../../domain/credit-rules";
import { grantCredit } from "../credits";
import {
  bookMakeupByAdmin,
  bookMakeupByStudent,
  cancelMakeup,
  getMakeupEligibility,
  listMakeupTargets,
} from "../makeups";

// Reposicao (CRD-17, CRD-19 a CRD-27).

const HOUR_MS = 60 * 60 * 1000;
const START_TIME = "19:00:00";

describe("makeups", () => {
  let pg: PostgresTestInstance;
  let today: string;
  let date: string;

  beforeAll(async () => {
    pg = await startPostgres();
  }, 180_000);

  beforeEach(async () => {
    await clearTables(pg.db);
    today = todayInStudio(new Date());
    date = nextOccurrence({ weekday: 3 }, today);
  });

  afterAll(async () => {
    await pg.pool.end();
    await pg.container.stop();
  });

  /** Turmas com vaga na data da ocorrencia (dia da semana padrao: terca). */
  async function createClasses(
    count: number,
    capacity = 8,
    weekday = 3,
  ): Promise<string[]> {
    const slots: string[] = [];
    for (let i = 0; i < count; i++) {
      const { slotId } = await createTestClass(pg.db, {
        weekday,
        capacity,
        startTime: START_TIME,
        endTime: "20:00:00",
      });
      slots.push(slotId);
    }
    return slots;
  }

  /** Instante do cancelamento: `hoursBefore` horas antes do inicio da aula. */
  function cancelInstant(occurrenceDate: string, hoursBefore: number): Date {
    const reference = new Date("2026-11-01T12:00:00Z");
    const toStart = hoursUntilOccurrence(occurrenceDate, START_TIME, reference);
    const start = new Date(
      reference.getTime() + Math.round(toStart * HOUR_MS),
    );
    return new Date(start.getTime() - hoursBefore * HOUR_MS);
  }

  /** Fim do dia no fuso do estudio (23:59:59.999). */
  function endOfDay(occurrenceDate: string): Date {
    return new Date(
      studioDateTimeToInstant(occurrenceDate, "23:59:59").getTime() + 999,
    );
  }

  it("blocks the third makeup of the week for the student self service", async () => {
    const [firstSlot] = await createClasses(1);
    const [secondSlot] = await createClasses(1, 8, 4);
    const [thirdSlot] = await createClasses(1, 8, 5);
    // Tres dias diferentes da mesma semana (terca, quarta e quinta)
    const secondDate = addDays(date, 1);
    const thirdDate = addDays(date, 2);
    const [student] = await createStudents(pg.db, 1);
    const creditsGranted = await Promise.all([
      grantTestCredit(pg.db, student),
      grantTestCredit(pg.db, student),
      grantTestCredit(pg.db, student),
    ]);

    const first = await bookMakeupByStudent(pg.db, {
      studentId: student,
      classSlotId: firstSlot,
      date,
      creditId: creditsGranted[0],
    });
    expect(first.ok).toBe(true);

    const second = await bookMakeupByStudent(pg.db, {
      studentId: student,
      classSlotId: secondSlot,
      date: secondDate,
      creditId: creditsGranted[1],
    });
    expect(second.ok).toBe(true);

    const third = await bookMakeupByStudent(pg.db, {
      studentId: student,
      classSlotId: thirdSlot,
      date: thirdDate,
      creditId: creditsGranted[2],
    });
    expect(third.ok).toBe(false);
    if (!third.ok) {
      expect(third.error).toContain("limite");
    }

    // Duas reposicoes confirmadas e o terceiro credito intacto
    const active = await pg.db.select().from(bookings);
    expect(active).toHaveLength(2);
    const [kept] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, creditsGranted[2]));
    expect(kept.status).toBe("DISPONIVEL");
    expect(kept.usedBookingId).toBeNull();
  });

  it("counts only the makeups of the occurrence week", async () => {
    const [tuesdaySlot] = await createClasses(1);
    const [wednesdaySlot] = await createClasses(1, 8, 4);
    const [thursdaySlot] = await createClasses(1, 8, 5);
    const [student] = await createStudents(pg.db, 1);
    const granted = await Promise.all([
      grantTestCredit(pg.db, student),
      grantTestCredit(pg.db, student),
      grantTestCredit(pg.db, student),
      grantTestCredit(pg.db, student),
    ]);

    // O pedido sai numa terceira semana: o limite nao pode contar a semana do
    // pedido, e a da ocorrencia (CRD-20)
    const requestMoment = new Date("2026-11-02T12:00:00Z");
    const weekA = "2026-11-10"; // terca, semana de 09 a 15 de novembro
    const weekA2 = "2026-11-11"; // quarta, mesma semana
    const weekA3 = "2026-11-12"; // quinta, mesma semana
    const weekB = "2026-11-17"; // terca, semana de 16 a 22 de novembro

    for (const [index, slotId, bookedDate] of [
      [0, tuesdaySlot, weekA],
      [1, wednesdaySlot, weekA2],
    ] as const) {
      const booked = await bookMakeupByStudent(
        pg.db,
        {
          studentId: student,
          classSlotId: slotId,
          date: bookedDate,
          creditId: granted[index],
        },
        requestMoment,
      );
      expect(booked.ok).toBe(true);
    }

    // A terceira reposicao na mesma semana da ocorrencia e bloqueada
    const third = await bookMakeupByStudent(
      pg.db,
      {
        studentId: student,
        classSlotId: thursdaySlot,
        date: weekA3,
        creditId: granted[2],
      },
      requestMoment,
    );
    expect(third.ok).toBe(false);
    if (!third.ok) {
      expect(third.error).toContain("limite");
    }

    // Na semana seguinte a mesma agenda passa
    const nextWeek = await bookMakeupByStudent(
      pg.db,
      {
        studentId: student,
        classSlotId: tuesdaySlot,
        date: weekB,
        creditId: granted[3],
      },
      requestMoment,
    );
    expect(nextWeek.ok).toBe(true);

    const active = await pg.db.select().from(bookings);
    expect(active).toHaveLength(3);
  });

  it("lets the admin book a makeup beyond the weekly limit and on a day with another class", async () => {
    const [tuesdaySlot] = await createClasses(1);
    const [tuesdaySecondSlot] = await createClasses(1);
    const [wednesdaySlot] = await createClasses(1, 8, 4);
    const wednesdayDate = addDays(date, 1);
    const [student] = await createStudents(pg.db, 1);
    const granted = await Promise.all([
      grantTestCredit(pg.db, student),
      grantTestCredit(pg.db, student),
      grantTestCredit(pg.db, student),
    ]);

    // Duas reposicoes do aluno em dias diferentes da mesma semana
    for (const [index, slotId, bookedDate] of [
      [0, tuesdaySlot, date],
      [1, wednesdaySlot, wednesdayDate],
    ] as const) {
      const booked = await bookMakeupByStudent(pg.db, {
        studentId: student,
        classSlotId: slotId,
        date: bookedDate,
        creditId: granted[index],
      });
      expect(booked.ok).toBe(true);
    }

    // O admin agenda a terceira reposicao da mesma semana, num dia em que o
    // aluno ja tem outra aula ativa
    const byAdmin = await bookMakeupByAdmin(pg.db, {
      studentId: student,
      classSlotId: tuesdaySecondSlot,
      date,
      creditId: granted[2],
    });
    expect(byAdmin.ok).toBe(true);

    const active = await pg.db.select().from(bookings);
    expect(active).toHaveLength(3);
    const [credit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, granted[2]));
    expect(credit.status).toBe("RESERVADO");
  });

  it("confirms one of two concurrent bookings with the same credit", async () => {
    const slots = await createClasses(2);
    const [student] = await createStudents(pg.db, 1);
    const creditId = await grantTestCredit(pg.db, student);

    const attempts = await Promise.allSettled(
      slots.map((classSlotId) =>
        bookMakeupByStudent(pg.db, {
          studentId: student,
          classSlotId,
          date,
          creditId,
        }),
      ),
    );

    expect(attempts.every((attempt) => attempt.status === "fulfilled")).toBe(
      true,
    );
    const results = attempts.map((attempt) =>
      attempt.status === "fulfilled"
        ? attempt.value
        : { ok: false as const, error: String(attempt.reason) },
    );
    const confirmed = results.filter((result) => result.ok);
    expect(confirmed).toHaveLength(1);

    // O credito ficou reservado uma unica vez, ligado a reserva confirmada
    const active = await pg.db.select().from(bookings);
    expect(active).toHaveLength(1);
    const [credit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, creditId));
    expect(credit.status).toBe("RESERVADO");
    expect(credit.usedBookingId).toBe(active[0].id);
  });

  it("allows a makeup in any class type", async () => {
    const [tuesdaySlot] = await createClasses(1);
    const [wednesdaySlot] = await createClasses(1, 8, 4);
    const wednesdayDate = addDays(date, 1);
    const [student] = await createStudents(pg.db, 1);
    const granted = await Promise.all([
      grantTestCredit(pg.db, student),
      grantTestCredit(pg.db, student),
    ]);

    for (const [index, slotId, bookedDate] of [
      [0, tuesdaySlot, date],
      [1, wednesdaySlot, wednesdayDate],
    ] as const) {
      const booked = await bookMakeupByStudent(pg.db, {
        studentId: student,
        classSlotId: slotId,
        date: bookedDate,
        creditId: granted[index],
      });
      expect(booked.ok).toBe(true);
      if (booked.ok) {
        expect(booked.value.bookingType).toBe("MAKEUP");
        expect(booked.value.status).toBe("ATIVA");
      }
    }
  });

  it("refuses a makeup after the credit expiry", async () => {
    const [slotId] = await createClasses(1);
    const [student] = await createStudents(pg.db, 1);
    // O credito vence no fim do dia anterior a aula; a reserva e tentada
    // antes disso, mas a ocorrencia comeca depois do vencimento (AD-047)
    const now = new Date(
      studioDateTimeToInstant(addDays(date, -2), "12:00:00"),
    );
    const granted = await grantCredit(
      pg.db,
      {
        studentId: student,
        source: "CONCESSAO_MANUAL",
        reason: "Credito que vence antes da aula",
        adminLabel: "testes",
        expiresAt: endOfDay(addDays(date, -1)),
      },
      now,
    );
    expect(granted.ok).toBe(true);
    if (!granted.ok) return;
    const creditId = granted.value.credit.id;

    const booked = await bookMakeupByAdmin(
      pg.db,
      { studentId: student, classSlotId: slotId, date, creditId },
      now,
    );

    expect(booked.ok).toBe(false);
    if (!booked.ok) {
      expect(booked.field).toBe("creditId");
      expect(booked.error).toContain("vencimento");
    }

    // Nenhuma reserva criada e o credito continua DISPONIVEL (AVC-03)
    expect(await pg.db.select().from(bookings)).toHaveLength(0);
    const [credit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, creditId));
    expect(credit.status).toBe("DISPONIVEL");
    expect(credit.usedBookingId).toBeNull();
  });

  it("accepts a makeup on the credit expiry day", async () => {
    const [slotId] = await createClasses(1);
    const [student] = await createStudents(pg.db, 1);
    // O credito vence no fim do proprio dia da aula (AVC-04)
    const now = new Date(
      studioDateTimeToInstant(addDays(date, -2), "12:00:00"),
    );
    const granted = await grantCredit(
      pg.db,
      {
        studentId: student,
        source: "CONCESSAO_MANUAL",
        reason: "Credito que vence no dia da aula",
        adminLabel: "testes",
        expiresAt: endOfDay(date),
      },
      now,
    );
    expect(granted.ok).toBe(true);
    if (!granted.ok) return;

    const booked = await bookMakeupByAdmin(
      pg.db,
      {
        studentId: student,
        classSlotId: slotId,
        date,
        creditId: granted.value.credit.id,
      },
      now,
    );

    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    const [credit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, granted.value.credit.id));
    expect(credit.status).toBe("RESERVADO");
    expect(credit.usedBookingId).toBe(booked.value.id);
  });

  it("reports no valid credit for a date after the expiry", async () => {
    const [student] = await createStudents(pg.db, 1);
    const now = new Date(studioDateTimeToInstant(today, "12:00:00"));
    // O credito ainda esta DISPONIVEL hoje, mas nao cobre a data de amanha
    const granted = await grantCredit(
      pg.db,
      {
        studentId: student,
        source: "CONCESSAO_MANUAL",
        reason: "Credito que vence hoje",
        adminLabel: "testes",
        expiresAt: endOfDay(today),
      },
      now,
    );
    expect(granted.ok).toBe(true);

    const eligibility = await getMakeupEligibility(
      pg.db,
      { studentId: student, date: addDays(today, 1) },
      now,
    );

    expect(eligibility.hasValidCredit).toBe(false);
    expect(eligibility.canBook).toBe(false);
    expect(eligibility.credits).toHaveLength(0);
    expect(eligibility.reason).toContain("nao tem credito");
  });

  it("reports eligibility and lists only classes with a free spot", async () => {
    const [withSpot] = await createClasses(1);
    const [full] = await createClasses(1, 1);
    const [student, other] = await createStudents(pg.db, 2);

    await grantTestCredit(pg.db, student);
    const occupied = await bookMakeupByStudent(pg.db, {
      studentId: other,
      classSlotId: full,
      date,
      creditId: await grantTestCredit(pg.db, other),
    });
    expect(occupied.ok).toBe(true);

    const eligibility = await getMakeupEligibility(pg.db, {
      studentId: student,
      date,
    });
    expect(eligibility.hasValidCredit).toBe(true);
    expect(eligibility.canBook).toBe(true);
    expect(eligibility.weeklyMakeups).toBe(0);
    expect(eligibility.weeklyLimit).toBe(2);
    expect(eligibility.credits).toHaveLength(1);
    expect(eligibility.reason).toBeNull();

    const targets = await listMakeupTargets(pg.db, { date });
    expect(targets.map((target) => target.classSlotId)).toEqual([withSpot]);
    expect(targets[0].availableSpots).toBe(8);
  });

  it("returns the credit to DISPONIVEL when the makeup is cancelled 24 hours ahead", async () => {
    const [slotId] = await createClasses(1);
    const [student] = await createStudents(pg.db, 1);
    const creditId = await grantTestCredit(pg.db, student);
    const [granted] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, creditId));
    const expiresAt = granted.expiresAt.toISOString();

    const booked = await bookMakeupByStudent(pg.db, {
      studentId: student,
      classSlotId: slotId,
      date,
      creditId,
    });
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    const cancelled = await cancelMakeup(
      pg.db,
      { bookingId: booked.value.id },
      cancelInstant(date, 24),
    );
    expect(cancelled.ok).toBe(true);
    if (cancelled.ok) {
      expect(cancelled.value.booking.status).toBe("CANCELADA");
      expect(cancelled.value.credit?.status).toBe("DISPONIVEL");
      expect(cancelled.value.credit?.expiresAt.toISOString()).toBe(expiresAt);
    }

    const [credit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, creditId));
    expect(credit.status).toBe("DISPONIVEL");
  });

  it("cancels the credit when the makeup is cancelled under 24 hours", async () => {
    const [slotId] = await createClasses(1);
    const [student] = await createStudents(pg.db, 1);
    const creditId = await grantTestCredit(pg.db, student);

    const booked = await bookMakeupByStudent(pg.db, {
      studentId: student,
      classSlotId: slotId,
      date,
      creditId,
    });
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    // 23h59 antes do inicio: um minuto a menos de antecedencia
    const cancelled = await cancelMakeup(
      pg.db,
      { bookingId: booked.value.id },
      new Date(cancelInstant(date, 24).getTime() + 60 * 1000),
    );
    expect(cancelled.ok).toBe(true);
    if (cancelled.ok) {
      expect(cancelled.value.booking.status).toBe("FALTA");
      expect(cancelled.value.credit?.status).toBe("CANCELADO");
    }

    const [credit] = await pg.db
      .select()
      .from(credits)
      .where(eq(credits.id, creditId));
    expect(credit.status).toBe("CANCELADO");
  });

  it("grants no new credit when a makeup is cancelled", async () => {
    const [slotId] = await createClasses(1);
    const [student] = await createStudents(pg.db, 1);
    const creditId = await grantTestCredit(pg.db, student);

    const booked = await bookMakeupByStudent(pg.db, {
      studentId: student,
      classSlotId: slotId,
      date,
      creditId,
    });
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    const cancelled = await cancelMakeup(
      pg.db,
      { bookingId: booked.value.id },
      cancelInstant(date, 48),
    );
    expect(cancelled.ok).toBe(true);

    // Nenhum credito novo: o mesmo credito continua sendo o do aluno
    const stored = await pg.db.select().from(credits);
    expect(stored).toHaveLength(1);
    expect(stored[0].id).toBe(creditId);
    expect(stored[0].source).toBe("CONCESSAO_MANUAL");
  });
});
