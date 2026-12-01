import { todayInStudio } from "../../classes/domain/occurrences";
import { isValidPhone, normalizePhone } from "./phone";
import type { ExperimentalStatus } from "./validators";

export type ExperimentalBoardView =
  | "agora"
  | "pendentes"
  | "proximas"
  | "historico"
  | "todas";

export type ExperimentalBoardSearchParams = {
  visao?: string | string[];
  telefone?: string | string[];
};

export type ExperimentalBoardQuery = {
  view: ExperimentalBoardView;
  phone?: string;
};

export type ExperimentalBoardRecord = {
  id: string;
  status: ExperimentalStatus;
  phoneNormalized: string;
  occurrence: {
    date: string;
    startTime: string;
  };
};

export type ExperimentalBoardPartition<T> = {
  pending: T[];
  upcoming: T[];
  history: T[];
};

export type ExperimentalBoard<T> = ExperimentalBoardPartition<T> & {
  items: T[];
};

const VIEWS: readonly ExperimentalBoardView[] = [
  "agora",
  "pendentes",
  "proximas",
  "historico",
  "todas",
];

function singleValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? undefined : value;
}

/** Somente valores conhecidos e telefones completos chegam a consulta. */
export function parseExperimentalBoardParams(
  params: ExperimentalBoardSearchParams,
): ExperimentalBoardQuery {
  const requestedView = singleValue(params.visao)?.trim();
  const view = VIEWS.find((value) => value === requestedView) ?? "agora";
  const rawPhone = singleValue(params.telefone)?.trim();
  const phone = rawPhone ? normalizePhone(rawPhone) : "";

  return {
    view,
    ...(isValidPhone(phone) ? { phone } : {}),
  };
}

/**
 * Pendencias nunca se misturam ao historico. Aprovadas entram nas proximas
 * pela data local do estudio, inclusive no dia de hoje; as demais sao historico.
 */
export function partitionExperimentals<T extends ExperimentalBoardRecord>(
  items: readonly T[],
  now: Date = new Date(),
): ExperimentalBoardPartition<T> {
  const today = todayInStudio(now);
  const pending: T[] = [];
  const upcoming: T[] = [];
  const history: T[] = [];

  for (const item of items) {
    if (item.status === "PENDENTE") {
      pending.push(item);
    } else if (item.status === "APROVADA" && item.occurrence.date >= today) {
      upcoming.push(item);
    } else {
      history.push(item);
    }
  }

  return { pending, upcoming, history };
}

/** A busca por telefone retorna o historico completo, sem o recorte da visao. */
export function buildExperimentalBoard<T extends ExperimentalBoardRecord>(
  items: readonly T[],
  query: ExperimentalBoardQuery,
  now: Date = new Date(),
): ExperimentalBoard<T> {
  if (query.phone) {
    return {
      pending: [],
      upcoming: [],
      history: [],
      items: items.filter(
        (item) => item.phoneNormalized === query.phone,
      ),
    };
  }

  const partition = partitionExperimentals(items, now);
  const itemsByView: Record<ExperimentalBoardView, T[]> = {
    agora: [...partition.pending, ...partition.upcoming],
    pendentes: partition.pending,
    proximas: partition.upcoming,
    historico: partition.history,
    todas: [...items],
  };

  return { ...partition, items: itemsByView[query.view] };
}
