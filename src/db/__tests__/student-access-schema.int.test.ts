import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { users } from "../schema";
import { clearTables } from "../../test/fixtures";
import { startPostgres, type PostgresTestInstance } from "../../test/postgres";
import { hashPassword } from "../../modules/auth/domain/password";

// Migrations do acesso do aluno (ALU-04, ALU-06, ALU-12): a flag de troca
// obrigatoria de senha e o vinculo unico entre aluno e conta de acesso.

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
});
