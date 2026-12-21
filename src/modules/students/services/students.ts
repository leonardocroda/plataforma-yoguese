// Cadastro completo da aluna (STUD-01 a STUD-05, PLAN-05) e o perfil
// agregado do detalhe (STUD-08). As regras de vaga continuam no modulo de
// bookings; aqui vive o cadastro e a leitura agregada.

import {
  and,
  asc,
  eq,
  gt,
  ilike,
  inArray,
  isNull,
  like,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import {
  classSlots,
  classTypes,
  fixedEnrollments,
  plans,
  students,
  users,
} from "../../../db/schema";
import { todayInStudio } from "../../classes/domain/occurrences";
import type { DbClient } from "../../bookings/services/sessions";
import { normalizeEmail } from "../../auth/services/credentials";
import { isUuid } from "../../shared/uuid";
import {
  listStudentCredits,
  type StudentCredit,
} from "../../credits/services/credits";
import { listStudentBookings, type StudentBooking } from "../../bookings/services/bookings";
import {
  validateStudent,
  type StudentStatus,
} from "../domain/validators";
import { countActiveEnrollments } from "./enrollments";
import type { StudentListQuery } from "../domain/list";
import { normalizePhone } from "../../experimentals/domain/phone";

export type { DbClient, StudentStatus };

export type Student = typeof students.$inferSelect;
export type Plan = typeof plans.$inferSelect;

export type StudentResult =
  | { ok: true; value: Student }
  | { ok: false; error: string; field?: string };

export type StudentInput = {
  name: string;
  phone: string;
  email: string;
  birthDate: string | null;
  enrollmentDate?: string;
  planId?: string | null;
  status: StudentStatus;
  notes?: string | null;
};

async function listStudentsByStatuses(
  db: DbClient,
  statuses: readonly StudentStatus[],
): Promise<Student[]> {
  return db
    .select()
    .from(students)
    .where(inArray(students.status, statuses))
    .orderBy(asc(students.name));
}

/** Alunas ativas, unico status aceito pelo vinculo de horario fixo. */
export async function listActiveStudents(db: DbClient): Promise<Student[]> {
  return listStudentsByStatuses(db, ["ATIVO"]);
}

/** Alunas que podem receber uma reserva manual, inclusive avulsa (AD-052). */
export async function listBookableStudents(db: DbClient): Promise<Student[]> {
  return listStudentsByStatuses(db, ["ATIVO", "AVULSO", "EXPERIMENTAL"]);
}

/** Alunas cuja carteira pode ser consultada pelo admin. */
export async function listCreditStudents(db: DbClient): Promise<Student[]> {
  return listStudentsByStatuses(db, ["ATIVO", "EXPERIMENTAL"]);
}

function validationError(errors: { field: string; message: string }[]): string {
  return errors.map((error) => `${error.field}: ${error.message}`).join("; ");
}

/**
 * O Drizzle embrulha o erro do Postgres: a mensagem original vem no cause.
 * Exportado porque a conversao de experimental grava a aluna na mesma tabela
 * e precisa tratar a corrida do e-mail unico (EXP-52).
 */
export function isUniqueViolation(error: unknown): boolean {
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

/** Violacao da unicidade de `users.email` (conta de acesso de outro usuario). */
function isUserEmailConflict(error: unknown): boolean {
  const messages: string[] = [];
  let current: unknown = error;
  while (current instanceof Error) {
    messages.push(current.message);
    current = (current as { cause?: unknown }).cause;
  }
  return messages.join(" | ").includes("users_email_unique");
}

function enrollmentDateOrToday(
  input: StudentInput,
  now: Date,
): string {
  return input.enrollmentDate || todayInStudio(now);
}

/**
 * O e-mail identifica a aluna: o mesmo e-mail em outra caixa e a mesma
 * pessoa (STUD-10). O e-mail gravado e normalizado, entao a comparacao
 * normalizada tambem encontra o cadastro existente.
 */
export async function emailTaken(
  db: DbClient,
  email: string,
  exceptStudentId?: string,
): Promise<boolean> {
  const rows = await db
    .select({ id: students.id })
    .from(students)
    .where(eq(students.email, email));
  return rows.some((row) => row.id !== exceptStudentId);
}

/**
 * O plano indicado precisa existir: sem esta checagem, um planId inalcançavel
 * pelo formulario mas submetivel pela action estoura a FK como 500 (STUD-11).
 */
export async function planExists(
  db: DbClient,
  planId: string,
): Promise<boolean> {
  const [plan] = await db
    .select({ id: plans.id })
    .from(plans)
    .where(eq(plans.id, planId));
  return Boolean(plan);
}

/**
 * O plano existe e esta ativo (PLAN-04): a conversao da experimental exige um
 * plano ativo - um plano inativo nao e oferecido e nao pode virar matricula
 * (EXP-53).
 */
export async function activePlanExists(
  db: DbClient,
  planId: string,
): Promise<boolean> {
  const [plan] = await db
    .select({ id: plans.id })
    .from(plans)
    .where(and(eq(plans.id, planId), eq(plans.status, "ATIVO")));
  return Boolean(plan);
}

/**
 * Cria a aluna com o cadastro completo do PRD 4.4 (STUD-01). Campos
 * obrigatorios e formato sao recusados pelo validador com erro por campo
 * (STUD-02); e-mail duplicado e recusado com erro proprio (STUD-04). A data
 * de matricula sem informacao entra como hoje (assuncao do spec).
 */
export async function createStudent(
  db: DbClient,
  input: StudentInput,
  now: Date = new Date(),
): Promise<StudentResult> {
  const validation = validateStudent(input);
  if (!validation.ok) {
    return {
      ok: false,
      error: validationError(validation.errors),
      field: validation.errors[0]?.field,
    };
  }

  // E-mail e identidade de acesso (edge case do spec): igual sem distinguir
  // maiusculas e duplicado (STUD-10), e gravado normalizado
  const email = normalizeEmail(input.email);
  if (await emailTaken(db, email)) {
    return { ok: false, error: "e-mail ja cadastrado", field: "email" };
  }
  if (input.planId && !(await planExists(db, input.planId))) {
    return { ok: false, error: "planId: plano nao encontrado", field: "planId" };
  }

  try {
    const [created] = await db
      .insert(students)
      .values({
        name: input.name.trim(),
        phone: input.phone.trim(),
        email,
        birthDate: input.birthDate || null,
        enrollmentDate: enrollmentDateOrToday(input, now),
        planId: input.planId ?? null,
        status: input.status,
        notes: input.notes ?? null,
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    return created
      ? { ok: true, value: created }
      : { ok: false, error: "falha ao gravar aluna" };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, error: "e-mail ja cadastrado", field: "email" };
    }
    throw error;
  }
}

/**
 * Edita a aluna (STUD-05): o formulario manda o cadastro completo; o e-mail
 * duplicado de OUTRA aluna e recusado (o proprio e-mail atual passa).
 */
export async function updateStudent(
  db: DbClient,
  input: StudentInput & { studentId: string },
  now: Date = new Date(),
): Promise<StudentResult> {
  const [current] = await db
    .select()
    .from(students)
    .where(eq(students.id, input.studentId));
  if (!current) return { ok: false, error: "aluna nao encontrada" };

  const validation = validateStudent(input);
  if (!validation.ok) {
    return {
      ok: false,
      error: validationError(validation.errors),
      field: validation.errors[0]?.field,
    };
  }

  const email = normalizeEmail(input.email);
  if (await emailTaken(db, email, input.studentId)) {
    return { ok: false, error: "e-mail ja cadastrado", field: "email" };
  }
  // ALU-13: a conta de acesso usa o e-mail do aluno como login; o novo e-mail
  // nao pode pertencer a outro usuario (ADMIN ou ALUNO).
  const loginUserId = current.userId;
  const emailChanged = email !== current.email;
  if (loginUserId && emailChanged) {
    const [conflict] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email));
    if (conflict && conflict.id !== loginUserId) {
      return {
        ok: false,
        error: "e-mail ja usado por outro acesso",
        field: "email",
      };
    }
  }
  if (input.planId && !(await planExists(db, input.planId))) {
    return { ok: false, error: "planId: plano nao encontrado", field: "planId" };
  }

  // PLIM-05/PLIM-06: a edicao nao pode violar o limite dos vinculos fixos
  // ativos - o limite vem do plano NOVO, e sem plano o vinculo fixo nao
  // existe (PLIM-03). Sem vinculos ativos, qualquer edicao passa (PLIM-07).
  const activeCount = await countActiveEnrollments(
    db,
    input.studentId,
    todayInStudio(now),
  );
  if (activeCount > 0) {
    if (!input.planId) {
      return {
        ok: false,
        error: "aluna com horarios fixos ativos precisa de plano",
        field: "planId",
      };
    }
    const [targetPlan] = await db
      .select()
      .from(plans)
      .where(eq(plans.id, input.planId));
    if (targetPlan && targetPlan.weeklyFrequency < activeCount) {
      const plural = activeCount === 1 ? "turma" : "turmas";
      return {
        ok: false,
        error: `Plano ${targetPlan.name} ${targetPlan.weeklyFrequency}x/semana: a aluna ja esta fixa em ${activeCount} ${plural}`,
        field: "planId",
      };
    }
  }

  try {
    // ALU-13: com conta vinculada, aluno e login trocam de e-mail na mesma
    // transacao; qualquer recusa desfaz os dois.
    return await db.transaction(async (tx): Promise<StudentResult> => {
      const [updated] = await tx
        .update(students)
        .set({
          name: input.name.trim(),
          phone: input.phone.trim(),
          email,
          birthDate: input.birthDate || null,
          // Na edicao, matricula omitida mantem a atual (formulario manda tudo)
          enrollmentDate: input.enrollmentDate || current.enrollmentDate,
          planId: input.planId ?? null,
          status: input.status,
          notes: input.notes ?? null,
          updatedAt: now,
        })
        .where(eq(students.id, input.studentId))
        .returning();
      if (!updated) {
        return { ok: false, error: "falha ao editar aluna" };
      }

      if (loginUserId && emailChanged) {
        const [synced] = await tx
          .update(users)
          .set({ email, updatedAt: now })
          .where(eq(users.id, loginUserId))
          .returning({ id: users.id });
        if (!synced) {
          throw new Error("conta de acesso vinculada nao encontrada");
        }
      }

      return { ok: true, value: updated };
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      if (isUserEmailConflict(error)) {
        return {
          ok: false,
          error: "e-mail ja usado por outro acesso",
          field: "email",
        };
      }
      return { ok: false, error: "e-mail ja cadastrado", field: "email" };
    }
    throw error;
  }
}

/**
 * Ciclo de vida por status (STUD-03, STUD-06, STUD-07): inativar e reativar
 * nao reescrevem matrículas - a ocupacao deriva do status na leitura.
 */
export async function setStudentStatus(
  db: DbClient,
  input: { studentId: string; status: StudentStatus },
  now: Date = new Date(),
): Promise<StudentResult> {
  const [current] = await db
    .select({ planId: students.planId, birthDate: students.birthDate })
    .from(students)
    .where(eq(students.id, input.studentId));
  if (!current) return { ok: false, error: "aluna nao encontrada" };

  // O invariante do cadastro vale no ciclo de vida tambem (STUD-09, AVU-09).
  if (input.status === "ATIVO" && !current.birthDate) {
    return {
      ok: false,
      error: "birthDate: data de nascimento obrigatoria para aluna ativa",
      field: "birthDate",
    };
  }
  if (input.status === "ATIVO" && !current.planId) {
    return {
      ok: false,
      error: "planId: plano obrigatorio para aluna ativa",
      field: "planId",
    };
  }
  if (input.status === "AVULSO" && current.planId) {
    return {
      ok: false,
      error: "planId: aluna avulsa nao pode ter plano",
      field: "planId",
    };
  }
  if (
    input.status === "AVULSO" &&
    (await countActiveEnrollments(db, input.studentId, todayInStudio(now))) > 0
  ) {
    return {
      ok: false,
      error: "aluna com horarios fixos ativos nao pode ser avulsa",
      field: "status",
    };
  }

  const [updated] = await db
    .update(students)
    .set({ status: input.status, updatedAt: now })
    .where(eq(students.id, input.studentId))
    .returning();
  return updated
    ? { ok: true, value: updated }
    : { ok: false, error: "aluna nao encontrada" };
}

export type StudentWithPlan = Student & {
  planName: string | null;
  planStatus: Plan["status"] | null;
};

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

/** Todas as alunas com o nome do plano - listagem da tela /alunos. */
export async function listStudents(
  db: DbClient,
  query?: StudentListQuery,
): Promise<StudentWithPlan[]> {
  const conditions: SQL[] = [];
  const search = query?.search?.trim();
  if (search) {
    const searchConditions: SQL[] = [
      ilike(students.name, `%${escapeLikePattern(search)}%`),
    ];
    const phoneSearch = search.includes("@") ? "" : normalizePhone(search);
    if (phoneSearch) {
      const digits = sql`regexp_replace(${students.phone}, '[^0-9]', '', 'g')`;
      const normalizedStoredPhone = sql`case when left(${digits}, 2) = '55' and char_length(${digits}) in (12, 13) then substring(${digits} from 3) else ${digits} end`;
      searchConditions.push(
        like(normalizedStoredPhone, `%${escapeLikePattern(phoneSearch)}%`),
      );
    }
    if (search.includes("@")) {
      searchConditions.push(
        ilike(students.email, `%${escapeLikePattern(search)}%`),
      );
    }
    const searchCondition = or(...searchConditions);
    if (searchCondition) conditions.push(searchCondition);
  }
  if (query?.status) conditions.push(eq(students.status, query.status));
  if (query?.planId) conditions.push(eq(students.planId, query.planId));

  const selection = db
    .select({
      student: students,
      planName: plans.name,
      planStatus: plans.status,
    })
    .from(students)
    .leftJoin(plans, eq(students.planId, plans.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  // Chamadas legadas sem query conservam exatamente a ordem usada pela Agenda.
  const rows = query
    ? await selection.orderBy(
        sql`case ${students.status} when 'ATIVO' then 0 when 'AVULSO' then 1 when 'AGUARDANDO_MATRICULA' then 2 when 'EXPERIMENTAL' then 3 when 'INATIVO' then 4 else 5 end`,
        asc(students.name),
      )
    : await selection.orderBy(asc(students.name));

  return rows.map((row) => ({
    ...row.student,
    planName: row.planName,
    planStatus: row.planStatus,
  }));
}

export type StudentFixedEnrollment = {
  id: string;
  classSlotId: string;
  classTypeName: string;
  weekday: number;
  startTime: string;
  endTime: string;
  startDate: string;
  endDate: string | null;
};

export type StudentProfile = {
  student: Student;
  plan: Plan | null;
  fixedEnrollments: StudentFixedEnrollment[];
  credits: StudentCredit[];
  bookings: StudentBooking[];
};

export type StudentProfileResult =
  | { ok: true; value: StudentProfile }
  | { ok: false; error: string };

/**
 * Perfil agregado do detalhe da aluna (STUD-08): cadastro + plano (mesmo
 * inativo, PLAN-05), horarios fixos ativos, creditos DISPONIVEIS com
 * vencimento e historico de reservas.
 */
export async function getStudentProfile(
  db: DbClient,
  studentId: string,
  now: Date = new Date(),
): Promise<StudentProfileResult> {
  // Um id que nao e UUID nunca encontra uma aluna: a consulta é recusada antes
  // de chegar no Postgres, que transformaria a URL em erro de tipo.
  if (!isUuid(studentId)) {
    return { ok: false, error: "aluna nao encontrada" };
  }
  const [studentRow] = await db
    .select({ student: students, plan: plans })
    .from(students)
    .leftJoin(plans, eq(students.planId, plans.id))
    .where(eq(students.id, studentId));
  if (!studentRow) {
    return { ok: false, error: "aluna nao encontrada" };
  }

  const today = todayInStudio(now);
  const fixedRows = await db
    .select({
      id: fixedEnrollments.id,
      classSlotId: fixedEnrollments.classSlotId,
      classTypeName: classTypes.name,
      weekday: classSlots.weekday,
      startTime: classSlots.startTime,
      endTime: classSlots.endTime,
      startDate: fixedEnrollments.startDate,
      endDate: fixedEnrollments.endDate,
    })
    .from(fixedEnrollments)
    .innerJoin(classSlots, eq(fixedEnrollments.classSlotId, classSlots.id))
    .innerJoin(classTypes, eq(classSlots.classTypeId, classTypes.id))
    .where(
      and(
        eq(fixedEnrollments.studentId, studentId),
        eq(fixedEnrollments.status, "ATIVA"),
        // Fixo encerrado por data deixa de ser ativo (RES-23): endDate =
        // hoje ja nao conta - deixa de contar A PARTIR do proprio dia (FIX-06)
        or(
          isNull(fixedEnrollments.endDate),
          gt(fixedEnrollments.endDate, today),
        ),
      ),
    )
    .orderBy(asc(classSlots.startTime));

  const allCredits = await listStudentCredits(db, studentId, now);
  const credits = allCredits.filter(
    (credit) => credit.status === "DISPONIVEL",
  );

  return {
    ok: true,
    value: {
      student: studentRow.student,
      plan: studentRow.plan,
      fixedEnrollments: fixedRows,
      credits,
      bookings: await listStudentBookings(db, studentId),
    },
  };
}
