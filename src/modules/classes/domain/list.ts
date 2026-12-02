import type {
  ClassTypeWithStatus,
  SlotWithStatus,
} from "../services/classes";

const WEEKDAY_LABELS = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
] as const;

export type ClassModalityGroup = {
  classTypeId: string;
  classTypeName: string;
  classTypeStatus: "ATIVA" | "INATIVA";
  classes: SlotWithStatus[];
};

export type ClassConfiguration = {
  classes: {
    active: ClassModalityGroup[];
    inactive: ClassModalityGroup[];
  };
  modalities: {
    active: ClassTypeWithStatus[];
    inactive: ClassTypeWithStatus[];
  };
};

export function classWeekdayLabel(weekday: number): string {
  return WEEKDAY_LABELS[weekday - 1] ?? "Dia não informado";
}

function byModalityName(
  left: { classTypeName?: string; name?: string },
  right: { classTypeName?: string; name?: string },
): number {
  return (left.classTypeName ?? left.name ?? "").localeCompare(
    right.classTypeName ?? right.name ?? "",
    "pt-BR",
    { sensitivity: "base" },
  );
}

function groupSlots(slots: readonly SlotWithStatus[]): ClassModalityGroup[] {
  const groups = new Map<string, ClassModalityGroup>();

  for (const item of slots) {
    const group = groups.get(item.classTypeId) ?? {
      classTypeId: item.classTypeId,
      classTypeName: item.classTypeName,
      classTypeStatus: item.classTypeStatus,
      classes: [],
    };
    group.classes.push(item);
    groups.set(item.classTypeId, group);
  }

  return [...groups.values()]
    .map((group) => ({
      ...group,
      classes: [...group.classes].sort((left, right) => {
        const leftWeekday = left.weekday === 1 ? 7 : left.weekday - 1;
        const rightWeekday = right.weekday === 1 ? 7 : right.weekday - 1;
        return leftWeekday - rightWeekday || left.startTime.localeCompare(right.startTime);
      }),
    }))
    .sort(byModalityName);
}

/** Operacao primeiro: turmas e modalidades ativas ficam separadas das inativas. */
export function groupClassConfiguration(
  types: readonly ClassTypeWithStatus[],
  slots: readonly SlotWithStatus[],
): ClassConfiguration {
  return {
    classes: {
      active: groupSlots(slots.filter((item) => item.status === "ATIVA")),
      inactive: groupSlots(slots.filter((item) => item.status === "INATIVA")),
    },
    modalities: {
      active: types
        .filter((item) => item.status === "ATIVA")
        .sort(byModalityName),
      inactive: types
        .filter((item) => item.status === "INATIVA")
        .sort(byModalityName),
    },
  };
}
