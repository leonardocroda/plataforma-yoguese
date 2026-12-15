import { studentStatusEnum } from "../../../db/schema/students";
import { normalizePhone } from "../../experimentals/domain/phone";
import type { StudentStatus } from "./validators";

export type StudentListQuery = {
  search?: string;
  status?: StudentStatus;
  planId?: string;
};

export type StudentListSearchParams = {
  search?: string | string[];
  /** Alias legado mantido para os deep links existentes. */
  busca?: string | string[];
  status?: string | string[];
  plano?: string | string[];
};

export type StudentListRecord = {
  name: string;
  phone: string;
  email: string;
  status: StudentStatus;
  planId: string | null;
};

const STATUS_ORDER: Record<StudentStatus, number> = {
  ATIVO: 0,
  AVULSO: 1,
  AGUARDANDO_MATRICULA: 2,
  EXPERIMENTAL: 3,
  INATIVO: 4,
};

function singleValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? undefined : value;
}

/** Resolve somente valores conhecidos; plano precisa estar na allowlist ativa. */
export function parseStudentListQuery(
  params: StudentListSearchParams,
  activePlanIds: readonly string[] = [],
): StudentListQuery {
  const rawSearch = Array.isArray(params.search)
    ? params.search[0]
    : params.search ?? (Array.isArray(params.busca) ? params.busca[0] : params.busca);
  const search = rawSearch?.trim();
  const requestedStatus = singleValue(params.status)?.trim();
  const status = studentStatusEnum.enumValues.find(
    (value) => value === requestedStatus,
  );
  const requestedPlan = singleValue(params.plano)?.trim();
  const planId = requestedPlan && activePlanIds.includes(requestedPlan)
    ? requestedPlan
    : undefined;

  return {
    ...(search ? { search } : {}),
    ...(status ? { status } : {}),
    ...(planId ? { planId } : {}),
  };
}

/**
 * Busca nome sem distinguir caixa e telefone sem máscara/código do país.
 * E-mail é somente um fallback documentado: precisa conter `@` na consulta,
 * para que um fragmento comum de nome não exponha registros por coincidência.
 */
export function filterAndSortStudents<T extends StudentListRecord>(
  students: readonly T[],
  query: StudentListQuery = {},
): T[] {
  const search = query.search?.trim().toLocaleLowerCase("pt-BR") ?? "";
  const phoneSearch = search.includes("@") ? "" : normalizePhone(search);

  return students
    .filter((student) => {
      if (query.status && student.status !== query.status) return false;
      if (query.planId && student.planId !== query.planId) return false;
      if (!search) return true;

      const nameMatches = student.name
        .toLocaleLowerCase("pt-BR")
        .includes(search);
      const phoneMatches = Boolean(
        phoneSearch && normalizePhone(student.phone).includes(phoneSearch),
      );
      // Fallback intencionalmente restrito a consultas que parecem e-mail.
      const emailMatches = search.includes("@") &&
        student.email.toLocaleLowerCase("pt-BR").includes(search);
      return nameMatches || phoneMatches || emailMatches;
    })
    .sort((left, right) => {
      const statusDifference = STATUS_ORDER[left.status] - STATUS_ORDER[right.status];
      if (statusDifference !== 0) return statusDifference;
      return left.name.localeCompare(right.name, "pt-BR", {
        sensitivity: "base",
      });
    });
}
