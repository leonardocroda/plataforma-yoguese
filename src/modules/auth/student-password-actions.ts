"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { students } from "../../db/schema";
import type { DbClient } from "../bookings/services/sessions";
import { getSession, setSessionCookie } from "./services/session";
import { changeStudentPassword } from "./services/student-password";

/**
 * Server action de troca de senha do aluno (ALU-09 a ALU-11, ALU-27):
 * exige sessao ALUNO pendente e vinculada, delega a validacao/gravacao ao
 * servico e so renova o cookie depois do sucesso. Erros mantem sessao,
 * claim e flag intactos.
 */

/**
 * O client so e necessario em tempo de execucao. O import dinamico mantem o
 * build (`next build`) funcionando sem DATABASE_URL configurada.
 */
async function dbClient(): Promise<DbClient> {
  const { db } = await import("../../db");
  return db;
}

export type ChangePasswordState = {
  error?: string;
  field?: "newPassword" | "confirmation";
};

export async function changePasswordAction(
  _prevState: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const session = await getSession();
  if (
    !session ||
    session.role !== "ALUNO" ||
    session.passwordChangeRequired !== true
  ) {
    return { error: "Acesso não autorizado" };
  }

  const db = await dbClient();
  const [link] = await db
    .select({ studentId: students.id })
    .from(students)
    .where(eq(students.userId, session.userId))
    .limit(1);
  if (!link) {
    return { error: "Conta sem aluno vinculado" };
  }

  const result = await changeStudentPassword(db, {
    userId: session.userId,
    newPassword: String(formData.get("newPassword") ?? ""),
    confirmation: String(formData.get("confirmation") ?? ""),
  });
  if (!result.ok) {
    return { error: result.error, field: result.field };
  }

  await setSessionCookie({ id: session.userId, role: "ALUNO" });
  redirect("/aluno");
}
