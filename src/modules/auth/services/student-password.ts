// Troca de senha do aluno (ALU-10, ALU-11): exige conta ALUNO com a flag
// mustChangePassword ligada, valida a nova senha contra o hash atual e grava
// somente o novo hash, limpando a pendencia. Recusas nao alteram a conta.

import { eq } from "drizzle-orm";
import { users } from "../../../db/schema";
import type { DbClient } from "../../bookings/services/sessions";
import {
  hashPassword,
  validateNewPassword,
  verifyPassword,
} from "../domain/password";

export type StudentPasswordResult =
  | { ok: true }
  | { ok: false; error: string; field?: "newPassword" | "confirmation" };

/** Assume a senha do aluno que esta com a troca obrigatoria pendente. */
export async function changeStudentPassword(
  db: DbClient,
  input: {
    userId: string;
    newPassword: string;
    confirmation: string;
  },
  now: Date = new Date(),
): Promise<StudentPasswordResult> {
  return db.transaction(async (tx): Promise<StudentPasswordResult> => {
    const [account] = await tx
      .select()
      .from(users)
      .where(eq(users.id, input.userId))
      .for("update");

    if (!account) {
      return { ok: false, error: "Conta não encontrada" };
    }
    if (account.role !== "ALUNO") {
      return { ok: false, error: "Apenas alunos trocam a própria senha" };
    }
    if (!account.mustChangePassword) {
      return { ok: false, error: "A troca de senha não está pendente" };
    }

    const validation = validateNewPassword({
      newPassword: input.newPassword,
      confirmation: input.confirmation,
      verifyCurrent: (candidate) =>
        verifyPassword(candidate, account.passwordHash),
    });
    if (!validation.ok) {
      return {
        ok: false,
        error: validation.error,
        field: validation.field,
      };
    }

    const [updated] = await tx
      .update(users)
      .set({
        passwordHash: hashPassword(input.newPassword),
        mustChangePassword: false,
        updatedAt: now,
      })
      .where(eq(users.id, account.id))
      .returning({ id: users.id });

    if (!updated) {
      return { ok: false, error: "Não foi possível salvar a nova senha" };
    }

    return { ok: true };
  });
}
