import { describe, expect, it } from "vitest";

import { formatPlanPrice, PLAN_PRICE_HELP } from "../presentation";

function spaces(value: string): string {
  return value.replace(/\s/g, " ");
}

describe("plan presentation", () => {
  it("formats the stored price as BRL and explains the accepted input", () => {
    expect(spaces(formatPlanPrice("120.00"))).toBe("R$ 120,00");
    expect(spaces(formatPlanPrice("0"))).toBe("R$ 0,00");
    expect(spaces(formatPlanPrice("0.50"))).toBe("R$ 0,50");
    expect(PLAN_PRICE_HELP).toContain("180.00");
    expect(PLAN_PRICE_HELP).toContain("ponto decimal");
  });
});
