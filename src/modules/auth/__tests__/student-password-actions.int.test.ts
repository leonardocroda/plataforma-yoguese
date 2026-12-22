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
import { SESSION_TTL_MS } from "../domain/session-token";
import { hashPassword, verifyPassword } from "../domain/password";
import { getSession, setSessionCookie } from "../services/session";
import { releaseStudentAccess } from "../services/student-access";
import {
  changePasswordAction,
  type ChangePasswordState,
} from "../student-password-actions";

// ALU-09 a ALU-11, ALU-27: a action de troca de senha exige sessao ALUNO
// pendente e vinculada; sucesso limpa o claim no cookie e abre /aluno, erro
// mantem sessao, claim, flag e hash.

vi.mock("next/headers", () => nextHeadersMock());

const INITIAL: ChangePasswordState = {};

describe("student password actions", () => {
  let pg: PostgresTestInstance;

  beforeAll(async () => {
    pg = await startPostgres();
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

  async function createPendingStudent() {
    const [studentId] = await createStudents(pg.db, 1);
    const released = await releaseStudentAccess(pg.db, { studentId });
    if (!released.ok) throw new Error(released.error);
    const [account] = await pg.db
      .select()
      .from(users)
      .where(eq(users.email, released.value.loginEmail));
    await setSessionCookie({
      id: account.id,
      role: "ALUNO",
      passwordChangeRequired: true,
    });
    return {
      studentId,
      account,
      temporaryPassword: released.value.temporaryPassword,
    };
  }

  async function loadAccount(id: string) {
    const [account] = await pg.db
      .select()
      .from(users)
      .where(eq(users.id, id));
    return account;
  }

  function formData(input: {
    newPassword: string;
    confirmation: string;
  }): FormData {
    const data = new FormData();
    data.set("newPassword", input.newPassword);
    data.set("confirmation", input.confirmation);
    return data;
  }

  function cookiePayload(): Record<string, unknown> {
    const token = authTestState.jar.get("yoguese_session");
    expect(token).toBeTruthy();
    const [body] = (token ?? "").split(".");
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  }

  async function digestOf(run: Promise<unknown>): Promise<string> {
    const error = await run.then(
      () => null,
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(Error);
    return (error as { digest?: string }).digest ?? "";
  }

  it("changes the password and opens the student home with a cleared claim", async () => {
    const pending = await createPendingStudent();
    const newPassword = "NovaSenha123";

    const digest = await digestOf(
      changePasswordAction(
        INITIAL,
        formData({ newPassword, confirmation: newPassword }),
      ),
    );

    expect(digest).toContain("/aluno");
    expect(digest).not.toContain("/nova-senha");

    const updated = await loadAccount(pending.account.id);
    expect(updated.mustChangePassword).toBe(false);
    expect(updated.passwordHash).not.toBe(pending.account.passwordHash);
    expect(updated.passwordHash).not.toContain(newPassword);
    expect(verifyPassword(newPassword, updated.passwordHash)).toBe(true);
    expect(
      verifyPassword(pending.temporaryPassword, updated.passwordHash),
    ).toBe(false);

    const renewed = cookiePayload();
    expect(renewed.role).toBe("ALUNO");
    expect(renewed.userId).toBe(pending.account.id);
    expect("passwordChangeRequired" in renewed).toBe(false);
    expect(Number(renewed.exp) - Date.now()).toBeGreaterThan(
      SESSION_TTL_MS - 60_000,
    );
    expect(Number(renewed.exp) - Date.now()).toBeLessThanOrEqual(
      SESSION_TTL_MS,
    );
    expect(await getSession()).toEqual({
      userId: pending.account.id,
      role: "ALUNO",
    });
  });

  it("keeps the pending session when a new password is refused", async () => {
    const pending = await createPendingStudent();
    const tokenBefore = authTestState.jar.get("yoguese_session");
    expect(tokenBefore).toBeTruthy();

    const attempts: Array<{
      newPassword: string;
      confirmation: string;
      field: ChangePasswordState["field"];
    }> = [
      {
        newPassword: "curta",
        confirmation: "curta",
        field: "newPassword",
      },
      {
        newPassword: pending.temporaryPassword,
        confirmation: pending.temporaryPassword,
        field: "newPassword",
      },
      {
        newPassword: "NovaSenha123",
        confirmation: "NovaSenha124",
        field: "confirmation",
      },
    ];

    for (const attempt of attempts) {
      const state = await changePasswordAction(
        INITIAL,
        formData(attempt),
      );
      expect(state.error).toBeTruthy();
      expect(state.field).toBe(attempt.field);
      expect(authTestState.jar.get("yoguese_session")).toBe(tokenBefore);
    }

    const unchanged = await loadAccount(pending.account.id);
    expect(unchanged.mustChangePassword).toBe(true);
    expect(unchanged.passwordHash).toBe(pending.account.passwordHash);
    expect(
      verifyPassword(pending.temporaryPassword, unchanged.passwordHash),
    ).toBe(true);
    expect(await getSession()).toEqual({
      userId: pending.account.id,
      role: "ALUNO",
      passwordChangeRequired: true,
    });
  });

  it("refuses password change without an ALUNO pending session", async () => {
    const newPassword = "NovaSenha123";
    const validForm = formData({
      newPassword,
      confirmation: newPassword,
    });

    // Sem sessao: recusa e nao grava cookie
    const anonymous = await changePasswordAction(INITIAL, validForm);
    expect(anonymous.error).toBeTruthy();
    expect(authTestState.jar.size).toBe(0);

    // ADMIN: recusa e preserva o cookie
    const [admin] = await pg.db
      .insert(users)
      .values({
        name: "Admin do Estudio",
        email: "admin@teste.com",
        passwordHash: hashPassword("Temp3rar!a"),
        role: "ADMIN",
        mustChangePassword: true,
      })
      .returning();
    await setSessionCookie({ id: admin.id, role: "ADMIN" });
    const adminToken = authTestState.jar.get("yoguese_session");
    const asAdmin = await changePasswordAction(INITIAL, validForm);
    expect(asAdmin.error).toBeTruthy();
    expect(authTestState.jar.get("yoguese_session")).toBe(adminToken);
    const adminAfter = await loadAccount(admin.id);
    expect(adminAfter.mustChangePassword).toBe(true);
    expect(adminAfter.passwordHash).toBe(admin.passwordHash);

    // ALUNO vinculado sem claim pendente: recusa sem alterar cookie, flag ou hash
    resetAuthTestState();
    const noClaim = await createPendingStudent();
    const noClaimToken = authTestState.jar.get("yoguese_session");
    await setSessionCookie({ id: noClaim.account.id, role: "ALUNO" });
    const cleanToken = authTestState.jar.get("yoguese_session");
    expect(cleanToken).not.toBe(noClaimToken);
    const withoutClaim = await changePasswordAction(INITIAL, validForm);
    expect(withoutClaim.error).toBeTruthy();
    expect(authTestState.jar.get("yoguese_session")).toBe(cleanToken);
    const noClaimAfter = await loadAccount(noClaim.account.id);
    expect(noClaimAfter.mustChangePassword).toBe(true);
    expect(noClaimAfter.passwordHash).toBe(noClaim.account.passwordHash);

    // ALUNO orfao com claim: recusa sem alterar cookie, flag ou hash
    resetAuthTestState();
    const suffix = Math.random().toString(16).slice(2, 10);
    const [orphan] = await pg.db
      .insert(users)
      .values({
        name: `Aluno sem vinculo ${suffix}`,
        email: `orfao-${suffix}@teste.com`,
        passwordHash: hashPassword("Temp3rar!a"),
        role: "ALUNO",
        mustChangePassword: true,
      })
      .returning();
    await setSessionCookie({
      id: orphan.id,
      role: "ALUNO",
      passwordChangeRequired: true,
    });
    const orphanToken = authTestState.jar.get("yoguese_session");
    const orphanResult = await changePasswordAction(INITIAL, validForm);
    expect(orphanResult.error).toBeTruthy();
    expect(authTestState.jar.get("yoguese_session")).toBe(orphanToken);
    const orphanAfter = await loadAccount(orphan.id);
    expect(orphanAfter.mustChangePassword).toBe(true);
    expect(orphanAfter.passwordHash).toBe(orphan.passwordHash);
    expect(
      await pg.db
        .select()
        .from(students)
        .where(eq(students.userId, orphan.id)),
    ).toHaveLength(0);

    // Claim presente mas flag ja limpa no banco: recusa sem alterar nada
    resetAuthTestState();
    const cleared = await createPendingStudent();
    await pg.db
      .update(users)
      .set({ mustChangePassword: false })
      .where(eq(users.id, cleared.account.id));
    const clearedAccount = await loadAccount(cleared.account.id);
    const clearedToken = authTestState.jar.get("yoguese_session");
    const clearedResult = await changePasswordAction(INITIAL, validForm);
    expect(clearedResult.error).toBeTruthy();
    expect(authTestState.jar.get("yoguese_session")).toBe(clearedToken);
    const afterCleared = await loadAccount(cleared.account.id);
    expect(afterCleared.mustChangePassword).toBe(false);
    expect(afterCleared.passwordHash).toBe(clearedAccount.passwordHash);
  });
});
