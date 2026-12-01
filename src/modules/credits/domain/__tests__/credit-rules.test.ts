import { describe, expect, it } from "vitest";
import {
  absenceCreditExpiresAt,
  creditExpiresAt,
  hoursUntilOccurrence,
  isCreditValidForDate,
  isCreditValidForOccurrence,
  isEligibleForCredit,
} from "../credit-rules";

// Regras de antecedencia e validade do credito (CRD-02 a CRD-06). A
// antecedencia e medida no fuso America/Sao_Paulo (UTC-3).
describe("credit rules", () => {
  it("measures the hours until the class start in the studio timezone", () => {
    // 2026-11-09 19:00 no fuso do estudio = 2026-11-09T22:00:00Z
    const now = new Date("2026-11-09T22:00:00Z");

    // Uma leitura ingênua de UTC diria 21h: a aula começa as 19:00 locais
    expect(hoursUntilOccurrence("2026-11-10", "19:00:00", now)).toBe(24);
    expect(
      hoursUntilOccurrence("2026-11-10", "19:00:00", new Date("2026-11-09T22:30:00Z")),
    ).toBe(23.5);
    // 2026-11-09T02:00:00Z = 2026-11-08 23:00 no fuso do estudio
    expect(
      hoursUntilOccurrence("2026-11-10", "19:00:00", new Date("2026-11-09T02:00:00Z")),
    ).toBe(44);
  });

  it("treats exactly 24 hours as eligible", () => {
    expect(isEligibleForCredit(24)).toBe(true);
    expect(isEligibleForCredit(24.5)).toBe(true);
  });

  it("treats 23 hours 59 minutes as not eligible", () => {
    expect(isEligibleForCredit(23 + 59 / 60)).toBe(false);
    expect(isEligibleForCredit(23.999)).toBe(false);
  });

  it("sets the credit expiry 30 days after the generation", () => {
    expect(creditExpiresAt(new Date("2026-11-09T12:00:00Z")).toISOString()).toBe(
      "2026-12-09T12:00:00.000Z",
    );
    // Vira o mes no meio do caminho
    expect(creditExpiresAt(new Date("2026-11-30T12:00:00Z")).toISOString()).toBe(
      "2026-12-30T12:00:00.000Z",
    );
  });

  it("absence credit expires at the end of the 30th day after the class", () => {
    // 2026-11-30 + 30 dias = 2026-12-30; no fuso do estudio (UTC-3) o fim do
    // dia e 2026-12-31T02:59:59.999Z
    expect(absenceCreditExpiresAt("2026-11-30").toISOString()).toBe(
      "2026-12-31T02:59:59.999Z",
    );
    // Vira o mes no meio do caminho
    expect(absenceCreditExpiresAt("2026-11-09").toISOString()).toBe(
      "2026-12-10T02:59:59.999Z",
    );
  });

  it("accepts a makeup that starts on the credit expiry day", () => {
    const expiresAt = absenceCreditExpiresAt("2026-11-30");

    // A aula do proprio dia do vencimento vale, inclusive no fim do dia
    expect(
      isCreditValidForOccurrence(expiresAt, "2026-12-30", "19:00:00"),
    ).toBe(true);
    expect(
      isCreditValidForOccurrence(expiresAt, "2026-12-30", "23:59:00"),
    ).toBe(true);
    // A do dia seguinte comeca depois do vencimento
    expect(
      isCreditValidForOccurrence(expiresAt, "2026-12-31", "19:00:00"),
    ).toBe(false);
  });

  it("accepts only dates up to the credit expiry day", () => {
    const expiresAt = absenceCreditExpiresAt("2026-11-30");

    expect(isCreditValidForDate(expiresAt, "2026-12-29")).toBe(true);
    expect(isCreditValidForDate(expiresAt, "2026-12-30")).toBe(true);
    expect(isCreditValidForDate(expiresAt, "2026-12-31")).toBe(false);
  });
});
