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
import { students, users } from "../../../db/schema";
import {
  authTestState,
  nextHeadersMock,
  resetAuthTestState,
} from "../../../test/auth";
import { clearTables, createStudents } from "../../../test/fixtures";
import {
  PostgresTestInstance,
  startPostgres,
} from "../../../test/postgres";
import { verifyPassword } from "../domain/password";
import { setSessionCookie } from "../services/session";
import { releaseStudentAccess } from "../services/student-access";
import {
  generateNewTemporaryPasswordAction,
  getStudentAccessStateAction,
  releaseStudentAccessAction,
} from "../student-access-actions";

// ALU-05, ALU-28: as actions administrativas de acesso exigem sessao ADMIN
// e recusam sem sessao ou com sessao ALUNO sem tocar usuario, vinculo ou senha.

vi.mock("next/headers", () => nextHeadersMock());

describe("student access actions", () => {
  let pg: PostgresTestInstance;

  beforeAll(async () => {
    pg = await startPostgres();
    // As actions usam o client de src/db: o env aponta para o banco de teste
    process.env.DATABASE_URL = pg.container.getConnectionUri();
    vi.resetModules();
  }, 180_000);

  beforeEach(async () => {
    await clearTables(pg.db);
    resetAuthTestState();
  });

  afterAll(async () => {
    const { db } = await import("../../../db");
    await db.$client.end();
    delete process.env.DATABASE_URL;
    await pg.pool.end();
    await pg.container.stop();
  });

  async function signInAdmin(): Promise<void> {
    await setSessionCookie({
      id: "11111111-1111-4111-8111-111111111111",
      role: "ADMIN",
    });
  }

  async function rejectedWithLogin(run: Promise<unknown>): Promise<void> {
    const error = await run.then(
      () => null,
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(Error);
    expect((error as { digest?: string }).digest ?? "").toContain("/login");
  }

  async function linkedStudentAccount() {
    const [studentId] = await createStudents(pg.db, 1);
    const released = await releaseStudentAccess(pg.db, { studentId });
    if (!released.ok) throw new Error(released.error);
    const [student] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, studentId));
    const [account] = await pg.db
      .select()
      .from(users)
      .where(eq(users.id, student.userId ?? ""));
    return { studentId, student, account, temporaryPassword: released.value.temporaryPassword };
  }

  it("refuses release and regeneration without an admin session", async () => {
    const [unlinkedId] = await createStudents(pg.db, 1);
    const linked = await linkedStudentAccount();
    const studentsBefore = await pg.db.select().from(students);
    const usersBefore = await pg.db.select().from(users);

    await rejectedWithLogin(releaseStudentAccessAction(unlinkedId));
    await rejectedWithLogin(
      generateNewTemporaryPasswordAction(linked.studentId),
    );
    await rejectedWithLogin(getStudentAccessStateAction(unlinkedId));

    // Nada mudou: nem conta nova, nem vinculo, nem hash
    expect(await pg.db.select().from(students)).toEqual(studentsBefore);
    expect(await pg.db.select().from(users)).toEqual(usersBefore);
    const [unlinked] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, unlinkedId));
    expect(unlinked.userId).toBeNull();
  });

  it("refuses admin access actions with an ALUNO session", async () => {
    const [unlinkedId] = await createStudents(pg.db, 1);
    const linked = await linkedStudentAccount();
    const studentsBefore = await pg.db.select().from(students);
    const usersBefore = await pg.db.select().from(users);

    await setSessionCookie({ id: linked.account.id, role: "ALUNO" });

    await rejectedWithLogin(releaseStudentAccessAction(unlinkedId));
    await rejectedWithLogin(
      generateNewTemporaryPasswordAction(linked.studentId),
    );
    await rejectedWithLogin(getStudentAccessStateAction(unlinkedId));

    expect(await pg.db.select().from(students)).toEqual(studentsBefore);
    expect(await pg.db.select().from(users)).toEqual(usersBefore);
    const [unlinked] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, unlinkedId));
    expect(unlinked.userId).toBeNull();
    const [account] = await pg.db
      .select()
      .from(users)
      .where(eq(users.id, linked.account.id));
    expect(account.passwordHash).toBe(linked.account.passwordHash);
    expect(
      verifyPassword(linked.temporaryPassword, account.passwordHash),
    ).toBe(true);
    expect(authTestState.jar.get("yoguese_session")).toBeTruthy();
  });

  it("reads state and returns the temporary password only on success with an admin session", async () => {
    await signInAdmin();
    const [studentId] = await createStudents(pg.db, 1);

    const initial = await getStudentAccessStateAction(studentId);
    expect(initial).toEqual({
      ok: true,
      value: { hasAccess: false, loginEmail: null },
    });

    // Aluno sem conta: regeneracao recusa e nao devolve senha
    const refused = await generateNewTemporaryPasswordAction(studentId);
    expect(refused.ok).toBe(false);
    expect("temporaryPassword" in refused).toBe(false);

    const released = await releaseStudentAccessAction(studentId);
    expect(released.ok).toBe(true);
    if (!released.ok) return;
    expect(released.value.temporaryPassword).toBeTruthy();
    expect(released.value.loginEmail).toBeTruthy();

    const afterRelease = await getStudentAccessStateAction(studentId);
    expect(afterRelease).toEqual({
      ok: true,
      value: { hasAccess: true, loginEmail: released.value.loginEmail },
    });
    // A leitura do estado nunca expõe a senha temporária
    expect(JSON.stringify(afterRelease)).not.toContain(
      released.value.temporaryPassword,
    );

    // Segunda liberacao recusa sem devolver senha
    const duplicated = await releaseStudentAccessAction(studentId);
    expect(duplicated.ok).toBe(false);
    expect("temporaryPassword" in duplicated).toBe(false);

    const regenerated = await generateNewTemporaryPasswordAction(studentId);
    expect(regenerated.ok).toBe(true);
    if (!regenerated.ok) return;
    expect(regenerated.value.temporaryPassword).not.toBe(
      released.value.temporaryPassword,
    );
    expect(regenerated.value.loginEmail).toBe(released.value.loginEmail);

    const [account] = await pg.db
      .select()
      .from(users)
      .where(eq(users.email, released.value.loginEmail));
    expect(account.role).toBe("ALUNO");
    expect(account.mustChangePassword).toBe(true);
    expect(
      verifyPassword(regenerated.value.temporaryPassword, account.passwordHash),
    ).toBe(true);
    expect(
      verifyPassword(released.value.temporaryPassword, account.passwordHash),
    ).toBe(false);
    expect(account.passwordHash).not.toContain(
      regenerated.value.temporaryPassword,
    );
  });
});
