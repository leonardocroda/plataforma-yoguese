import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { students, users } from "../schema";
import { clearTables, createStudents } from "../../test/fixtures";
import { startPostgres, type PostgresTestInstance } from "../../test/postgres";
import { hashPassword } from "../../modules/auth/domain/password";

// Migrations do acesso do aluno (ALU-04, ALU-06, ALU-12): a flag de troca
// obrigatoria de senha e o vinculo unico entre aluno e conta de acesso.

/** O Drizzle embrulha o erro do Postgres: a mensagem original vem no cause. */
function errorChain(error: unknown): string {
  const messages: string[] = [];
  let current: unknown = error;
  while (current instanceof Error) {
    messages.push(current.message);
    current = (current as { cause?: unknown }).cause;
  }
  return messages.join(" | ");
}

describe("student access schema", () => {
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

  async function createUser(email: string, role: "ADMIN" | "ALUNO") {
    const [created] = await pg.db
      .insert(users)
      .values({
        name: "Conta de teste",
        email,
        passwordHash: hashPassword("S3nha!Segura"),
        role,
      })
      .returning();
    return created;
  }

  it("defaults the password change flag to false", async () => {
    const columns = await pg.db.execute<{
      column_name: string;
      is_nullable: string;
      column_default: string;
    }>(
      sql`select column_name, is_nullable, column_default
          from information_schema.columns
          where table_schema = 'public'
            and table_name = 'users'
            and column_name = 'must_change_password'`,
    );
    expect(columns.rows).toEqual([
      {
        column_name: "must_change_password",
        is_nullable: "NO",
        column_default: "false",
      },
    ]);

    const created = await createUser("aluno-sem-flag@teste.com", "ALUNO");

    expect(created.mustChangePassword).toBe(false);
    const [stored] = await pg.db
      .select()
      .from(users)
      .where(eq(users.id, created.id));
    expect(stored.mustChangePassword).toBe(false);
  });

  it("enforces one linked student per access account and allows multiple null links", async () => {
    const [firstStudent, secondStudent] = await createStudents(pg.db, 2);
    const account = await createUser("aluno-com-conta@teste.com", "ALUNO");

    // Dois alunos sem conta convivem: o vinculo nulo nao colide
    const [first] = await pg.db
      .update(students)
      .set({ userId: null })
      .where(eq(students.id, firstStudent))
      .returning();
    const [second] = await pg.db
      .update(students)
      .set({ userId: null })
      .where(eq(students.id, secondStudent))
      .returning();
    expect(first.userId).toBeNull();
    expect(second.userId).toBeNull();

    const [linked] = await pg.db
      .update(students)
      .set({ userId: account.id })
      .where(eq(students.id, firstStudent))
      .returning();
    expect(linked.userId).toBe(account.id);

    // O mesmo usuario em dois alunos e recusado pelo indice unico
    const error = await pg.db
      .update(students)
      .set({ userId: account.id })
      .where(eq(students.id, secondStudent))
      .then(
        () => null,
        (reason: unknown) => reason,
      );

    expect(error).toBeInstanceOf(Error);
    expect(errorChain(error)).toContain(
      "duplicate key value violates unique constraint",
    );
    expect(errorChain(error)).toContain("students_user_id_unico");

    const stored = await pg.db.select().from(students);
    expect(stored.filter((row) => row.userId === account.id)).toHaveLength(1);
  });
});
