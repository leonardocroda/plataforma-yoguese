import { describe, expect, it } from "vitest";

import {
  formatGradeDate,
  formatGradeTime,
  formatMonthDaySummary,
  formatOccurrenceTitle,
  hourLabel,
  shortClassName,
} from "../presentation";

describe("grade presentation", () => {
  it("formats time and calendar dates in the studio timezone", () => {
    expect(formatGradeTime("19:00:00")).toBe("19:00");
    expect(formatGradeTime("07:30")).toBe("07:30");
    expect(formatGradeDate("2026-12-01")).toBe("01/12/2026");
    expect(formatGradeDate(new Date("2026-12-01T02:00:00Z"))).toBe(
      "30/11/2026",
    );
  });

  it("uses the brand hour and short modality labels", () => {
    expect(hourLabel("19:00")).toBe("19h");
    expect(hourLabel("19:30:00")).toBe("19h30");
    expect(shortClassName("Yoga Clássico")).toBe("Clássico");
    expect(shortClassName("Yoga Intenso")).toBe("Intenso");
    expect(shortClassName("Alongamento")).toBe("Alongamento");
  });

  it("names the occurrence with modality, weekday and time", () => {
    const title = formatOccurrenceTitle({
      classTypeName: "Yoga Clássico",
      date: "2026-12-01",
      startTime: "19:00",
    });
    expect(title).toBe("Yoga Clássico · Terça, 19h");
    expect(title).not.toContain("AGENDADA");
  });

  it("summarizes a month day with its occurrence count", () => {
    expect(formatMonthDaySummary("2026-12-01", 1)).toBe("01/12 · 1 aula");
    expect(formatMonthDaySummary("2026-12-02", 3)).toBe("02/12 · 3 aulas");
  });
});
