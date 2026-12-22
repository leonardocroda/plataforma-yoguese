import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { classTypes } from "../../../../db/schema";
import { clearTables, createStudents, createTestClass } from "../../../../test/fixtures";
import { PostgresTestInstance, startPostgres } from "../../../../test/postgres";
import { bookMakeupByAdmin } from "../makeups";
import {
  grantCredit,
  listStudentCredits,
  reserveCredit,
} from "../credits";

// Ocorrencia de uso e dados de origem dos creditos do aluno (ALU-88,
// ALU-91, ALU-92).

describe("credit usage", () => {
  let pg: PostgresTestInstance;

  beforeAll(async () => {
    pg = await startPostgres();
  }, 180_000);

  beforeEach(async () => {
    await clearTables(pg.db);
  });

  afterAll(async () => {
    await pg.pool.end();
    await pg.container.stop();
  });

  it("returns the used occurrence date time and modality for a used credit", async () => {
    const { slotId, classTypeId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
      startTime: "19:00:00",
      endTime: "20:00:00",
    });
    const [classType] = await pg.db
      .select({ name: classTypes.name })
      .from(classTypes)
      .where(eq(classTypes.id, classTypeId));
    const [student] = await createStudents(pg.db, 1);
    const granted = await grantCredit(pg.db, {
      studentId: student,
      source: "CONCESSAO_MANUAL",
      reason: "Credito para reposicao",
      adminLabel: "admin",
      generatedAt: new Date("2026-11-01T12:00:00Z"),
    });
    expect(granted.ok).toBe(true);
    if (!granted.ok) return;

    const booked = await bookMakeupByAdmin(
      pg.db,
      {
        studentId: student,
        classSlotId: slotId,
        date: "2026-11-10",
        creditId: granted.value.credit.id,
      },
      new Date("2026-11-02T12:00:00Z"),
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    // Depois do fim da aula a leitura efetiva vira UTILIZADO (ALU-88)
    const listed = await listStudentCredits(
      pg.db,
      student,
      new Date("2026-11-11T12:00:00Z"),
    );
    expect(listed).toHaveLength(1);
    expect(listed[0].id).toBe(granted.value.credit.id);
    expect(listed[0].status).toBe("UTILIZADO");
    expect(listed[0].usedBookingId).toBe(booked.value.id);
    expect(listed[0].usedOccurrence).toEqual({
      date: "2026-11-10",
      startTime: "19:00:00",
      endTime: "20:00:00",
      classTypeName: classType.name,
    });

    // Antes do fim da aula o vinculo e a mesma ocorrencia, mas reservado
    const before = await listStudentCredits(
      pg.db,
      student,
      new Date("2026-11-09T12:00:00Z"),
    );
    expect(before[0].status).toBe("RESERVADO");
    expect(before[0].usedOccurrence).toEqual({
      date: "2026-11-10",
      startTime: "19:00:00",
      endTime: "20:00:00",
      classTypeName: classType.name,
    });
  });

  it("returns source generation expiry and transaction history", async () => {
    const now = new Date("2026-11-09T15:00:00Z");
    const [student] = await createStudents(pg.db, 1);

    const granted = await grantCredit(
      pg.db,
      {
        studentId: student,
        source: "CONCESSAO_MANUAL",
        reason: "Bonificacao do estudio",
        adminLabel: "admin",
      },
      now,
    );
    expect(granted.ok).toBe(true);
    if (!granted.ok) return;

    // Credito reservado sem reserva vinculada nao tem ocorrencia de uso
    const reserved = await grantCredit(
      pg.db,
      {
        studentId: student,
        source: "CANCELAMENTO_ESTUDIO",
        reason: "Aula cancelada pelo estudio",
        adminLabel: "admin",
        generatedAt: new Date("2026-11-08T15:00:00Z"),
      },
      now,
    );
    expect(reserved.ok).toBe(true);
    if (!reserved.ok) return;
    const reservation = await reserveCredit(
      pg.db,
      { creditId: reserved.value.credit.id, studentId: student },
      now,
    );
    expect(reservation.ok).toBe(true);
    if (!reservation.ok) return;

    const listed = await listStudentCredits(pg.db, student, now);
    const manual = listed.find((credit) => credit.id === granted.value.credit.id);
    const withoutOccurrence = listed.find(
      (credit) => credit.id === reserved.value.credit.id,
    );
    expect(manual).toBeDefined();
    expect(withoutOccurrence).toBeDefined();
    if (!manual || !withoutOccurrence) return;

    expect(manual.source).toBe("CONCESSAO_MANUAL");
    expect(manual.generatedAt.toISOString()).toBe(now.toISOString());
    expect(manual.expiresAt.getTime() - manual.generatedAt.getTime()).toBe(
      30 * 24 * 60 * 60 * 1000,
    );
    expect(manual.status).toBe("DISPONIVEL");
    expect(manual.persistedStatus).toBe("DISPONIVEL");
    expect(manual.usedOccurrence).toBeNull();
    expect(manual.transactions).toHaveLength(1);
    expect(manual.transactions[0]).toMatchObject({
      creditId: manual.id,
      action: "CONCESSAO",
      previousStatus: null,
      newStatus: "DISPONIVEL",
      reason: "Bonificacao do estudio",
      adminLabel: "admin",
    });
    expect(manual.transactions[0].createdAt.toISOString()).toBe(
      now.toISOString(),
    );

    expect(withoutOccurrence.source).toBe("CANCELAMENTO_ESTUDIO");
    expect(withoutOccurrence.status).toBe("RESERVADO");
    expect(withoutOccurrence.usedBookingId).toBeNull();
    expect(withoutOccurrence.usedOccurrence).toBeNull();
    expect(withoutOccurrence.transactions.map((item) => item.action)).toEqual([
      "CONCESSAO",
      "RESERVA",
    ]);
  });
});
