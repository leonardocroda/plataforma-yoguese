import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { students, users } from "../../../../db/schema";
import { clearTables } from "../../../../test/fixtures";
import {
  PostgresTestInstance,
  startPostgres,
} from "../../../../test/postgres";
import { hashPassword } from "../../../auth/domain/password";
import { verifyCredentials } from "../../../auth/services/credentials";
import { releaseStudentAccess } from "../../../auth/services/student-access";
import {
  createStudent,
  updateStudent,
  type StudentInput,
} from "../students";

// ALU-13: editar o e-mail de um aluno com conta de acesso sincroniza o login
// na mesma transacao e recusa e-mail que pertence a outro usuario.

describe("student email sync", () => {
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

  function studentInput(
    overrides: Partial<StudentInput> = {},
  ): StudentInput {
    return {
      name: "Maria Silva",
      phone: "11999990000",
      email: "maria@teste.com",
      birthDate: "1990-05-10",
      status: "EXPERIMENTAL",
      ...overrides,
    };
  }

  async function createStudentWithAccess(email: string) {
    const created = await createStudent(pg.db, studentInput({ email }));
    expect(created.ok).toBe(true);
    if (!created.ok) throw new Error("falha ao criar aluno no teste");
    const released = await releaseStudentAccess(pg.db, {
      studentId: created.value.id,
    });
    expect(released.ok).toBe(true);
    if (!released.ok) throw new Error("falha ao liberar acesso no teste");
    return {
      studentId: created.value.id,
      student: created.value,
      temporaryPassword: released.value.temporaryPassword,
      loginEmail: released.value.loginEmail,
    };
  }

  async function storedEmails(studentId: string) {
    const [student] = await pg.db
      .select({ email: students.email, userId: students.userId })
      .from(students)
      .where(eq(students.id, studentId));
    if (!student) throw new Error("aluno nao encontrado no teste");
    if (!student.userId) {
      return { studentEmail: student.email, accountEmail: null };
    }
    const [account] = await pg.db
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, student.userId));
    return { studentEmail: student.email, accountEmail: account?.email ?? null };
  }

  it("updates the linked login email when the student email changes", async () => {
    const { studentId, temporaryPassword } = await createStudentWithAccess(
      "maria@teste.com",
    );

    const edited = await updateStudent(pg.db, {
      studentId,
      ...studentInput({ email: " Nova@Teste.com ", name: "Maria Editada" }),
    });
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;
    expect(edited.value.email).toBe("nova@teste.com");

    const emails = await storedEmails(studentId);
    expect(emails.studentEmail).toBe("nova@teste.com");
    expect(emails.accountEmail).toBe("nova@teste.com");

    // O login passa a funcionar apenas com o novo e-mail
    const newLogin = await verifyCredentials(pg.db, {
      email: "NOVA@teste.com",
      password: temporaryPassword,
    });
    expect(newLogin.ok).toBe(true);
    if (newLogin.ok) expect(newLogin.user.role).toBe("ALUNO");

    const oldLogin = await verifyCredentials(pg.db, {
      email: "maria@teste.com",
      password: temporaryPassword,
    });
    expect(oldLogin.ok).toBe(false);
  });

  it("refuses a new email that belongs to another user and keeps the old login working", async () => {
    const { studentId, temporaryPassword } = await createStudentWithAccess(
      "maria@teste.com",
    );

    // Conta ADMIN e conta ALUNO de outro aluno ocupam os respectivos e-mails
    await pg.db.insert(users).values({
      name: "Admin do Estudio",
      email: "admin@yoguese.com",
      passwordHash: hashPassword("S3nha!Segura"),
      role: "ADMIN",
    });
    const other = await createStudentWithAccess("outro@yoguese.com");

    for (const blockedEmail of ["Admin@Yoguese.com", "outro@yoguese.com"]) {
      const refused = await updateStudent(pg.db, {
        studentId,
        ...studentInput({ email: blockedEmail, name: "Maria Editada" }),
      });
      expect(refused.ok).toBe(false);
      if (!refused.ok) {
        expect(refused.field).toBe("email");
        expect(refused.error).toBeTruthy();
      }

      // Nem aluno nem login foram alterados
      const emails = await storedEmails(studentId);
      expect(emails.studentEmail).toBe("maria@teste.com");
      expect(emails.accountEmail).toBe("maria@teste.com");
      const [stored] = await pg.db
        .select()
        .from(students)
        .where(eq(students.id, studentId));
      expect(stored.name).toBe("Maria Silva");
    }

    // A conta de outro aluno permanece intacta
    expect((await storedEmails(other.studentId)).accountEmail).toBe(
      "outro@yoguese.com",
    );

    // O e-mail antigo continua autenticando e os recusados nao autenticam
    const oldLogin = await verifyCredentials(pg.db, {
      email: "maria@teste.com",
      password: temporaryPassword,
    });
    expect(oldLogin.ok).toBe(true);
    expect(
      (
        await verifyCredentials(pg.db, {
          email: "admin@yoguese.com",
          password: temporaryPassword,
        })
      ).ok,
    ).toBe(false);
    expect(
      (
        await verifyCredentials(pg.db, {
          email: "outro@yoguese.com",
          password: temporaryPassword,
        })
      ).ok,
    ).toBe(false);
  });

  it("rolls back the student email when the login update hits a concurrent conflict", async () => {
    const { studentId, temporaryPassword } = await createStudentWithAccess(
      "maria@teste.com",
    );

    // Simula a corrida: outro usuario toma o e-mail depois da checagem previa
    // e antes da transacao gravar; a violacao unica em users.email desfaz tudo.
    const racingDb = new Proxy(pg.db, {
      get(target, prop, receiver) {
        if (prop === "transaction") {
          return async (callback: Parameters<typeof target.transaction>[0]) => {
            await target.insert(users).values({
              name: "Novo aluno concorrente",
              email: "disputado@teste.com",
              passwordHash: hashPassword("S3nha!Segura"),
              role: "ALUNO",
            });
            return target.transaction(callback);
          };
        }
        const value = Reflect.get(target, prop, receiver);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });

    const refused = await updateStudent(racingDb, {
      studentId,
      ...studentInput({ email: "disputado@teste.com", name: "Maria Editada" }),
    });
    expect(refused.ok).toBe(false);
    if (!refused.ok) {
      expect(refused.field).toBe("email");
      expect(refused.error).toBeTruthy();
    }

    const emails = await storedEmails(studentId);
    expect(emails.studentEmail).toBe("maria@teste.com");
    expect(emails.accountEmail).toBe("maria@teste.com");
    const [stored] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, studentId));
    expect(stored.name).toBe("Maria Silva");

    const oldLogin = await verifyCredentials(pg.db, {
      email: "maria@teste.com",
      password: temporaryPassword,
    });
    expect(oldLogin.ok).toBe(true);
  });

  it("keeps the current behavior for a student without an access account", async () => {
    const created = await createStudent(
      pg.db,
      studentInput({ email: "sem-conta@teste.com" }),
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const edited = await updateStudent(pg.db, {
      studentId: created.value.id,
      ...studentInput({ email: "sem-conta-nova@teste.com" }),
    });
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;
    expect(edited.value.email).toBe("sem-conta-nova@teste.com");
    expect(edited.value.userId).toBeNull();
    expect(await pg.db.select().from(users)).toHaveLength(0);
  });
});
