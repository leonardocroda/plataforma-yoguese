// Leitura de "Meus creditos" do aluno (ALU-87 a ALU-94): lista os creditos
// do proprio aluno com status efetivo resolvido na leitura e o resumo dos
// disponiveis com o prazo mais antigo.

import { isUuid } from "../../shared/uuid";
import type { DbClient } from "../../bookings/services/sessions";
import {
  listStudentCredits,
  type StudentCredit,
} from "../../credits/services/credits";
import { summarizeAvailableCredits } from "../domain/presentation";

export type { DbClient, StudentCredit };

export type StudentCreditsView = {
  count: number;
  expiryHint: string | null;
  canBook: boolean;
  credits: StudentCredit[];
};

/**
 * Creditos efetivos do aluno, resumo de disponiveis e prazo mais antigo
 * (ALU-87 a ALU-94). Status reservado, vencido e utilizado sao resolvidos
 * na leitura pelo servico de creditos; aluno sem creditos devolve lista
 * vazia e resumo zerado.
 */
export async function getStudentCreditsView(
  db: DbClient,
  studentId: string,
  now: Date = new Date(),
): Promise<StudentCreditsView> {
  if (!isUuid(studentId)) {
    return { count: 0, expiryHint: null, canBook: false, credits: [] };
  }

  const credits = await listStudentCredits(db, studentId, now);
  const summary = summarizeAvailableCredits(credits, now);

  return {
    count: summary.count,
    expiryHint: summary.expiryHint,
    canBook: summary.canBook,
    credits,
  };
}
