import { redirect } from "next/navigation";

// Deep links antigos do calendario continuam vivos: /aluno/calendario virou
// redirect fino para /aluno preservando view, data e ocorrencia.

export const dynamic = "force-dynamic";

type LegacyStudentCalendarSearchParams = {
  view?: string | string[];
  data?: string | string[];
  ocorrencia?: string | string[];
};

function singleValue(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export default async function LegacyStudentCalendarRedirect({
  searchParams,
}: {
  searchParams: Promise<LegacyStudentCalendarSearchParams>;
}) {
  const params = await searchParams;
  const preserved = new URLSearchParams();

  for (const key of ["view", "data", "ocorrencia"] as const) {
    const value = singleValue(params[key]);
    if (value) preserved.set(key, value);
  }

  const query = preserved.toString();
  redirect(query ? `/aluno?${query}` : "/aluno");
}
