import type { ScheduleEditSummary } from "../../bookings/services/sessions";

/**
 * Mensagem do resumo de uma edicao de turma: quantas ocorrencias da grade
 * antiga foram apagadas por nao terem historico, quantas ficaram CANCELADA
 * com historico e quantos creditos de estudio foram gerados (TURM-16,
 * AD-051).
 */
export function scheduleEditMessage(summary: ScheduleEditSummary): string {
  return `Turma atualizada. ${count(summary.removedOccurrences, "ocorrência da grade antiga removida", "ocorrências da grade antiga removidas")}, ${count(summary.cancelledOccurrences, "cancelada com histórico", "canceladas com histórico")} e ${count(summary.grantedCredits, "crédito gerado", "créditos gerados")}.`;
}

function count(value: number, singular: string, plural: string): string {
  return `${value} ${value === 1 ? singular : plural}`;
}
