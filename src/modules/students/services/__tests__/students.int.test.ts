import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import {
  credits,
  fixedEnrollments,
  plans,
  students,
} from "../../../../db/schema";
import {
  clearTables,
  createStudents,
  createTestClass,
  grantTestCredit,
} from "../../../../test/fixtures";
import { PostgresTestInstance, startPostgres } from "../../../../test/postgres";
import { addDays, nextOccurrence, todayInStudio } from "../../../classes/domain/occurrences";
import { createBooking } from "../../../bookings/services/bookings";
import {
  createEnrollment,
  endEnrollment,
} from "../enrollments";
import {
  createStudent,
  getStudentProfile,
  listActiveStudents,
  listBookableStudents,
  listCreditStudents,
  listStudents,
  setStudentStatus,
  updateStudent,
  type StudentInput,
} from "../students";

// STUD-01 a STUD-05, STUD-08, PLAN-05: cadastro completo, e-mail unico e o
// perfil agregado do detalhe, contra o Postgres do Testcontainers.

describe("students services", () => {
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

  async function createTestPlan(
    overrides: Partial<{
      name: string;
      price: string;
      status: "ATIVO" | "INATIVO";
      weeklyFrequency: number;
    }> = {},
  ): Promise<{ id: string; name: string; status: string }> {
    const [plan] = await pg.db
      .insert(plans)
      .values({
        name: overrides.name ?? `Plano ${Math.random().toString(16).slice(2, 8)}`,
        price: overrides.price ?? "150.00",
        weeklyFrequency: overrides.weeklyFrequency ?? 2,
        status: overrides.status ?? "ATIVO",
      })
      .returning();
    return plan;
  }

  function studentInput(
    overrides: Partial<StudentInput> = {},
  ): StudentInput {
    const suffix = Math.random().toString(16).slice(2, 8);
    return {
      name: "Maria Silva",
      phone: "11999990000",
      email: `maria-${suffix}@teste.com`,
      birthDate: "1990-05-10",
      status: "EXPERIMENTAL",
      ...overrides,
    };
  }

  it("cria aluna com todos os campos do cadastro (STUD-01)", async () => {
    const plan = await createTestPlan();
    const created = await createStudent(pg.db, {
      name: "Maria Silva",
      phone: "11999990000",
      email: "maria@teste.com",
      birthDate: "1990-05-10",
      enrollmentDate: "2026-01-15",
      planId: plan.id,
      status: "ATIVO",
      notes: "Prefere o turno da manha",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const [stored] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, created.value.id));
    expect(stored.name).toBe("Maria Silva");
    expect(stored.phone).toBe("11999990000");
    expect(stored.email).toBe("maria@teste.com");
    expect(stored.birthDate).toBe("1990-05-10");
    expect(stored.enrollmentDate).toBe("2026-01-15");
    expect(stored.planId).toBe(plan.id);
    expect(stored.status).toBe("ATIVO");
    expect(stored.notes).toBe("Prefere o turno da manha");
  });

  it("recusa cadastro sem campo obrigatorio com erro do campo (STUD-02)", async () => {
    const missingName = await createStudent(pg.db, studentInput({ name: "  " }));
    expect(missingName.ok).toBe(false);
    if (!missingName.ok) expect(missingName.field).toBe("name");

    const missingPhone = await createStudent(pg.db, studentInput({ phone: "" }));
    expect(missingPhone.ok).toBe(false);
    if (!missingPhone.ok) expect(missingPhone.field).toBe("phone");

    const missingEmail = await createStudent(pg.db, studentInput({ email: "" }));
    expect(missingEmail.ok).toBe(false);
    if (!missingEmail.ok) expect(missingEmail.field).toBe("email");

    const missingBirth = await createStudent(
      pg.db,
      studentInput({ birthDate: "31/12/1990" }),
    );
    expect(missingBirth.ok).toBe(false);
    if (!missingBirth.ok) expect(missingBirth.field).toBe("birthDate");

    const activeWithoutPlan = await createStudent(
      pg.db,
      studentInput({ status: "ATIVO", planId: null }),
    );
    expect(activeWithoutPlan.ok).toBe(false);
    if (!activeWithoutPlan.ok) expect(activeWithoutPlan.field).toBe("planId");

    const rows = await pg.db.select().from(students);
    expect(rows).toHaveLength(0);
  });

  it("aceita os 4 status do PRD no cadastro (STUD-03)", async () => {
    for (const status of [
      "EXPERIMENTAL",
      "AGUARDANDO_MATRICULA",
      "INATIVO",
    ] as const) {
      const created = await createStudent(pg.db, studentInput({ status }));
      expect(created.ok).toBe(true);
      if (!created.ok) return;
      expect(created.value.status).toBe(status);
    }

    // ATIVO so entra com plano
    const plan = await createTestPlan();
    const active = await createStudent(
      pg.db,
      studentInput({ status: "ATIVO", planId: plan.id }),
    );
    expect(active.ok).toBe(true);
    if (!active.ok) return;
    expect(active.value.status).toBe("ATIVO");
  });

  it("recusa e-mail duplicado com erro proprio (STUD-04)", async () => {
    const first = await createStudent(
      pg.db,
      studentInput({ email: "maria@teste.com" }),
    );
    expect(first.ok).toBe(true);

    const duplicate = await createStudent(
      pg.db,
      studentInput({ email: "maria@teste.com", name: "Outra Maria" }),
    );
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) {
      expect(duplicate.field).toBe("email");
      expect(duplicate.error).toContain("cadastrado");
    }

    const rows = await pg.db.select().from(students);
    expect(rows).toHaveLength(1);
  });

  it("e-mail igual diferindo so em maiusculas e duplicado (STUD-10)", async () => {
    const first = await createStudent(
      pg.db,
      studentInput({ email: "maria@teste.com" }),
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    // Cadastro: maiusculas nao criam uma segunda aluna
    const duplicate = await createStudent(
      pg.db,
      studentInput({ email: "MARIA@TESTE.COM", name: "Outra Maria" }),
    );
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) {
      expect(duplicate.field).toBe("email");
      expect(duplicate.error).toContain("cadastrado");
    }

    // Edicao de OUTRA aluna para o mesmo e-mail em outra caixa: recusa
    const other = await createStudent(
      pg.db,
      studentInput({ email: "joana@teste.com", name: "Joana" }),
    );
    expect(other.ok).toBe(true);
    if (!other.ok) return;
    const editDuplicate = await updateStudent(pg.db, {
      studentId: other.value.id,
      ...studentInput({ email: "Maria@Teste.com", name: "Joana" }),
    });
    expect(editDuplicate.ok).toBe(false);
    if (!editDuplicate.ok) {
      expect(editDuplicate.field).toBe("email");
    }

    // O e-mail gravado fica normalizado em minusculas
    const rows = await pg.db.select().from(students);
    expect(rows.some((row) => row.email === "MARIA@TESTE.COM")).toBe(false);
  });

  it("plano inexistente e recusado com erro do campo, sem estourar FK (STUD-11)", async () => {
    const missingPlanId = crypto.randomUUID();

    const created = await createStudent(
      pg.db,
      studentInput({ planId: missingPlanId, status: "ATIVO" }),
    );
    expect(created.ok).toBe(false);
    if (created.ok) return;
    expect(created.field).toBe("planId");
    expect(created.error).toContain("plano nao encontrado");

    const first = await createStudent(pg.db, studentInput());
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const edited = await updateStudent(pg.db, {
      studentId: first.value.id,
      ...studentInput({ planId: missingPlanId }),
    });
    expect(edited.ok).toBe(false);
    if (edited.ok) return;
    expect(edited.field).toBe("planId");
    expect(edited.error).toContain("plano nao encontrado");

    const rows = await pg.db.select().from(students);
    expect(rows).toHaveLength(1);
  });

  it("edita a aluna e a mudanca aparece na listagem (STUD-05)", async () => {
    const plan = await createTestPlan({ name: "Mensal 2x" });
    const created = await createStudent(pg.db, studentInput());
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const updated = await updateStudent(pg.db, {
      studentId: created.value.id,
      name: "Maria Silva Souza",
      phone: "11888887777",
      email: "maria.souza@teste.com",
      birthDate: "1990-05-10",
      status: "ATIVO",
      planId: plan.id,
      notes: null,
    });
    expect(updated.ok).toBe(true);
    if (!updated.ok) return;

    const listed = await listStudents(pg.db);
    expect(listed).toHaveLength(1);
    expect(listed[0].name).toBe("Maria Silva Souza");
    expect(listed[0].email).toBe("maria.souza@teste.com");
    expect(listed[0].status).toBe("ATIVO");
    expect(listed[0].planName).toBe("Mensal 2x");
  });

  it("edita mantendo o proprio e-mail e recusa o de outra aluna (STUD-04)", async () => {
    const created = await createStudent(
      pg.db,
      studentInput({ email: "maria@teste.com" }),
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const other = await createStudent(
      pg.db,
      studentInput({ email: "outra@teste.com" }),
    );
    expect(other.ok).toBe(true);
    if (!other.ok) return;

    const kept = await updateStudent(pg.db, {
      studentId: created.value.id,
      ...studentInput({ email: "maria@teste.com", name: "Maria Editada" }),
    });
    expect(kept.ok).toBe(true);

    const stolen = await updateStudent(pg.db, {
      studentId: created.value.id,
      ...studentInput({ email: "outra@teste.com", name: "Maria Editada" }),
    });
    expect(stolen.ok).toBe(false);
    if (!stolen.ok) expect(stolen.field).toBe("email");
  });

  it("setStudentStatus inativa e reativa sem tocar nas matriculas", async () => {
    const plan = await createTestPlan();
    const created = await createStudent(
      pg.db,
      studentInput({ planId: plan.id }),
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const deactivated = await setStudentStatus(pg.db, {
      studentId: created.value.id,
      status: "INATIVO",
    });
    expect(deactivated.ok).toBe(true);
    if (!deactivated.ok) return;
    expect(deactivated.value.status).toBe("INATIVO");

    const reactivated = await setStudentStatus(pg.db, {
      studentId: created.value.id,
      status: "ATIVO",
    });
    expect(reactivated.ok).toBe(true);
    if (!reactivated.ok) return;
    expect(reactivated.value.status).toBe("ATIVO");
  });

  it("reativar aluna sem plano e recusado e com plano funciona (STUD-09)", async () => {
    // A aluna fixture nasce sem plano quando o teste pede `plan: false`:
    // reativar recusa com erro do campo
    const [created] = await createStudents(pg.db, 1, { plan: false });
    expect(created).toBeTruthy();
    if (!created) return;
    const refused = await setStudentStatus(pg.db, {
      studentId: created,
      status: "ATIVO",
    });
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.field).toBe("planId");
    expect(refused.error).toContain("plano obrigatorio");

    // Vinculando um plano, a reativacao funciona
    const plan = await createTestPlan();
    await pg.db
      .update(students)
      .set({ planId: plan.id })
      .where(eq(students.id, created));
    const reactivated = await setStudentStatus(pg.db, {
      studentId: created,
      status: "ATIVO",
    });
    expect(reactivated.ok).toBe(true);
    if (!reactivated.ok) return;
    expect(reactivated.value.status).toBe("ATIVO");
  });

  it("listagem traz o nome do plano de cada aluna", async () => {
    const plan = await createTestPlan({ name: "Mensal 3x" });
    await createStudent(
      pg.db,
      studentInput({ status: "ATIVO", planId: plan.id }),
    );
    await createStudent(pg.db, studentInput({ email: "sem-plano@teste.com" }));

    const listed = await listStudents(pg.db);
    expect(listed).toHaveLength(2);
    const withPlan = listed.find((student) => student.planId === plan.id);
    expect(withPlan?.planName).toBe("Mensal 3x");
    expect(withPlan?.planStatus).toBe("ATIVO");
    const withoutPlan = listed.find((student) => student.planId === null);
    expect(withoutPlan?.planName).toBeNull();
  });

  it("filtra por nome ou telefone, combina filtros e ordena por status na consulta", async () => {
    const activePlan = await createTestPlan({ name: "Mensal ativo" });
    const otherPlan = await createTestPlan({ name: "Mensal outro" });
    const inactivePlan = await createTestPlan({
      name: "Mensal inativo",
      status: "INATIVO",
    });

    const fixtures = [
      studentInput({
        name: "Zuleica Ativa",
        phone: "11911111111",
        status: "ATIVO",
        planId: activePlan.id,
      }),
      studentInput({
        name: "Bruno Pendente",
        status: "AGUARDANDO_MATRICULA",
        planId: activePlan.id,
      }),
      studentInput({
        name: "Carla Experimental",
        status: "EXPERIMENTAL",
        planId: inactivePlan.id,
      }),
      studentInput({ name: "Ana Inativa", status: "INATIVO" }),
      studentInput({
        name: "Ana Ativa",
        phone: "+55 (11) 98765-4321",
        email: "ana.ativa@yoguese.com",
        status: "ATIVO",
        planId: activePlan.id,
      }),
      studentInput({
        name: "Beatriz Ativa",
        status: "ATIVO",
        planId: otherPlan.id,
      }),
      studentInput({
        name: "Alberto Pendente",
        status: "AGUARDANDO_MATRICULA",
      }),
    ];
    for (const fixture of fixtures) {
      const created = await createStudent(pg.db, fixture);
      expect(created.ok).toBe(true);
    }

    const byName = await listStudents(pg.db, { search: "  aNa aTiVa  " });
    expect(byName.map((row) => row.name)).toEqual(["Ana Ativa"]);
    expect(byName[0]?.planName).toBe("Mensal ativo");
    expect(byName[0]?.status).toBe("ATIVO");

    const byPhone = await listStudents(pg.db, {
      search: "(11) 98765-4321",
    });
    expect(byPhone.map((row) => row.name)).toEqual(["Ana Ativa"]);

    const byEmailFallback = await listStudents(pg.db, {
      search: "ANA.ATIVA@yoguese.com",
    });
    expect(byEmailFallback.map((row) => row.name)).toEqual(["Ana Ativa"]);

    const combined = await listStudents(pg.db, {
      status: "ATIVO",
      planId: activePlan.id,
    });
    expect(combined.map((row) => row.name)).toEqual([
      "Ana Ativa",
      "Zuleica Ativa",
    ]);

    const ordered = await listStudents(pg.db, {});
    expect(ordered.map((row) => row.name)).toEqual([
      "Ana Ativa",
      "Beatriz Ativa",
      "Zuleica Ativa",
      "Alberto Pendente",
      "Bruno Pendente",
      "Carla Experimental",
      "Ana Inativa",
    ]);
    expect(ordered.find((row) => row.name === "Carla Experimental")?.planStatus)
      .toBe("INATIVO");
  });

  it("mantem a consulta sem argumentos na ordem alfabetica usada pela Agenda", async () => {
    const plan = await createTestPlan();
    for (const fixture of [
      studentInput({
        name: "Zuleica Ativa",
        status: "ATIVO",
        planId: plan.id,
      }),
      studentInput({
        name: "Ana Pendente",
        status: "AGUARDANDO_MATRICULA",
      }),
    ]) {
      const created = await createStudent(pg.db, fixture);
      expect(created.ok).toBe(true);
    }

    const listed = await listStudents(pg.db);
    expect(listed.map((row) => row.name)).toEqual([
      "Ana Pendente",
      "Zuleica Ativa",
    ]);
    expect(listed.map((row) => row.status)).toEqual([
      "AGUARDANDO_MATRICULA",
      "ATIVO",
    ]);
  });

  it("perfil agrega fixos, creditos e historico (STUD-08)", async () => {
    const plan = await createTestPlan();
    const created = await createStudent(
      pg.db,
      studentInput({ status: "ATIVO", planId: plan.id }),
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const studentId = created.value.id;

    const { slotId } = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const date = nextOccurrence({ weekday: 3 }, todayInStudio(new Date()));
    const enrollment = await createEnrollment(pg.db, {
      studentId,
      classSlotId: slotId,
      startDate: date,
    });
    expect(enrollment.ok).toBe(true);

    await grantTestCredit(pg.db, studentId);

    // Historico em outra turma: fixo na propria ocorrencia e recusado (RES-17)
    const { slotId: bookingSlotId } = await createTestClass(pg.db, {
      weekday: 4,
      capacity: 8,
    });
    const bookingDate = nextOccurrence({ weekday: 4 }, todayInStudio(new Date()));
    const booking = await createBooking(pg.db, {
      studentId,
      classSlotId: bookingSlotId,
      date: bookingDate,
      type: "EXPERIMENTAL",
    });
    expect(booking.ok).toBe(true);

    const profile = await getStudentProfile(pg.db, studentId);
    expect(profile.ok).toBe(true);
    if (!profile.ok) return;

    expect(profile.value.student.id).toBe(studentId);
    expect(profile.value.plan?.id).toBe(plan.id);
    expect(profile.value.fixedEnrollments).toHaveLength(1);
    expect(profile.value.fixedEnrollments[0].classSlotId).toBe(slotId);
    expect(profile.value.credits).toHaveLength(1);
    expect(profile.value.credits[0].status).toBe("DISPONIVEL");
    expect(profile.value.credits[0].expiresAt.getTime()).toBeGreaterThan(
      Date.now(),
    );
    expect(profile.value.bookings).toHaveLength(1);
    expect(profile.value.bookings[0].bookingType).toBe("EXPERIMENTAL");
    expect(profile.value.bookings[0].date).toBe(bookingDate);
  });

  it("perfil mostra o plano mesmo depois de inativado (PLAN-05)", async () => {
    const plan = await createTestPlan();
    const created = await createStudent(
      pg.db,
      studentInput({ status: "ATIVO", planId: plan.id }),
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    await pg.db
      .update(plans)
      .set({ status: "INATIVO" })
      .where(eq(plans.id, plan.id));

    const profile = await getStudentProfile(pg.db, created.value.id);
    expect(profile.ok).toBe(true);
    if (!profile.ok) return;
    expect(profile.value.plan?.id).toBe(plan.id);
    expect(profile.value.plan?.status).toBe("INATIVO");
  });

  it("perfil lista so os creditos disponiveis", async () => {
    const created = await createStudent(pg.db, studentInput());
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const creditId = await grantTestCredit(pg.db, created.value.id);
    await pg.db
      .update(credits)
      .set({ status: "CANCELADO" })
      .where(eq(credits.id, creditId));
    await grantTestCredit(pg.db, created.value.id);

    const profile = await getStudentProfile(pg.db, created.value.id);
    expect(profile.ok).toBe(true);
    if (!profile.ok) return;
    expect(profile.value.credits).toHaveLength(1);
    expect(profile.value.credits[0].status).toBe("DISPONIVEL");
  });

  it("perfil de aluna inexistente e recusado", async () => {
    const profile = await getStudentProfile(pg.db, "00000000-0000-0000-0000-000000000000");
    expect(profile.ok).toBe(false);
    if (!profile.ok) expect(profile.error).toContain("nao encontrada");
  });

  it("recusa plano com frequencia menor que os vinculos fixos ativos (PLIM-05)", async () => {
    const planFreq2 = await createTestPlan({ name: "Mensal 2x" });
    const planFreq1 = await createTestPlan({
      name: "Mensal 1x",
      weeklyFrequency: 1,
    });
    const created = await createStudent(
      pg.db,
      studentInput({ status: "ATIVO", planId: planFreq2.id }),
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    // Fixa em duas turmas (dentro do limite do plano atual)
    const monday = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const friday = await createTestClass(pg.db, { weekday: 5, capacity: 8 });
    const first = await createEnrollment(pg.db, {
      studentId: created.value.id,
      classSlotId: monday.slotId,
      startDate: nextOccurrence({ weekday: 3 }, todayInStudio(new Date())),
    });
    expect(first.ok).toBe(true);
    const second = await createEnrollment(pg.db, {
      studentId: created.value.id,
      classSlotId: friday.slotId,
      startDate: nextOccurrence({ weekday: 5 }, todayInStudio(new Date())),
    });
    expect(second.ok).toBe(true);

    // PLIM-05: trocar para um plano de 1x recusa nomeando contagem e limite
    const edited = await updateStudent(pg.db, {
      studentId: created.value.id,
      ...studentInput({ planId: planFreq1.id }),
    });
    expect(edited.ok).toBe(false);
    if (!edited.ok) {
      expect(edited.field).toBe("planId");
      expect(edited.error).toContain("1x/semana");
      expect(edited.error).toContain("ja esta fixa em 2 turmas");
    }

    // A aluna segue com o plano e os vinculos originais
    const [row] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, created.value.id));
    expect(row?.planId).toBe(planFreq2.id);
  });

  it("recusa remover o plano de aluna com vinculos fixos ativos (PLIM-06)", async () => {
    const plan = await createTestPlan();
    const created = await createStudent(
      pg.db,
      studentInput({ status: "ATIVO", planId: plan.id }),
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const monday = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const enrollment = await createEnrollment(pg.db, {
      studentId: created.value.id,
      classSlotId: monday.slotId,
      startDate: nextOccurrence({ weekday: 3 }, todayInStudio(new Date())),
    });
    expect(enrollment.ok).toBe(true);

    const edited = await updateStudent(pg.db, {
      studentId: created.value.id,
      ...studentInput({ planId: null }),
    });
    expect(edited.ok).toBe(false);
    if (!edited.ok) {
      expect(edited.field).toBe("planId");
      expect(edited.error).toContain("precisa de plano");
    }
  });

  it("edita o plano livremente sem vinculos fixos ativos (PLIM-07)", async () => {
    const planFreq2 = await createTestPlan({ name: "Mensal 2x" });
    const planFreq1 = await createTestPlan({
      name: "Mensal 1x",
      weeklyFrequency: 1,
    });
    const created = await createStudent(
      pg.db,
      studentInput({ status: "ATIVO", planId: planFreq2.id }),
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const monday = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const enrollment = await createEnrollment(pg.db, {
      studentId: created.value.id,
      classSlotId: monday.slotId,
      startDate: nextOccurrence({ weekday: 3 }, todayInStudio(new Date())),
    });
    expect(enrollment.ok).toBe(true);

    // Encerrado o vinculo, baixar e depois limpar o plano passa
    const ended = await endEnrollment(pg.db, enrollment.ok ? enrollment.value.id : "");
    expect(ended.ok).toBe(true);

    const lowered = await updateStudent(pg.db, {
      studentId: created.value.id,
      ...studentInput({ planId: planFreq1.id }),
    });
    expect(lowered.ok).toBe(true);

    const cleared = await updateStudent(pg.db, {
      studentId: created.value.id,
      ...studentInput({ planId: null }),
    });
    expect(cleared.ok).toBe(true);
  });

  it("perfil deixa de listar o fixo encerrado no proprio dia (FIX-06)", async () => {
    const plan = await createTestPlan();
    const created = await createStudent(
      pg.db,
      studentInput({ status: "ATIVO", planId: plan.id }),
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const today = todayInStudio(new Date());
    const monday = await createTestClass(pg.db, { weekday: 3, capacity: 8 });
    const endedToday = await createEnrollment(pg.db, {
      studentId: created.value.id,
      classSlotId: monday.slotId,
      startDate: today,
    });
    expect(endedToday.ok).toBe(true);
    const wednesday = await createTestClass(pg.db, { weekday: 4, capacity: 8 });
    const endsTomorrow = await createEnrollment(pg.db, {
      studentId: created.value.id,
      classSlotId: wednesday.slotId,
      startDate: today,
    });
    expect(endsTomorrow.ok).toBe(true);

    // Um encerrado hoje (deixa de contar no proprio dia, RES-23, FIX-06) e
    // outro encerrado amanha (ainda ativo ate la, FIX-07)
    const ended = await endEnrollment(
      pg.db,
      endedToday.ok ? endedToday.value.id : "",
      { date: today },
    );
    expect(ended.ok).toBe(true);
    const scheduled = await endEnrollment(
      pg.db,
      endsTomorrow.ok ? endsTomorrow.value.id : "",
      { date: addDays(today, 1) },
    );
    expect(scheduled.ok).toBe(true);

    const profile = await getStudentProfile(pg.db, created.value.id);
    expect(profile.ok).toBe(true);
    if (!profile.ok) return;
    expect(profile.value.fixedEnrollments).toHaveLength(1);
    expect(profile.value.fixedEnrollments[0].classSlotId).toBe(wednesday.slotId);
  });

  it("creates an AVULSO with null birth date and no plan", async () => {
    const created = await createStudent(
      pg.db,
      studentInput({
        status: "AVULSO",
        birthDate: "",
        planId: null,
      }),
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.value.status).toBe("AVULSO");
    expect(created.value.birthDate).toBeNull();
    expect(created.value.planId).toBeNull();

    const updated = await updateStudent(pg.db, {
      studentId: created.value.id,
      ...studentInput({
        email: created.value.email,
        status: "AVULSO",
        birthDate: null,
        planId: null,
      }),
    });
    expect(updated.ok).toBe(true);
    if (!updated.ok) return;

    const [stored] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, created.value.id));
    expect(stored.status).toBe("AVULSO");
    expect(stored.birthDate).toBeNull();
    expect(stored.planId).toBeNull();
  });

  it("rejects a duplicate email for an AVULSO", async () => {
    const first = await createStudent(
      pg.db,
      studentInput({
        email: "avulsa@teste.com",
        status: "AVULSO",
        birthDate: null,
      }),
    );
    expect(first.ok).toBe(true);

    const duplicate = await createStudent(
      pg.db,
      studentInput({
        email: "AVULSA@TESTE.COM",
        status: "AVULSO",
        birthDate: null,
      }),
    );
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) {
      expect(duplicate.field).toBe("email");
      expect(duplicate.error).toContain("ja cadastrado");
    }
    expect(await pg.db.select().from(students)).toHaveLength(1);
  });

  it("refuses a fixed enrollment for an AVULSO", async () => {
    const created = await createStudent(
      pg.db,
      studentInput({ status: "AVULSO", birthDate: null }),
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const { slotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
    });

    const enrollment = await createEnrollment(pg.db, {
      studentId: created.value.id,
      classSlotId: slotId,
      startDate: nextOccurrence({ weekday: 3 }, todayInStudio(new Date())),
    });

    expect(enrollment.ok).toBe(false);
    if (!enrollment.ok) expect(enrollment.field).toBe("planId");
    expect(await pg.db.select().from(fixedEnrollments)).toHaveLength(0);
  });

  it("refuses to activate without birth date or plan", async () => {
    const plan = await createTestPlan();
    const withoutPlan = await createStudent(
      pg.db,
      studentInput({ status: "AVULSO", birthDate: "1990-05-10" }),
    );
    const withoutBirthDate = await createStudent(
      pg.db,
      studentInput({ status: "AVULSO", birthDate: null }),
    );
    expect(withoutPlan.ok).toBe(true);
    expect(withoutBirthDate.ok).toBe(true);
    if (!withoutPlan.ok || !withoutBirthDate.ok) return;
    await pg.db
      .update(students)
      .set({ planId: plan.id })
      .where(eq(students.id, withoutBirthDate.value.id));

    const missingPlan = await setStudentStatus(pg.db, {
      studentId: withoutPlan.value.id,
      status: "ATIVO",
    });
    const missingBirthDate = await setStudentStatus(pg.db, {
      studentId: withoutBirthDate.value.id,
      status: "ATIVO",
    });

    expect(missingPlan.ok).toBe(false);
    if (!missingPlan.ok) expect(missingPlan.field).toBe("planId");
    expect(missingBirthDate.ok).toBe(false);
    if (!missingBirthDate.ok) {
      expect(missingBirthDate.field).toBe("birthDate");
    }
    const stored = await pg.db.select().from(students);
    expect(stored.map((row) => row.status)).toEqual(["AVULSO", "AVULSO"]);
  });

  it("refuses AVULSO with a plan or an active fixed enrollment", async () => {
    const plan = await createTestPlan();
    const created = await createStudent(
      pg.db,
      studentInput({ status: "ATIVO", planId: plan.id }),
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const withPlan = await setStudentStatus(pg.db, {
      studentId: created.value.id,
      status: "AVULSO",
    });
    expect(withPlan.ok).toBe(false);
    if (!withPlan.ok) expect(withPlan.field).toBe("planId");

    const { slotId } = await createTestClass(pg.db, {
      weekday: 3,
      capacity: 8,
    });
    const enrollment = await createEnrollment(pg.db, {
      studentId: created.value.id,
      classSlotId: slotId,
      startDate: nextOccurrence({ weekday: 3 }, todayInStudio(new Date())),
    });
    expect(enrollment.ok).toBe(true);
    await pg.db
      .update(students)
      .set({ planId: null })
      .where(eq(students.id, created.value.id));

    const withFixedEnrollment = await setStudentStatus(pg.db, {
      studentId: created.value.id,
      status: "AVULSO",
    });
    expect(withFixedEnrollment.ok).toBe(false);
    if (!withFixedEnrollment.ok) {
      expect(withFixedEnrollment.field).toBe("status");
    }
    const [stored] = await pg.db
      .select()
      .from(students)
      .where(eq(students.id, created.value.id));
    expect(stored.status).toBe("ATIVO");
  });

  it("lists AVULSO as bookable and keeps it out of the fixed list", async () => {
    const plan = await createTestPlan();
    const active = await createStudent(
      pg.db,
      studentInput({ name: "Active", status: "ATIVO", planId: plan.id }),
    );
    const avulso = await createStudent(
      pg.db,
      studentInput({ name: "Avulso", status: "AVULSO", birthDate: null }),
    );
    const experimental = await createStudent(
      pg.db,
      studentInput({ name: "Experimental", status: "EXPERIMENTAL" }),
    );
    expect(active.ok && avulso.ok && experimental.ok).toBe(true);
    if (!active.ok || !avulso.ok || !experimental.ok) return;

    const bookable = await listBookableStudents(pg.db);
    const fixed = await listActiveStudents(pg.db);

    expect(bookable.map((row) => row.id)).toEqual([
      active.value.id,
      avulso.value.id,
      experimental.value.id,
    ]);
    expect(bookable.map((row) => row.status)).toEqual([
      "ATIVO",
      "AVULSO",
      "EXPERIMENTAL",
    ]);
    expect(fixed.map((row) => row.id)).toEqual([active.value.id]);
  });

  it("orders AVULSO after ATIVO in the student list", async () => {
    const plan = await createTestPlan();
    const fixtures: StudentInput[] = [
      studentInput({
        name: "Zoe Ativa",
        status: "ATIVO",
        planId: plan.id,
      }),
      studentInput({
        name: "Yara Avulsa",
        status: "AVULSO",
        birthDate: null,
      }),
      studentInput({
        name: "Xena Pendente",
        status: "AGUARDANDO_MATRICULA",
      }),
      studentInput({
        name: "Wanda Experimental",
        status: "EXPERIMENTAL",
      }),
      studentInput({ name: "Vera Inativa", status: "INATIVO" }),
    ];
    for (const fixture of fixtures) {
      expect((await createStudent(pg.db, fixture)).ok).toBe(true);
    }

    const listed = await listStudents(pg.db, {});

    expect(listed.map((row) => row.status)).toEqual([
      "ATIVO",
      "AVULSO",
      "AGUARDANDO_MATRICULA",
      "EXPERIMENTAL",
      "INATIVO",
    ]);
  });

  it("includes active and experimental students in booking and credit lists", async () => {
    const [active, experimental, waiting, inactive] = await createStudents(pg.db, 4);
    await pg.db.update(students).set({ status: "EXPERIMENTAL" }).where(eq(students.id, experimental));
    await pg.db.update(students).set({ status: "AGUARDANDO_MATRICULA" }).where(eq(students.id, waiting));
    await pg.db.update(students).set({ status: "INATIVO" }).where(eq(students.id, inactive));

    const bookable = await listBookableStudents(pg.db);
    const creditStudents = await listCreditStudents(pg.db);
    expect(bookable.map((student) => student.id)).toEqual([active, experimental]);
    expect(creditStudents.map((student) => student.id)).toEqual([active, experimental]);
    expect(bookable.map((student) => student.status)).toEqual(["ATIVO", "EXPERIMENTAL"]);
    expect(creditStudents.map((student) => student.status)).toEqual(["ATIVO", "EXPERIMENTAL"]);
  });

  it("keeps fixed enrollment student selection active only", async () => {
    const [active, experimental, waiting, inactive] = await createStudents(pg.db, 4);
    await pg.db.update(students).set({ status: "EXPERIMENTAL" }).where(eq(students.id, experimental));
    await pg.db.update(students).set({ status: "AGUARDANDO_MATRICULA" }).where(eq(students.id, waiting));
    await pg.db.update(students).set({ status: "INATIVO" }).where(eq(students.id, inactive));

    const result = await listActiveStudents(pg.db);
    expect(result.map((student) => student.id)).toEqual([active]);
    expect(result[0].status).toBe("ATIVO");
  });
});
