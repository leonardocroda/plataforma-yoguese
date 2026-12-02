import { describe, expect, it } from "vitest";
import { creditStatusEnum } from "../../../../db/schema/credits";
import type { CreditStatus } from "../credit-status";
import { canReturnCredit, getCreditActions } from "../credit-actions";

describe("credit actions", () => {
  it("offers actions only for accepted states and requires confirmation for cancellation", () => {
    const expectedActions: Record<CreditStatus, string[]> = {
      DISPONIVEL: ["cancel"],
      RESERVADO: ["return", "cancel"],
      UTILIZADO: ["return", "cancel"],
      VENCIDO: ["cancel"],
      CANCELADO: ["return", "cancel"],
    };

    for (const status of creditStatusEnum.enumValues) {
      const actions = getCreditActions(status);
      expect(actions.map((action) => action.action)).toEqual(
        expectedActions[status],
      );
      expect(canReturnCredit(status)).toBe(
        expectedActions[status].includes("return"),
      );
      for (const action of actions) {
        expect(action.reasonRequired).toBe(true);
        expect(action.requiresConfirmation).toBe(action.action === "cancel");
        expect(action).not.toHaveProperty("disabled");
      }
    }
  });
});
