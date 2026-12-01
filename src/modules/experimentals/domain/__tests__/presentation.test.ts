import { describe, expect, it } from "vitest";

import {
  formatConversionScheduleLabel,
  hasAtLeastOneChoice,
} from "../presentation";

describe("experimental choices", () => {
  it("labels each schedule with weekday, time and modality and requires one choice", () => {
    expect(
      formatConversionScheduleLabel({
        id: "segunda-19",
        weekday: 2,
        startTime: "19:00:00",
        classTypeName: "Yoga Clássico",
      }),
    ).toBe("Segunda às 19h · Yoga Clássico");
    expect(
      formatConversionScheduleLabel({
        id: "domingo-830",
        weekday: 1,
        startTime: "08:30:00",
        classTypeName: "Yoga Intenso",
      }),
    ).toBe("Domingo às 8h30 · Yoga Intenso");

    expect(hasAtLeastOneChoice([])).toBe(false);
    expect(hasAtLeastOneChoice(["", "   "])).toBe(false);
    expect(hasAtLeastOneChoice(["segunda-19"])).toBe(true);
  });
});
