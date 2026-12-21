// Guarda de sessao da area do aluno (ALU-09, ALU-21 a ALU-27): resolve o
// estado do acesso a partir do cookie assinado e do vinculo students.user_id.
// A pendencia de troca de senha so existe com o claim do cookie E a flag no
// banco; sessoes antigas sem o claim continuam validas. O status do aluno
// nunca bloqueia o acesso.

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { students, users } from "../../../db/schema";
import type { DbClient } from "../../bookings/services/sessions";
import {
  getSession,
  type SessionUser,
} from "../../auth/services/session";

export type StudentActor = {
  userId: string;
  studentId: string;
  name: string;
  email: string;
};

export type StudentAreaAccess =
  | { kind: "no-session" }
  | { kind: "admin" }
  | { kind: "no-student" }
  | { kind: "password-change"; userId: string }
  | { kind: "student"; actor: StudentActor };

export type StudentActorResult =
  | { ok: true; value: StudentActor }
  | { ok: false; error: string };

/**
 * Estado atual da area do aluno: sem sessao, ADMIN, ALUNO sem vinculo,
 * pendencia real de troca de senha ou aluno vinculado com ator derivado da
 * sessao. O papel vem do cookie; a identidade vem de users.id + students.user_id.
 */
export async function resolveStudentAreaAccess(
  db: DbClient,
): Promise<StudentAreaAccess> {
  const session = await getSession();
  if (!session) return { kind: "no-session" };
  if (session.role === "ADMIN") return { kind: "admin" };

  const [row] = await db
    .select({
      userId: users.id,
      mustChangePassword: users.mustChangePassword,
      studentId: students.id,
      studentName: students.name,
      studentEmail: students.email,
    })
    .from(users)
    .leftJoin(students, eq(students.userId, users.id))
    .where(eq(users.id, session.userId));

  if (
    session.passwordChangeRequired === true &&
    row?.mustChangePassword === true
  ) {
    return { kind: "password-change", userId: session.userId };
  }

  if (!row || !row.studentId) {
    return { kind: "no-student" };
  }

  return {
    kind: "student",
    actor: {
      userId: row.userId,
      studentId: row.studentId,
      name: row.studentName ?? "",
      email: row.studentEmail ?? "",
    },
  };
}

/**
 * Ator das actions da area do aluno: exige sessao ALUNO vinculada e sem
 * pendencia de troca de senha. Recusa sem sessao, ADMIN, orfao e pendente;
 * nunca consulta o status do aluno.
 */
export async function getStudentActionActor(
  db: DbClient,
): Promise<StudentActorResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Acesso não autorizado" };
  if (session.role !== "ALUNO") {
    return { ok: false, error: "Acesso não autorizado" };
  }

  const access = await resolveStudentAreaAccess(db);
  if (access.kind === "student") {
    return { ok: true, value: access.actor };
  }
  if (access.kind === "password-change") {
    return { ok: false, error: "Troque a senha antes de continuar" };
  }
  if (access.kind === "no-student") {
    return { ok: false, error: "Conta sem aluno vinculado" };
  }
  return { ok: false, error: "Acesso não autorizado" };
}

/**
 * Ator das paginas da area do aluno: redireciona sem sessao, ADMIN e
 * pendencia; ALUNO sem vinculo devolve null para o layout mostrar a recusa.
 */
export async function requireStudentPageActor(
  db: DbClient,
): Promise<StudentActor | null> {
  const access = await resolveStudentAreaAccess(db);
  if (access.kind === "no-session") redirect("/login");
  if (access.kind === "admin") redirect("/grade");
  if (access.kind === "password-change") redirect("/nova-senha");
  if (access.kind === "no-student") return null;
  return access.actor;
}

/**
 * Destino de /login para uma sessao existente: ADMIN vai para a grade,
 * ALUNO com pendencia real vai para /nova-senha, os demais para /aluno.
 */
export async function resolveStudentLoginDestination(
  db: DbClient,
  session: SessionUser,
): Promise<"/aluno" | "/nova-senha" | "/grade"> {
  if (session.role === "ADMIN") return "/grade";
  if (session.passwordChangeRequired !== true) return "/aluno";

  const [row] = await db
    .select({ mustChangePassword: users.mustChangePassword })
    .from(users)
    .where(eq(users.id, session.userId));
  return row?.mustChangePassword === true ? "/nova-senha" : "/aluno";
}
