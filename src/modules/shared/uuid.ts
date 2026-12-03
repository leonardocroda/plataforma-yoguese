// Identificadores vindos da URL sao texto livre ate a validacao. O Postgres
// recusa um id que nao e UUID com erro de tipo, o que transformaria uma URL
// malformada em tela de erro. Todo id externo passa por esta funcao antes de
// chegar na consulta.
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string | null | undefined): boolean {
  return typeof value === "string" && UUID_PATTERN.test(value.trim());
}
