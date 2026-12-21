import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { eq } from "drizzle-orm";
import { students, users } from "../../../db/schema";
import { clearTables, createStudents } from "../../../test/fixtures";
import {
  authTestState,
  nextHeadersMock,
  resetAuthTestState,
  TEST_AUTH_SECRET,
} from "../../../test/auth";
import {
  PostgresTestInstance,
  startPostgres,
} from "../../../test/postgres";
import { hashPassword } from "../domain/password";
import { loginAction, logoutAction, type LoginState } from "../actions";

// AUTH-02 a AUTH-04, AUTH-06: as actions de login e logout. O cookie passa
// pelo mock de next/headers; o banco e o Postgres do Testcontainers.

vi.mock("next/headers", () => nextHeadersMock());

const INITIAL: LoginState = {};

describe("auth actions", () => {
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

  async function createAdmin(email: string, password: string): Promise<void> {
    await pg.db.insert(users).values({
      name: "Admin do Estudio",
      email,
      passwordHash: hashPassword(password),
      role: "ADMIN",
    });
  }

  async function createStudentAccount(
    email: string,
    password: string,
    options: { mustChangePassword?: boolean; status?: "EXPERIMENTAL" | "AVULSO" | "INATIVO" } = {},
  ): Promise<string> {
    const [account] = await pg.db
      .insert(users)
      .values({
        name: "Aluno com conta",
        email,
        passwordHash: hashPassword(password),
        role: "ALUNO",
        mustChangePassword: options.mustChangePassword ?? false,
      })
      .returning();
    const [studentId] = await createStudents(pg.db, 1);
    await pg.db
      .update(students)
      .set({ userId: account.id, status: options.status ?? "ATIVO" })
      .where(eq(students.id, studentId));
    return account.id;
  }

  /** Payload assinado que o cookie carrega, sem passar pela verificacao. */
  function cookiePayload(): Record<string, unknown> {
    const token = authTestState.jar.get("yoguese_session");
    expect(token).toBeTruthy();
    const [body] = (token ?? "").split(".");
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  }

  /**
   * redirect() lanca o erro do Next: o caminho vem no digest. Capturar a
   * rejeicao e o jeito de provar o destino sem um browser.
   */
  async function digestOf(run: Promise<unknown>): Promise<string> {
    const error = await run.then(
      () => null,
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(Error);
    return (error as { digest?: string }).digest ?? "";
  }

  function formData(input: { email: string; password: string }): FormData {
    const data = new FormData();
    data.set("email", input.email);
    data.set("password", input.password);
    return data;
  }

  it("login valido inicia a sessao e redireciona a /grade (AUTH-02)", async () => {
    await createAdmin("admin@yoguese.com", "S3nha!Segura");

    const digest = await digestOf(
      loginAction(
        INITIAL,
        formData({ email: "admin@yoguese.com", password: "S3nha!Segura" }),
      ),
    );

    expect(digest).toContain("/grade");
    // A sessao existe: o cookie assinado foi gravado, sem claim de pendencia
    expect(authTestState.jar.get("yoguese_session")).toBeTruthy();
    expect(cookiePayload().role).toBe("ADMIN");
    expect("passwordChangeRequired" in cookiePayload()).toBe(false);
  });

  it("logs in an ALUNO and redirects to /aluno", async () => {
    const userId = await createStudentAccount("aluno@yoguese.com", "S3nha!Segura");

    const digest = await digestOf(
      loginAction(
        INITIAL,
        formData({ email: "aluno@yoguese.com", password: "S3nha!Segura" }),
      ),
    );

    expect(digest).toContain("/aluno");
    expect(digest).not.toContain("/nova-senha");
    expect(cookiePayload().userId).toBe(userId);
    expect(cookiePayload().role).toBe("ALUNO");
    expect("passwordChangeRequired" in cookiePayload()).toBe(false);
  });

  it("logs in a temporary-password ALUNO and redirects to /nova-senha", async () => {
    const userId = await createStudentAccount(
      "temporaria@yoguese.com",
      "Temp3rar!a",
      { mustChangePassword: true },
    );

    const digest = await digestOf(
      loginAction(
        INITIAL,
        formData({ email: "temporaria@yoguese.com", password: "Temp3rar!a" }),
      ),
    );

    expect(digest).toContain("/nova-senha");
    expect(cookiePayload().userId).toBe(userId);
    expect(cookiePayload().role).toBe("ALUNO");
    expect(cookiePayload().passwordChangeRequired).toBe(true);
  });

  it("logs in students with EXPERIMENTAL AVULSO and INATIVO status", async () => {
    const statuses = ["EXPERIMENTAL", "AVULSO", "INATIVO"] as const;
    for (const [index, status] of statuses.entries()) {
      const email = `status-${index}@yoguese.com`;
      await createStudentAccount(email, "S3nha!Segura", { status });

      const digest = await digestOf(
        loginAction(
          INITIAL,
          formData({ email, password: "S3nha!Segura" }),
        ),
      );

      expect(digest).toContain("/aluno");
      expect(cookiePayload().role).toBe("ALUNO");
    }
  });

  it("credencial invalida devolve exatamente a mensagem generica, sem sessao (AUTH-03)", async () => {
    await createAdmin("admin@yoguese.com", "S3nha!Segura");

    const wrongPassword = await loginAction(
      INITIAL,
      formData({ email: "admin@yoguese.com", password: "SenhaErrada" }),
    );
    const unknownEmail = await loginAction(
      INITIAL,
      formData({ email: "desconhecida@yoguese.com", password: "S3nha!Segura" }),
    );

    expect(wrongPassword).toEqual({ error: "E-mail ou senha inválidos" });
    expect(unknownEmail).toEqual({ error: "E-mail ou senha inválidos" });
    expect(authTestState.jar.get("yoguese_session")).toBeUndefined();
  });

  it("recusa campo vazio e e-mail invalido no servidor, sem tocar cookies (AUTH-04)", async () => {
    for (const input of [
      { email: "", password: "" },
      { email: "   ", password: "S3nha!Segura" },
      { email: "admin@yoguese.com", password: "" },
      { email: "nao-e-email", password: "S3nha!Segura" },
    ]) {
      const state = await loginAction(INITIAL, formData(input));
      expect(state.error).toBeTruthy();
    }

    // Nenhuma tentativa criou sessao
    expect(authTestState.jar.size).toBe(0);
  });

  it("Sair limpa o cookie e volta ao /login (AUTH-06)", async () => {
    authTestState.jar.set("yoguese_session", "cookie-de-teste");

    const digest = await digestOf(logoutAction());

    expect(digest).toContain("/login");
    expect(authTestState.jar.get("yoguese_session")).toBeUndefined();
  });

  it("e-mail chega normalizado ao servico (trim e lowercase)", async () => {
    await createAdmin("admin@yoguese.com", "S3nha!Segura");

    const digest = await digestOf(
      loginAction(
        INITIAL,
        formData({ email: "  ADMIN@yoguese.com ", password: "S3nha!Segura" }),
      ),
    );

    expect(digest).toContain("/grade");
    expect(authTestState.jar.get("yoguese_session")).toBeTruthy();
  });
});

// Segredo do ambiente de teste: setSessionCookie assina com ele
process.env.AUTH_SECRET = TEST_AUTH_SECRET;
