import { describe, expect, it } from "vitest";

import { partitionBlocks } from "../blocks-list";

describe("blocks list", () => {
  it("keeps current and future holidays and closures before history", () => {
    const result = partitionBlocks(
      {
        holidays: [
          { id: "future", date: "2026-12-25", name: "Natal" },
          { id: "past", date: "2026-12-01", name: "Passado" },
          { id: "today", date: "2026-12-02", name: "Hoje" },
        ],
        closures: [
          { id: "past", startDate: "2026-11-01", endDate: "2026-12-01", reason: "Passado" },
          { id: "future", startDate: "2026-12-20", endDate: "2026-12-31", reason: "Futuro" },
          { id: "today", startDate: "2026-11-01", endDate: "2026-12-02", reason: "Termina hoje" },
        ],
      },
      "2026-12-02",
    );

    expect(result.holidays.upcoming.map((item) => item.id)).toEqual(["today", "future"]);
    expect(result.holidays.history.map((item) => item.id)).toEqual(["past"]);
    expect(result.closures.upcoming.map((item) => item.id)).toEqual(["today", "future"]);
    expect(result.closures.history.map((item) => item.id)).toEqual(["past"]);
  });

  it("returns distinct empty groups", () => {
    const result = partitionBlocks({ holidays: [], closures: [] }, "2026-12-02");
    expect(result.holidays.upcoming).toEqual([]);
    expect(result.holidays.history).toEqual([]);
    expect(result.closures.upcoming).toEqual([]);
    expect(result.closures.history).toEqual([]);
  });
});
