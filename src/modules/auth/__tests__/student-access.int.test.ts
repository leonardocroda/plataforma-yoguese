import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  bookings,
  classSessions,
  creditTransactions,
  credits,
  experimentals,
  fixedEnrollments,
  plans,
  students,
  users,
} from "../../../db/schema";
import {
  clearTables,
  createExperimental,
  createStudents,
  createTestClass,
  grantTestCredit,
} from "../../../test/fixtures";
import {
  PostgresTestInstance,
  startPostgres,
} from "../../../test/postgres";
import { createBooking } from "../../bookings/services/bookings";
import { materializeSession } from "../../bookings/services/sessions";
import {
  addDays,
  nextOccurrence,
  todayInStudio,
} from "../../classes/domain/occurrences";
import { convertExperimental } from "../../experimentals/services/conversion";
import { createEnrollment } from "../../students/services/enrollments";
import { createStudent } from "../../students/services/students";
import {
  hashPassword,
  verifyPassword,
} from "../domain/password";
import { verifyCredentials } from "../services/credentials";
import {
  generateNewTemporaryPassword,
  getStudentAccessState,
  releaseStudentAccess,
} from "../services/student-access";

// ALU-01 a ALU-04, ALU-06, ALU-08, ALU-12, ALU-14 e ALU-15: liberacao,
// regeneracao e estado do acesso do aluno, com locks, hash e rollback.

describe("student access", () => {
  let pg: PostgresTestInstance;
  let now: Date;
  let today: string;

  beforeAll(async () => {
    pg = await startPostgres();
  }, 180_000);

  beforeEach(async () => {
    await clearTables(pg.db);
    now = new Date();
    today = todayInStudio(now);
  });

  afterAll(async () => {
    await pg.pool.end();
    await pg.container.stop();
  });

  async function studentEmail(studentId: string): Promise<string> {
    const [row] = await pg.db
      .select({ email: students.email })
      .from(students)
      .where(eq(students.id, studentId));
    return row.email;
  }

  async function createPlan(weeklyFrequency = 2) {
    const [plan] = await pg.db
      .insert(plans)
      .values({
        name: `Plano ${Math.random().toString(16).slice(2, 8)}`,
        price: "150.00",
        weeklyFrequency,
        status: "ATIVO",
      })
      .returning();
    return plan;
  }

  async function futureOccurrence(capacity = 8, weekday = 3) {
    const { slotId } = await createTestClass(pg.db, { weekday, capacity });
    const date = nextOccurrence({ weekday }, today);
    const materialized = await materializeSession(
      pg.db,
      { classSlotId: slotId, date },
      now,
    );
    if (!materialized.ok) throw new Error(materialized.error);
    return { slotId, date, sessionId: materialized.value.id };
  }

  async function pastOccurrence() {
    const { slotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
    });
    const date = addDays(nextOccurrence({ weekday: 3 }, today), -7);
    const [session] = await pg.db
      .insert(classSessions)
      .values({ classSlotId: slotId, sessionDate: date, status: "AGENDADA" })
      .returning();
    return { slotId, date, sessionId: session.id };
  }

  it("creates an ALUNO user with normalized email and links it to the student", async () => {
    const [studentId] = await createStudents(pg.db, 1);
    await pg.db
      .update(students)
      .set({ email: "Aluno.Normalizado@Teste.COM" })
      .where(eq(students.id, studentId));

    const before = await getStudentAccessState(pg.db, studentId);
    expect(before).toEqual({ hasAccess: false, loginEmail: null });

    const result = await releaseStudentAccess(pg.db, { studentId }, now);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const [student] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, studentId));
    const [account] = await pg.db
      .select()
      .from(users)
      .where(eq(users.id, student.userId ?? ""));

    expect(student.userId).not.toBeNull();
    expect(account.email).toBe("aluno.normalizado@teste.com");
    expect(account.name).toBe(student.name);
    expect(account.role).toBe("ALUNO");
    expect(account.mustChangePassword).toBe(true);
    expect(result.value.loginEmail).toBe("aluno.normalizado@teste.com");
    expect(await getStudentAccessState(pg.db, studentId)).toEqual({
      hasAccess: true,
      loginEmail: "aluno.normalizado@teste.com",
    });
    // Aluno sem acesso ou id malformado nao tem estado de acesso
    expect(
      await getStudentAccessState(pg.db, "id-invalido"),
    ).toEqual({ hasAccess: false, loginEmail: null });
    expect(
      await getStudentAccessState(pg.db, "00000000-0000-0000-0000-000000000000"),
    ).toEqual({ hasAccess: false, loginEmail: null });
  });

  it("returns a generated temporary password once on release", async () => {
    const [studentId] = await createStudents(pg.db, 1);
    const email = await studentEmail(studentId);

    const result = await releaseStudentAccess(pg.db, { studentId }, now);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    // 10 caracteres do alfabeto sem os simbolos ambiguos
    expect(result.value.temporaryPassword).toHaveLength(10);
    expect(result.value.temporaryPassword).toMatch(/^[A-HJ-NP-Za-km-z2-9]{10}$/);
    expect(result.value.temporaryPassword).not.toMatch(/[0Oo1Il]/);
    expect(result.value.loginEmail).toBe(email);

    const [account] = await pg.db
      .select()
      .from(users)
      .where(eq(users.email, email));
    expect(verifyPassword(result.value.temporaryPassword, account.passwordHash)).toBe(true);

    // O estado do acesso nunca devolve a senha temporaria
    const state = await getStudentAccessState(pg.db, studentId);
    expect(state).toEqual({ hasAccess: true, loginEmail: email });
    expect("temporaryPassword" in state).toBe(false);
    expect(JSON.stringify(state)).not.toContain(result.value.temporaryPassword);
  });

  it("refuses release when access exists or email belongs to another user", async () => {
    // Conta existente: segunda liberacao recusa sem criar ou alterar nada
    const [linkedId] = await createStudents(pg.db, 1);
    const first = await releaseStudentAccess(pg.db, { studentId: linkedId }, now);
    expect(first.ok).toBe(true);
    const [linkedBefore] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, linkedId));
    const [accountBefore] = await pg.db
      .select()
      .from(users)
      .where(eq(users.id, linkedBefore.userId ?? ""));

    const second = await releaseStudentAccess(pg.db, { studentId: linkedId }, now);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error).toBeTruthy();

    const allUsersAfterSecond = await pg.db.select().from(users);
    expect(allUsersAfterSecond).toHaveLength(1);
    const [linkedAfter] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, linkedId));
    expect(linkedAfter.userId).toBe(linkedBefore.userId);
    const [accountAfter] = await pg.db
      .select()
      .from(users)
      .where(eq(users.id, accountBefore.id));
    expect(accountAfter).toEqual(accountBefore);

    // E-mail pertencente a um ADMIN: recusa sem criar conta nem vinculo
    await pg.db.insert(users).values({
      name: "Admin do Estudio",
      email: "admin@yoguese.com",
      passwordHash: hashPassword("S3nha!Segura"),
      role: "ADMIN",
    });
    const [adminCaseId] = await createStudents(pg.db, 1);
    await pg.db
      .update(students)
      .set({ email: "ADMIN@yoguese.com" })
      .where(eq(students.id, adminCaseId));

    const adminCollision = await releaseStudentAccess(
      pg.db,
      { studentId: adminCaseId },
      now,
    );
    expect(adminCollision.ok).toBe(false);
    if (!adminCollision.ok) {
      expect(adminCollision.field).toBe("email");
      expect(adminCollision.error).toBeTruthy();
    }
    const [adminCase] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, adminCaseId));
    expect(adminCase.userId).toBeNull();

    // E-mail pertencente a outra conta ALUNO: mesma recusa
    await pg.db.insert(users).values({
      name: "Outro aluno",
      email: "outro@yoguese.com",
      passwordHash: hashPassword("S3nha!Segura"),
      role: "ALUNO",
    });
    const [alunoCaseId] = await createStudents(pg.db, 1);
    await pg.db
      .update(students)
      .set({ email: "outro@yoguese.com" })
      .where(eq(students.id, alunoCaseId));

    const alunoCollision = await releaseStudentAccess(
      pg.db,
      { studentId: alunoCaseId },
      now,
    );
    expect(alunoCollision.ok).toBe(false);
    const [alunoCase] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, alunoCaseId));
    expect(alunoCase.userId).toBeNull();

    // Total de contas continua o mesmo: nada foi criado nas recusas
    expect(await pg.db.select().from(users)).toHaveLength(3);
  });

  it("replaces the password on regeneration and marks the change as required", async () => {
    const [studentId] = await createStudents(pg.db, 1);
    const released = await releaseStudentAccess(pg.db, { studentId }, now);
    expect(released.ok).toBe(true);
    if (!released.ok) return;

    const [linked] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, studentId));
    // Simula o aluno que ja definiu a propria senha
    const ownPasswordHash = hashPassword("SenhaPropria123");
    await pg.db
      .update(users)
      .set({ passwordHash: ownPasswordHash, mustChangePassword: false })
      .where(eq(users.id, linked.userId ?? ""));

    const regenerated = await generateNewTemporaryPassword(
      pg.db,
      { studentId },
      now,
    );
    expect(regenerated.ok).toBe(true);
    if (!regenerated.ok) return;
    expect(regenerated.value.temporaryPassword).not.toBe(
      released.value.temporaryPassword,
    );
    expect(regenerated.value.loginEmail).toBe(released.value.loginEmail);

    const [account] = await pg.db
      .select()
      .from(users)
      .where(eq(users.id, linked.userId ?? ""));
    expect(account.mustChangePassword).toBe(true);
    expect(account.passwordHash).not.toBe(ownPasswordHash);
    expect(verifyPassword(regenerated.value.temporaryPassword, account.passwordHash)).toBe(true);
    expect(verifyPassword("SenhaPropria123", account.passwordHash)).toBe(false);
    // O vinculo com o aluno permanece o mesmo
    expect(account.id).toBe(linked.userId);

    // Aluno sem conta: recusa antes de gerar ou gravar senha
    const [noAccessId] = await createStudents(pg.db, 1);
    const refused = await generateNewTemporaryPassword(
      pg.db,
      { studentId: noAccessId },
      now,
    );
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.error).toBeTruthy();
    expect(await pg.db.select().from(users)).toHaveLength(1);
    const [stillLinked] = await pg.db
      .select()
      .from(users)
      .where(eq(users.id, linked.userId ?? ""));
    expect(stillLinked.passwordHash).toBe(account.passwordHash);
    expect(stillLinked.mustChangePassword).toBe(true);
    // Id malformado tambem recusa
    expect(
      (await generateNewTemporaryPassword(pg.db, { studentId: "nao-e-uuid" })).ok,
    ).toBe(false);
  });

  it("keeps only the newest temporary password working after regeneration", async () => {
    const [studentId] = await createStudents(pg.db, 1);
    const released = await releaseStudentAccess(pg.db, { studentId }, now);
    expect(released.ok).toBe(true);
    if (!released.ok) return;
    const email = released.value.loginEmail;
    const firstPassword = released.value.temporaryPassword;

    const regenerated = await generateNewTemporaryPassword(
      pg.db,
      { studentId },
      now,
    );
    expect(regenerated.ok).toBe(true);
    if (!regenerated.ok) return;
    const secondPassword = regenerated.value.temporaryPassword;
    expect(secondPassword).not.toBe(firstPassword);

    const [linked] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, studentId));
    const [account] = await pg.db
      .select()
      .from(users)
      .where(eq(users.id, linked.userId ?? ""));

    expect(verifyPassword(firstPassword, account.passwordHash)).toBe(false);
    expect(verifyPassword(secondPassword, account.passwordHash)).toBe(true);
    expect(
      await verifyCredentials(pg.db, { email, password: firstPassword }),
    ).toEqual({ ok: false });
    const login = await verifyCredentials(pg.db, {
      email,
      password: secondPassword,
    });
    expect(login.ok).toBe(true);
    if (login.ok) expect(login.user.role).toBe("ALUNO");
  });

  it("stores only the password hash and never the plain temporary password", async () => {
    const [studentId] = await createStudents(pg.db, 1);
    const released = await releaseStudentAccess(pg.db, { studentId }, now);
    expect(released.ok).toBe(true);
    if (!released.ok) return;
    const firstPassword = released.value.temporaryPassword;

    const [accountAfterRelease] = await pg.db
      .select()
      .from(users)
      .where(eq(users.email, released.value.loginEmail));
    expect(accountAfterRelease.passwordHash).toMatch(/^scrypt:[0-9a-f]+:[0-9a-f]+$/);
    expect(verifyPassword(firstPassword, accountAfterRelease.passwordHash)).toBe(true);
    expect(accountAfterRelease.passwordHash).not.toContain(firstPassword);
    expect(JSON.stringify(accountAfterRelease)).not.toContain(firstPassword);

    const regenerated = await generateNewTemporaryPassword(
      pg.db,
      { studentId },
      now,
    );
    expect(regenerated.ok).toBe(true);
    if (!regenerated.ok) return;
    const secondPassword = regenerated.value.temporaryPassword;

    const [accountAfterRegeneration] = await pg.db
      .select()
      .from(users)
      .where(eq(users.email, released.value.loginEmail));
    expect(accountAfterRegeneration.passwordHash).not.toContain(secondPassword);
    expect(accountAfterRegeneration.passwordHash).not.toContain(firstPassword);
    expect(JSON.stringify(accountAfterRegeneration)).not.toContain(secondPassword);
    expect(verifyPassword(secondPassword, accountAfterRegeneration.passwordHash)).toBe(true);
  });

  it("keeps one access account per student under concurrent release", async () => {
    const [studentId] = await createStudents(pg.db, 1);

    const results = await Promise.all([
      releaseStudentAccess(pg.db, { studentId }, now),
      releaseStudentAccess(pg.db, { studentId }, now),
      releaseStudentAccess(pg.db, { studentId }, now),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    const accounts = await pg.db.select().from(users);
    expect(accounts).toHaveLength(1);
    expect(accounts[0].role).toBe("ALUNO");
    const [student] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, studentId));
    expect(student.userId).toBe(accounts[0].id);
  });

  it("leaves enrollments, bookings, credits and experimentals untouched on access changes", async () => {
    const [studentId] = await createStudents(pg.db, 1);

    const enrollmentClass = await futureOccurrence(8, 3);
    const enrollment = await createEnrollment(pg.db, {
      studentId,
      classSlotId: enrollmentClass.slotId,
      startDate: today,
    });
    expect(enrollment.ok).toBe(true);

    const bookingClass = await futureOccurrence(8, 4);
    const booking = await createBooking(
      pg.db,
      {
        studentId,
        classSlotId: bookingClass.slotId,
        date: bookingClass.date,
        type: "EXPERIMENTAL",
      },
      now,
    );
    expect(booking.ok).toBe(true);

    await grantTestCredit(pg.db, studentId);
    await createExperimental(pg.db, {
      classSessionId: bookingClass.sessionId,
      status: "APROVADA",
      name: "Visitante Experimental",
    });

    const snapshot = async () => ({
      enrollments: await pg.db.select().from(fixedEnrollments),
      bookings: await pg.db.select().from(bookings),
      credits: await pg.db.select().from(credits),
      creditTransactions: await pg.db.select().from(creditTransactions),
      experimentals: await pg.db.select().from(experimentals),
    });

    const before = await snapshot();
    expect(before.enrollments).toHaveLength(1);
    expect(before.bookings).toHaveLength(1);
    expect(before.credits).toHaveLength(1);
    expect(before.creditTransactions).toHaveLength(1);
    expect(before.experimentals).toHaveLength(1);

    const released = await releaseStudentAccess(pg.db, { studentId }, now);
    expect(released.ok).toBe(true);
    expect(await snapshot()).toEqual(before);

    const regenerated = await generateNewTemporaryPassword(
      pg.db,
      { studentId },
      now,
    );
    expect(regenerated.ok).toBe(true);
    expect(await snapshot()).toEqual(before);

    // O vinculo de acesso foi criado e os dados continuam ligados ao aluno
    const [student] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, studentId));
    expect(student.userId).not.toBeNull();
  });

  it("creates access only by explicit release and never on student creation or experimental conversion", async () => {
    const created = await createStudent(
      pg.db,
      {
        name: "Aluno Novo",
        phone: "11999998888",
        email: "Novo.Aluno@Teste.com",
        birthDate: null,
        planId: null,
        status: "AVULSO",
      },
      now,
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.value.userId).toBeNull();
    expect(await pg.db.select().from(users)).toHaveLength(0);

    // Conversao de experimental tambem nao cria conta
    const past = await pastOccurrence();
    const experimental = await createExperimental(pg.db, {
      classSessionId: past.sessionId,
      status: "APROVADA",
      name: "Maria Convertida",
      phone: "(11) 98888-7777",
      phoneNormalized: "11988887777",
      healthDeclaration: "declaracao de saude",
      requestedAt: new Date("2026-03-01T12:00:00.000Z"),
    });
    const plan = await createPlan();
    const fixo = await futureOccurrence(8, 3);
    const converted = await convertExperimental(
      pg.db,
      {
        experimentalId: experimental.id,
        email: "maria.convertida@teste.com",
        birthDate: "1990-05-10",
        planId: plan.id,
        classSlotIds: [fixo.slotId],
      },
      now,
    );
    expect(converted.ok).toBe(true);
    if (!converted.ok) return;

    const [convertedStudent] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, converted.value.student.id));
    expect(convertedStudent.userId).toBeNull();
    expect(await pg.db.select().from(users)).toHaveLength(0);

    // Somente a liberacao explicita cria a conta de acesso
    const released = await releaseStudentAccess(
      pg.db,
      { studentId: converted.value.student.id },
      now,
    );
    expect(released.ok).toBe(true);
    const [afterRelease] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, converted.value.student.id));
    expect(afterRelease.userId).not.toBeNull();
    expect(await pg.db.select().from(users)).toHaveLength(1);
  });
});
