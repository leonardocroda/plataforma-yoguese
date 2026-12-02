import { describe, expect, it } from "vitest";

import type {
  ClassTypeWithStatus,
  SlotWithStatus,
} from "../../services/classes";
import { classWeekdayLabel, groupClassConfiguration } from "../list";

function modality(
  id: string,
  name: string,
  status: ClassTypeWithStatus["status"] = "ATIVA",
): ClassTypeWithStatus {
  return { id, name, status };
}

function slot(
  id: string,
  classTypeId: string,
  classTypeName: string,
  weekday: number,
  startTime: string,
  status: SlotWithStatus["status"] = "ATIVA",
): SlotWithStatus {
  return {
    id,
    classTypeId,
    classTypeName,
    classTypeStatus: "ATIVA",
    weekday,
    startTime,
    endTime: "10:00:00",
    capacity: 8,
    status,
  };
}

describe("class list", () => {
  it("groups active classes before inactive and splits modalities", () => {
    const result = groupClassConfiguration(
      [
        modality("yoga", "Superioga"),
        modality("meditacao", "Meditação", "INATIVA"),
        modality("pilates", "Pilates"),
      ],
      [
        slot("yoga-quarta", "yoga", "Superioga", 4, "10:00:00"),
        slot("yoga-inativa", "yoga", "Superioga", 2, "07:00:00", "INATIVA"),
        slot("pilates-segunda", "pilates", "Pilates", 2, "09:00:00"),
        slot("yoga-segunda-tarde", "yoga", "Superioga", 2, "18:00:00"),
        slot("yoga-domingo", "yoga", "Superioga", 1, "09:00:00"),
        slot("yoga-segunda-manha", "yoga", "Superioga", 2, "08:00:00"),
      ],
    );

    expect(result.modalities.active.map((item) => item.name)).toEqual([
      "Pilates",
      "Superioga",
    ]);
    expect(result.modalities.inactive.map((item) => item.name)).toEqual([
      "Meditação",
    ]);
    expect(result.classes.active.map((group) => group.classTypeName)).toEqual([
      "Pilates",
      "Superioga",
    ]);
    expect(result.classes.inactive.map((group) => group.classTypeName)).toEqual([
      "Superioga",
    ]);
    expect(
      result.classes.active[1]?.classes.map((item) => item.id),
    ).toEqual([
      "yoga-segunda-manha",
      "yoga-segunda-tarde",
      "yoga-quarta",
      "yoga-domingo",
    ]);
    expect(
      result.classes.active[1]?.classes.map((item) =>
        classWeekdayLabel(item.weekday),
      ),
    ).toEqual(["Segunda", "Segunda", "Quarta", "Domingo"]);
    expect(
      result.classes.inactive[0]?.classes.map((item) => item.id),
    ).toEqual(["yoga-inativa"]);
  });

  it("keeps empty active and inactive groups distinct", () => {
    expect(groupClassConfiguration([], [])).toEqual({
      classes: { active: [], inactive: [] },
      modalities: { active: [], inactive: [] },
    });
  });
});
