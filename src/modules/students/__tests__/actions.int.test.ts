import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { students } from "../../../db/schema";
import { clearTables, createStudents } from "../../../test/fixtures";
import {
  authTestState,
  nextHeadersMock,
  resetAuthTestState,
} from "../../../test/auth";
import { PostgresTestInstance, startPostgres } from "../../../test/postgres";
import {
  createStudentAction,
  setStudentStatusAction,
  updateStudentAction,
} from "../actions";

vi.mock("next/headers", () => nextHeadersMock());

describe("student actions", () => {
  let pg: PostgresTestInstance;

  beforeAll(async () => {
    pg = await startPostgres();
    process.env.DATABASE_URL = pg.container.getConnectionUri();
    vi.resetModules();
  }, 180_000);

  beforeEach(async () => {
    await clearTables(pg.db);
    resetAuthTestState();
    authTestState.jar.clear();
  });

  afterAll(async () => {
    const { db } = await import("../../../db");
    await db.$client.end();
    delete process.env.DATABASE_URL;
    await pg.pool.end();
    await pg.container.stop();
  });

  it("refuses create, update and status without an admin session", async () => {
    const [studentId] = await createStudents(pg.db, 1);
    const [original] = await pg.db.select().from(students);
    const input = {
      name: "Maria Avulsa",
      phone: "11999990000",
      email: "maria.avulsa@teste.com",
      birthDate: "1990-05-10",
      status: "EXPERIMENTAL" as const,
    };

    const createError = await createStudentAction(input).then(
      () => null,
      (reason: unknown) => reason,
    );
    const updateError = await updateStudentAction({
      ...input,
      studentId,
      name: "Nome Editado",
    }).then(
      () => null,
      (reason: unknown) => reason,
    );
    const statusError = await setStudentStatusAction({
      studentId,
      status: "INATIVO",
    }).then(
      () => null,
      (reason: unknown) => reason,
    );

    for (const error of [createError, updateError, statusError]) {
      expect(error).toBeInstanceOf(Error);
      expect((error as { digest?: string }).digest ?? "").toContain("/login");
    }

    const stored = await pg.db.select().from(students);
    expect(stored).toHaveLength(1);
    expect(stored[0].id).toBe(studentId);
    expect(stored[0].name).toBe(original.name);
    expect(stored[0].email).toBe(original.email);
    expect(stored[0].status).toBe("ATIVO");
  });
});
