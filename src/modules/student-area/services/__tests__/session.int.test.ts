import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { students, users } from "../../../../db/schema";
import { resetAuthTestState, nextHeadersMock } from "../../../../test/auth";
import { clearTables, createStudents } from "../../../../test/fixtures";
import {
  PostgresTestInstance,
  startPostgres,
} from "../../../../test/postgres";
import { hashPassword } from "../../../auth/domain/password";
import {
  getSession,
  setSessionCookie,
} from "../../../auth/services/session";
import {
  getStudentActionActor,
  requireStudentPageActor,
  resolveStudentAreaAccess,
  resolveStudentLoginDestination,
} from "../session";

// ALU-09, ALU-21 a ALU-27: a guarda resolve os estados da area do aluno a
// partir do cookie assinado + vinculo students.user_id; o status do aluno
// nunca bloqueia o acesso.

vi.mock("next/headers", () => nextHeadersMock());

describe("student session", () => {
  let pg: PostgresTestInstance;

  beforeAll(async () => {
    pg = await startPostgres();
  }, 180_000);

  beforeEach(async () => {
    await clearTables(pg.db);
    resetAuthTestState();
  });

  afterAll(async () => {
    await pg.pool.end();
    await pg.container.stop();
  });

  async function createLinkedStudent(options: {
    mustChangePassword?: boolean;
    status?: "EXPERIMENTAL" | "AGUARDANDO_MATRICULA" | "ATIVO" | "AVULSO" | "INATIVO";
  } = {}) {
    const suffix = Math.random().toString(16).slice(2, 10);
    const [user] = await pg.db
      .insert(users)
      .values({
        name: `Aluno ${suffix}`,
        email: `aluno-${suffix}@teste.com`,
        passwordHash: hashPassword("SenhaTemp123"),
        role: "ALUNO",
        mustChangePassword: options.mustChangePassword ?? false,
      })
      .returning();
    const [studentId] = await createStudents(pg.db, 1);
    await pg.db
      .update(students)
      .set({ userId: user.id, status: options.status ?? "ATIVO" })
      .where(eq(students.id, studentId));
    const [student] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, studentId));
    return { user, student };
  }

  async function createUnlinkedStudentAccount() {
    const suffix = Math.random().toString(16).slice(2, 10);
    const [user] = await pg.db
      .insert(users)
      .values({
        name: `Aluno sem vinculo ${suffix}`,
        email: `orfa-${suffix}@teste.com`,
        passwordHash: hashPassword("SenhaTemp123"),
        role: "ALUNO",
      })
      .returning();
    return user;
  }

  async function expectRedirect(
    run: Promise<unknown>,
    destination: string,
  ): Promise<void> {
    const error = await run.then(
      () => null,
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(Error);
    const digest = (error as { digest?: string }).digest ?? "";
    expect(digest).toContain("NEXT_REDIRECT");
    expect(digest).toContain(destination);
  }

  it("resolves no session, admin and student area access states", async () => {
    expect(await resolveStudentAreaAccess(pg.db)).toEqual({
      kind: "no-session",
    });

    await setSessionCookie({
      id: "11111111-1111-4111-8111-111111111111",
      role: "ADMIN",
    });
    expect(await resolveStudentAreaAccess(pg.db)).toEqual({ kind: "admin" });

    resetAuthTestState();
    const linked = await createLinkedStudent();
    await setSessionCookie({ id: linked.user.id, role: "ALUNO" });
    expect(await resolveStudentAreaAccess(pg.db)).toEqual({
      kind: "student",
      actor: {
        userId: linked.user.id,
        studentId: linked.student.id,
        name: linked.student.name,
        email: linked.student.email,
      },
    });
  });

  it("keeps existing sessions without the claim valid and requires the DB flag for pending", async () => {
    // Sem claim no cookie, a flag ligada no banco nao cria pendencia: sessoes
    // abertas antes da troca continuam validas.
    const flagged = await createLinkedStudent({ mustChangePassword: true });
    await setSessionCookie({ id: flagged.user.id, role: "ALUNO" });
    expect((await resolveStudentAreaAccess(pg.db)).kind).toBe("student");

    // Claim true com a flag ja limpa no banco tambem nao e pendencia.
    resetAuthTestState();
    await pg.db
      .update(users)
      .set({ mustChangePassword: false })
      .where(eq(users.id, flagged.user.id));
    await setSessionCookie({
      id: flagged.user.id,
      role: "ALUNO",
      passwordChangeRequired: true,
    });
    expect((await resolveStudentAreaAccess(pg.db)).kind).toBe("student");

    // Claim true e flag true no banco: pendencia real.
    await pg.db
      .update(users)
      .set({ mustChangePassword: true })
      .where(eq(users.id, flagged.user.id));
    expect(await resolveStudentAreaAccess(pg.db)).toEqual({
      kind: "password-change",
      userId: flagged.user.id,
    });
  });

  it("blocks student area while password change is pending", async () => {
    const pending = await createLinkedStudent({ mustChangePassword: true });
    await setSessionCookie({
      id: pending.user.id,
      role: "ALUNO",
      passwordChangeRequired: true,
    });

    expect(await resolveStudentAreaAccess(pg.db)).toEqual({
      kind: "password-change",
      userId: pending.user.id,
    });
    await expectRedirect(requireStudentPageActor(pg.db), "/nova-senha");
  });

  it("sends an authenticated student from login to /aluno or /nova-senha while pending", async () => {
    const pending = await createLinkedStudent({ mustChangePassword: true });
    await setSessionCookie({
      id: pending.user.id,
      role: "ALUNO",
      passwordChangeRequired: true,
    });
    const pendingSession = await getSession();
    expect(pendingSession).not.toBeNull();
    expect(
      await resolveStudentLoginDestination(pg.db, pendingSession!),
    ).toBe("/nova-senha");

    // Flag limpa no banco: o cookie com claim antigo nao prende mais o aluno.
    await pg.db
      .update(users)
      .set({ mustChangePassword: false })
      .where(eq(users.id, pending.user.id));
    expect(
      await resolveStudentLoginDestination(pg.db, pendingSession!),
    ).toBe("/aluno");

    resetAuthTestState();
    const student = await createLinkedStudent();
    await setSessionCookie({ id: student.user.id, role: "ALUNO" });
    const studentSession = await getSession();
    expect(
      await resolveStudentLoginDestination(pg.db, studentSession!),
    ).toBe("/aluno");

    resetAuthTestState();
    await setSessionCookie({
      id: "11111111-1111-4111-8111-111111111111",
      role: "ADMIN",
    });
    const adminSession = await getSession();
    expect(
      await resolveStudentLoginDestination(pg.db, adminSession!),
    ).toBe("/grade");
  });

  it("derives the student actor only from the session link and ignores a supplied student id", async () => {
    const first = await createLinkedStudent();
    const second = await createLinkedStudent();

    await setSessionCookie({ id: first.user.id, role: "ALUNO" });
    const actor = await (
      getStudentActionActor as (
        db: PostgresTestInstance["db"],
        forged?: { studentId: string },
      ) => ReturnType<typeof getStudentActionActor>
    )(pg.db, { studentId: second.student.id });

    expect(actor).toEqual({
      ok: true,
      value: {
        userId: first.user.id,
        studentId: first.student.id,
        name: first.student.name,
        email: first.student.email,
      },
    });

    // Trocar o cookie para a outra conta troca o ator; nada vem do corpo.
    resetAuthTestState();
    await setSessionCookie({ id: second.user.id, role: "ALUNO" });
    const other = await getStudentActionActor(pg.db);
    expect(other).toEqual({
      ok: true,
      value: {
        userId: second.user.id,
        studentId: second.student.id,
        name: second.student.name,
        email: second.student.email,
      },
    });
  });

  it("does not block the actor by student status", async () => {
    for (const status of ["EXPERIMENTAL", "AVULSO", "INATIVO"] as const) {
      resetAuthTestState();
      const linked = await createLinkedStudent({ status });
      await setSessionCookie({ id: linked.user.id, role: "ALUNO" });

      const access = await resolveStudentAreaAccess(pg.db);
      expect(access.kind).toBe("student");
      const actor = await getStudentActionActor(pg.db);
      expect(actor.ok).toBe(true);
      if (actor.ok) {
        expect(actor.value.studentId).toBe(linked.student.id);
      }
    }
  });

  it("returns no student access for an unlinked ALUNO session", async () => {
    const orphan = await createUnlinkedStudentAccount();
    await setSessionCookie({ id: orphan.id, role: "ALUNO" });

    expect(await resolveStudentAreaAccess(pg.db)).toEqual({
      kind: "no-student",
    });
    expect(await requireStudentPageActor(pg.db)).toBeNull();
    expect((await getStudentActionActor(pg.db)).ok).toBe(false);
  });

  it("refuses action actors without session, with pending password or without linked student", async () => {
    expect((await getStudentActionActor(pg.db)).ok).toBe(false);

    await setSessionCookie({
      id: "11111111-1111-4111-8111-111111111111",
      role: "ADMIN",
    });
    expect((await getStudentActionActor(pg.db)).ok).toBe(false);

    resetAuthTestState();
    const orphan = await createUnlinkedStudentAccount();
    await setSessionCookie({ id: orphan.id, role: "ALUNO" });
    expect((await getStudentActionActor(pg.db)).ok).toBe(false);

    resetAuthTestState();
    const pending = await createLinkedStudent({ mustChangePassword: true });
    await setSessionCookie({
      id: pending.user.id,
      role: "ALUNO",
      passwordChangeRequired: true,
    });
    expect((await getStudentActionActor(pg.db)).ok).toBe(false);

    // Com a flag limpa no banco, a mesma sessao volta a ser aceita.
    await pg.db
      .update(users)
      .set({ mustChangePassword: false })
      .where(eq(users.id, pending.user.id));
    const actor = await getStudentActionActor(pg.db);
    expect(actor.ok).toBe(true);
  });

  it("requires a student page actor and redirects unauthenticated admin and pending sessions", async () => {
    await expectRedirect(requireStudentPageActor(pg.db), "/login");

    await setSessionCookie({
      id: "11111111-1111-4111-8111-111111111111",
      role: "ADMIN",
    });
    await expectRedirect(requireStudentPageActor(pg.db), "/grade");

    resetAuthTestState();
    const pending = await createLinkedStudent({ mustChangePassword: true });
    await setSessionCookie({
      id: pending.user.id,
      role: "ALUNO",
      passwordChangeRequired: true,
    });
    await expectRedirect(requireStudentPageActor(pg.db), "/nova-senha");

    resetAuthTestState();
    const linked = await createLinkedStudent();
    await setSessionCookie({ id: linked.user.id, role: "ALUNO" });
    expect(await requireStudentPageActor(pg.db)).toEqual({
      userId: linked.user.id,
      studentId: linked.student.id,
      name: linked.student.name,
      email: linked.student.email,
    });
  });
});
