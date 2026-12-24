import { describe, expect, it } from "vitest";
import {
  cancelMakeupFeedback,
  formatCreditDateTime,
  formatCreditExpiryHint,
  formatDateTime,
  formatDayMonth,
  formatLongDate,
  formatRelativeFuture,
  formatWeekdayTime,
  makeupBookedMessage,
  noticeRegisteredMessage,
  summarizeAvailableCredits,
} from "../presentation";

// Apresentacao pura da area do aluno (ALU-34, ALU-37, ALU-41, ALU-60, ALU-76).

function studioInstant(date: string, time: string): Date {
  return new Date(`${date}T${time}-03:00`);
}

describe("student presentation", () => {
  it("formats the credit expiry hint for far, near and today", () => {
    const now = studioInstant("2026-12-21", "12:00:00");

    // No mesmo dia do estudio, mesmo faltando horas: vence hoje
    expect(
      formatCreditExpiryHint(
        now,
        studioInstant("2026-12-21", "23:59:59"),
      ),
    ).toBe("Vence hoje");
    expect(
      formatCreditExpiryHint(
        now,
        studioInstant("2026-12-22", "23:59:59"),
      ),
    ).toBe("Vence em 1 dia");
    expect(
      formatCreditExpiryHint(
        now,
        studioInstant("2026-12-24", "23:59:59"),
      ),
    ).toBe("Vence em 3 dias");
    // Borda de 7 dias ainda usa "Vence em N dias"
    expect(
      formatCreditExpiryHint(
        now,
        studioInstant("2026-12-28", "23:59:59"),
      ),
    ).toBe("Vence em 7 dias");
    // Acima de 7 dias: dia e mes abreviado
    expect(
      formatCreditExpiryHint(
        now,
        studioInstant("2026-12-29", "23:59:59"),
      ),
    ).toBe("O mais antigo vence em 29 dez");
    expect(
      formatCreditExpiryHint(
        now,
        studioInstant("2027-01-05", "23:59:59"),
      ),
    ).toBe("O mais antigo vence em 5 jan");

    // O dia de calendario e o do estudio: 01h UTC ainda e o dia anterior
    const lateNight = new Date("2026-12-22T01:00:00Z");
    expect(
      formatCreditExpiryHint(lateNight, new Date("2026-12-22T02:59:59.999Z")),
    ).toBe("Vence hoje");
  });

  it("formats relative future time in days hours and minutes", () => {
    const now = new Date("2026-12-21T12:00:00Z");

    expect(
      formatRelativeFuture(now, new Date(now.getTime() + 30_000)),
    ).toBe("daqui a menos de 1 minuto");
    expect(
      formatRelativeFuture(now, new Date(now.getTime() + 60_000)),
    ).toBe("daqui a 1 minuto");
    expect(
      formatRelativeFuture(now, new Date(now.getTime() + 5 * 60_000 + 59_000)),
    ).toBe("daqui a 5 minutos");
    expect(
      formatRelativeFuture(now, new Date(now.getTime() + 60 * 60_000)),
    ).toBe("daqui a 1 hora");
    expect(
      formatRelativeFuture(
        now,
        new Date(now.getTime() + 5 * 60 * 60_000 + 59 * 60_000),
      ),
    ).toBe("daqui a 5 horas");
    expect(
      formatRelativeFuture(now, new Date(now.getTime() + 24 * 60 * 60_000)),
    ).toBe("daqui a 1 dia");
    // Piso: 4 dias e 23 horas ainda sao 4 dias
    expect(
      formatRelativeFuture(
        now,
        new Date(now.getTime() + 4 * 24 * 60 * 60_000 + 23 * 60 * 60_000),
      ),
    ).toBe("daqui a 4 dias");
  });

  it("formats studio weekday and long dates in America/Sao_Paulo", () => {
    expect(formatWeekdayTime("2024-12-10", "19:00:00")).toBe("Terça, 19h");
    expect(formatWeekdayTime("2024-12-10", "19:30:00")).toBe("Terça, 19h30");
    expect(formatLongDate("2024-12-10")).toBe("Terça, 10 de dezembro");
    expect(formatDayMonth("2024-12-12")).toBe("12 dez");

    // 01h UTC de 11/12 ainda e 10/12 no fuso do estudio
    const instant = new Date("2024-12-11T01:00:00Z");
    expect(formatDateTime(instant)).toBe("10/12/2024, 22h");
    expect(formatCreditDateTime(instant)).toBe("10 dez, 22h");
  });

  it("summarizes only available unexpired credits and whether booking is possible", () => {
    const now = studioInstant("2026-12-21", "12:00:00");
    const oldest = studioInstant("2026-12-28", "23:59:59");
    const later = studioInstant("2027-01-10", "23:59:59");

    const summary = summarizeAvailableCredits(
      [
        { status: "DISPONIVEL", expiresAt: later },
        { status: "DISPONIVEL", expiresAt: oldest },
        { status: "RESERVADO", expiresAt: oldest },
        { status: "CANCELADO", expiresAt: oldest },
        { status: "UTILIZADO", expiresAt: oldest },
        // Persistido DISPONIVEL, mas ja vencido: nao conta
        {
          status: "DISPONIVEL",
          expiresAt: studioInstant("2026-12-20", "23:59:59"),
        },
      ],
      now,
    );

    expect(summary).toEqual({
      count: 2,
      oldestExpiresAt: oldest,
      expiryHint: "Vence em 7 dias",
      canBook: true,
    });

    expect(summarizeAvailableCredits([], now)).toEqual({
      count: 0,
      oldestExpiresAt: null,
      expiryHint: null,
      canBook: false,
    });
    expect(
      summarizeAvailableCredits(
        [
          { status: "RESERVADO", expiresAt: oldest },
          {
            status: "DISPONIVEL",
            expiresAt: studioInstant("2026-12-20", "23:59:59"),
          },
        ],
        now,
      ),
    ).toEqual({
      count: 0,
      oldestExpiresAt: null,
      expiryHint: null,
      canBook: false,
    });
  });

  it("builds the booking confirmation with date time and modality", () => {
    expect(
      makeupBookedMessage({
        date: "2024-12-10",
        startTime: "19:00:00",
        classTypeName: "Superioga clássico",
      }),
    ).toBe(
      "Aula extra agendada para Terça, 10 de dezembro, às 19h - Superioga clássico.",
    );
    expect(
      makeupBookedMessage({
        date: "2024-12-10",
        startTime: "19:30:00",
        classTypeName: "Yoga intenso",
      }),
    ).toContain("19h30");
    expect(
      makeupBookedMessage({
        date: "2024-12-10",
        startTime: "19:30:00",
        classTypeName: "Yoga intenso",
      }),
    ).toMatch(/^Aula extra agendada para .+ - Yoga intenso\.$/);
  });

  it("describes the returned and cancelled credit consequences", () => {
    const returned = cancelMakeupFeedback("DISPONIVEL");
    expect(returned).toContain("Aula extra cancelada");
    expect(returned).toContain("Disponível");
    expect(returned).toContain("vencimento original");

    const cancelled = cancelMakeupFeedback("CANCELADO");
    expect(cancelled).toContain("Aula extra cancelada");
    expect(cancelled).toContain("menos de 24 horas");
    expect(cancelled).toContain("cancelado");
    expect(cancelled).not.toBe(returned);

    expect(cancelMakeupFeedback(null)).toBe("Aula extra cancelada.");
    expect(returned).not.toContain("Reposição");
    expect(cancelled).not.toContain("Reposição");
  });

  it("shares the registered notice message for both notice bands without raw enums", () => {
    const credit = noticeRegisteredMessage("CANCELADA", "2026-12-16");
    expect(credit).toBe(
      "Aviso registrado. Você ganhou 1 crédito de reposição, válido até 15 jan.",
    );
    const noCredit = noticeRegisteredMessage("FALTA", "2026-12-16");
    expect(noCredit).toBe(
      "Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.",
    );
    expect(`${credit} ${noCredit}`).not.toMatch(/CANCELADA|FALTA/);
  });
});
