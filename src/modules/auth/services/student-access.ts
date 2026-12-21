// Acesso do aluno (ALU-01 a ALU-06, ALU-12): o admin libera a conta de
// acesso no detalhe do aluno e gera nova senha temporaria. A senha em texto
// puro so existe na resposta de sucesso; no banco fica apenas o hash.

import { eq } from "drizzle-orm";
import { students, users } from "../../../db/schema";
import type { DbClient } from "../../bookings/services/sessions";
import { isUuid } from "../../shared/uuid";
import {
  generateTemporaryPassword,
  hashPassword,
} from "../domain/password";
import { normalizeEmail } from "./credentials";

export type StudentAccessState = {
  hasAccess: boolean;
  loginEmail: string | null;
};

export type StudentAccessResult =
  | { ok: true; value: { temporaryPassword: string; loginEmail: string } }
  | { ok: false; error: string; field?: string };

/** O Drizzle embrulha o erro do Postgres: a mensagem original vem no cause. */
function isUniqueViolation(error: unknown): boolean {
  const messages: string[] = [];
  let current: unknown = error;
  while (current instanceof Error) {
    messages.push(current.message);
    current = (current as { cause?: unknown }).cause;
  }
  return messages
    .join(" | ")
    .includes("duplicate key value violates unique constraint");
}

/** Estado atual do acesso: conta vinculada e e-mail de login. */
export async function getStudentAccessState(
  db: DbClient,
  studentId: string,
): Promise<StudentAccessState> {
  if (!isUuid(studentId)) {
    return { hasAccess: false, loginEmail: null };
  }

  const [row] = await db
    .select({ userId: students.userId, email: users.email })
    .from(students)
    .leftJoin(users, eq(students.userId, users.id))
    .where(eq(students.id, studentId));

  if (!row || !row.userId || !row.email) {
    return { hasAccess: false, loginEmail: null };
  }
  return { hasAccess: true, loginEmail: row.email };
}

/**
 * Libera o acesso (ALU-01 a ALU-03, ALU-06): cria a conta ALUNO com o e-mail
 * normalizado do aluno e o vinculo em students.user_id. A linha do aluno e
 * travada na transacao: liberacoes simultaneas criam no maximo uma conta.
 * Conta existente ou e-mail de outro usuario e recusado sem efeito.
 */
export async function releaseStudentAccess(
  db: DbClient,
  input: { studentId: string },
  now: Date = new Date(),
): Promise<StudentAccessResult> {
  if (!isUuid(input.studentId)) {
    return { ok: false, error: "aluno nao encontrado" };
  }

  try {
    return await db.transaction(async (tx): Promise<StudentAccessResult> => {
      const [student] = await tx
        .select()
        .from(students)
        .where(eq(students.id, input.studentId))
        .for("update");
      if (!student) {
        return { ok: false, error: "aluno nao encontrado" };
      }
      if (student.userId) {
        return { ok: false, error: "aluno ja possui acesso" };
      }

      const loginEmail = normalizeEmail(student.email);
      const [existingUser] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, loginEmail));
      if (existingUser) {
        return {
          ok: false,
          error: "e-mail ja usado por outro acesso",
          field: "email",
        };
      }

      const temporaryPassword = generateTemporaryPassword();
      const [account] = await tx
        .insert(users)
        .values({
          name: student.name,
          email: loginEmail,
          passwordHash: hashPassword(temporaryPassword),
          role: "ALUNO",
          mustChangePassword: true,
          createdAt: now,
          updatedAt: now,
        })
        .returning();
      if (!account) {
        return { ok: false, error: "falha ao liberar acesso" };
      }

      await tx
        .update(students)
        .set({ userId: account.id, updatedAt: now })
        .where(eq(students.id, student.id));

      return { ok: true, value: { temporaryPassword, loginEmail } };
    });
  } catch (error) {
    // Corrida com outro cadastro de usuario: a violacao unica desfaz tudo
    if (isUniqueViolation(error)) {
      return {
        ok: false,
        error: "e-mail ja usado por outro acesso",
        field: "email",
      };
    }
    throw error;
  }
}

/**
 * Gera nova senha temporaria (ALU-04, ALU-06): troca o hash, marca a troca
 * como obrigatoria e invalida a senha temporaria anterior. Aluno sem conta
 * vinculada e recusado sem gerar nem gravar nada.
 */
export async function generateNewTemporaryPassword(
  db: DbClient,
  input: { studentId: string },
  now: Date = new Date(),
): Promise<StudentAccessResult> {
  if (!isUuid(input.studentId)) {
    return { ok: false, error: "aluno nao encontrado" };
  }

  return db.transaction(async (tx): Promise<StudentAccessResult> => {
    const [student] = await tx
      .select()
      .from(students)
      .where(eq(students.id, input.studentId))
      .for("update");
    if (!student) {
      return { ok: false, error: "aluno nao encontrado" };
    }
    if (!student.userId) {
      return { ok: false, error: "aluno nao possui acesso" };
    }

    const [account] = await tx
      .select()
      .from(users)
      .where(eq(users.id, student.userId))
      .for("update");
    if (!account) {
      return { ok: false, error: "conta de acesso nao encontrada" };
    }

    const temporaryPassword = generateTemporaryPassword();
    const [updated] = await tx
      .update(users)
      .set({
        passwordHash: hashPassword(temporaryPassword),
        mustChangePassword: true,
        updatedAt: now,
      })
      .where(eq(users.id, account.id))
      .returning();
    if (!updated) {
      return { ok: false, error: "falha ao gerar nova senha" };
    }

    return {
      ok: true,
      value: { temporaryPassword, loginEmail: updated.email },
    };
  });
}
