import { describe, expect, it } from "vitest";

import { scheduleEditMessage } from "../schedule-edit-message";

describe("schedule edit message", () => {
  it("reports removed, kept and granted credits", () => {
    expect(
      scheduleEditMessage({
        removedOccurrences: 2,
        cancelledOccurrences: 1,
        grantedCredits: 3,
      }),
    ).toBe(
      "Turma atualizada. 2 ocorrências da grade antiga removidas, 1 cancelada com histórico e 3 créditos gerados.",
    );
  });

  it("uses the singular in every count", () => {
    expect(
      scheduleEditMessage({
        removedOccurrences: 1,
        cancelledOccurrences: 1,
        grantedCredits: 1,
      }),
    ).toBe(
      "Turma atualizada. 1 ocorrência da grade antiga removida, 1 cancelada com histórico e 1 crédito gerado.",
    );
  });

  it("keeps the plural with zero", () => {
    expect(
      scheduleEditMessage({
        removedOccurrences: 0,
        cancelledOccurrences: 0,
        grantedCredits: 0,
      }),
    ).toBe(
      "Turma atualizada. 0 ocorrências da grade antiga removidas, 0 canceladas com histórico e 0 créditos gerados.",
    );
  });
});
