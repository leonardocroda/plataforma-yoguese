import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import { users } from "../../../db/schema";
import { clearTables } from "../../../test/fixtures";
import {
  PostgresTestInstance,
  startPostgres,
} from "../../../test/postgres";
import {
  hashPassword,
  verifyPassword,
} from "../domain/password";
import { changeStudentPassword } from "../services/student-password";

// ALU-10, ALU-11: a nova senha do aluno e validada e gravada apenas como
// hash na conta ALUNO com troca pendente; qualquer recusa mantem a flag e o
// hash temporario intactos.

describe("student password", () => {
  let pg: PostgresTestInstance;

  beforeAll(async () => {
    pg = await startPostgres();
  }, 180_000);

  beforeEach(async () => {
    await clearTables(pg.db);
  });

  afterAll(async () => {
    await pg.pool.end();
    await pg.container.stop();
  });

  const TEMP_PASSWORD = "Temp3rar!a";

  async function createAccount(options: {
    role?: "ALUNO" | "ADMIN";
    mustChangePassword?: boolean;
  } = {}) {
    const suffix = Math.random().toString(16).slice(2, 10);
    const [account] = await pg.db
      .insert(users)
      .values({
        name: `Conta ${suffix}`,
        email: `conta-${suffix}@teste.com`,
        passwordHash: hashPassword(TEMP_PASSWORD),
        role: options.role ?? "ALUNO",
        mustChangePassword: options.mustChangePassword ?? true,
      })
      .returning();
    return account;
  }

  async function loadAccount(id: string) {
    const [account] = await pg.db
      .select()
      .from(users)
      .where(eq(users.id, id));
    return account;
  }

  it("stores a valid new password hashed and clears the required change", async () => {
    const account = await createAccount();
    const newPassword = "NovaSenha123";

    const result = await changeStudentPassword(pg.db, {
      userId: account.id,
      newPassword,
      confirmation: newPassword,
    });

    expect(result).toEqual({ ok: true });
    const updated = await loadAccount(account.id);
    expect(updated.mustChangePassword).toBe(false);
    expect(updated.passwordHash).not.toBe(account.passwordHash);
    expect(updated.passwordHash).not.toContain(newPassword);
    expect(updated.passwordHash).toMatch(/^scrypt:[0-9a-f]+:[0-9a-f]+$/);
    expect(verifyPassword(newPassword, updated.passwordHash)).toBe(true);
    expect(verifyPassword(TEMP_PASSWORD, updated.passwordHash)).toBe(false);
  });

  it("refuses short, repeated and mismatched passwords without clearing the change", async () => {
    const account = await createAccount();

    const shorter = await changeStudentPassword(pg.db, {
      userId: account.id,
      newPassword: "curta",
      confirmation: "curta",
    });
    expect(shorter.ok).toBe(false);
    if (!shorter.ok) {
      expect(shorter.field).toBe("newPassword");
      expect(shorter.error).toContain("8");
    }

    const repeated = await changeStudentPassword(pg.db, {
      userId: account.id,
      newPassword: TEMP_PASSWORD,
      confirmation: TEMP_PASSWORD,
    });
    expect(repeated.ok).toBe(false);
    if (!repeated.ok) {
      expect(repeated.field).toBe("newPassword");
      expect(repeated.error).toMatch(/diferente/i);
    }

    const mismatched = await changeStudentPassword(pg.db, {
      userId: account.id,
      newPassword: "NovaSenha123",
      confirmation: "NovaSenha124",
    });
    expect(mismatched.ok).toBe(false);
    if (!mismatched.ok) {
      expect(mismatched.field).toBe("confirmation");
      expect(mismatched.error).toMatch(/confirma/i);
    }

    const unchanged = await loadAccount(account.id);
    expect(unchanged.mustChangePassword).toBe(true);
    expect(unchanged.passwordHash).toBe(account.passwordHash);
    expect(verifyPassword(TEMP_PASSWORD, unchanged.passwordHash)).toBe(true);
  });

  it("refuses users without a pending change and non-student accounts without effect", async () => {
    const notPending = await createAccount({ mustChangePassword: false });
    const notPendingResult = await changeStudentPassword(pg.db, {
      userId: notPending.id,
      newPassword: "NovaSenha123",
      confirmation: "NovaSenha123",
    });
    expect(notPendingResult.ok).toBe(false);
    const afterNotPending = await loadAccount(notPending.id);
    expect(afterNotPending.mustChangePassword).toBe(false);
    expect(afterNotPending.passwordHash).toBe(notPending.passwordHash);
    expect(verifyPassword(TEMP_PASSWORD, afterNotPending.passwordHash)).toBe(
      true,
    );

    const admin = await createAccount({
      role: "ADMIN",
      mustChangePassword: true,
    });
    const adminResult = await changeStudentPassword(pg.db, {
      userId: admin.id,
      newPassword: "NovaSenha123",
      confirmation: "NovaSenha123",
    });
    expect(adminResult.ok).toBe(false);
    const afterAdmin = await loadAccount(admin.id);
    expect(afterAdmin.mustChangePassword).toBe(true);
    expect(afterAdmin.passwordHash).toBe(admin.passwordHash);

    const missingResult = await changeStudentPassword(pg.db, {
      userId: "11111111-1111-4111-8111-111111111111",
      newPassword: "NovaSenha123",
      confirmation: "NovaSenha123",
    });
    expect(missingResult.ok).toBe(false);
  });
});
