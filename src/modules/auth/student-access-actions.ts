"use server";

import type { DbClient } from "../bookings/services/sessions";
import { requireAdminSession } from "./services/session";
import {
  generateNewTemporaryPassword as generateNewTemporaryPasswordService,
  getStudentAccessState as getStudentAccessStateService,
  releaseStudentAccess as releaseStudentAccessService,
  type StudentAccessResult,
  type StudentAccessState,
} from "./services/student-access";

/**
 * Server actions administrativas do acesso do aluno (ALU-05, ALU-28).
 * Finas: toda action exige sessao ADMIN no servidor e delega ao servico
 * (ok/value ou ok:false/error). A senha temporaria so volta em ok:true.
 */

/**
 * O client so e necessario em tempo de execucao. O import dinamico mantem o
 * build (`next build`) funcionando sem DATABASE_URL configurada.
 */
async function dbClient(): Promise<DbClient> {
  const { db } = await import("../../db");
  return db;
}

export type StudentAccessStateResult =
  | { ok: true; value: StudentAccessState }
  | { ok: false; error: string };

/** Libera a conta de acesso do aluno (ALU-01 a ALU-03). */
export async function releaseStudentAccessAction(
  studentId: string,
): Promise<StudentAccessResult> {
  await requireAdminSession();
  return releaseStudentAccessService(await dbClient(), { studentId });
}

/** Gera nova senha temporaria para o aluno com acesso (ALU-04). */
export async function generateNewTemporaryPasswordAction(
  studentId: string,
): Promise<StudentAccessResult> {
  await requireAdminSession();
  return generateNewTemporaryPasswordService(await dbClient(), { studentId });
}

/** Le o estado de acesso para o detalhe do aluno (ALU-08). */
export async function getStudentAccessStateAction(
  studentId: string,
): Promise<StudentAccessStateResult> {
  await requireAdminSession();
  try {
    return {
      ok: true,
      value: await getStudentAccessStateService(await dbClient(), studentId),
    };
  } catch {
    return {
      ok: false,
      error: "nao foi possivel carregar o estado de acesso",
    };
  }
}
