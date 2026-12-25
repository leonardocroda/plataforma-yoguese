import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const redirectMock = vi.hoisted(() =>
  vi.fn((destination: string) => {
    throw new Error(`NEXT_REDIRECT:${destination}`);
  }),
);

const sessionMock = vi.hoisted(() => ({
  requireStudentPageActor: vi.fn(),
}));

const studentsServiceMock = vi.hoisted(() => ({
  getStudentProfile: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
  usePathname: () => "/aluno/perfil",
}));
vi.mock("../../db", () => ({ db: {} }));
vi.mock("../../modules/student-area/services/session", () => sessionMock);
vi.mock("../../modules/students/services/students", () => studentsServiceMock);

import StudentProfilePage from "../(aluno)/aluno/perfil/page";
import { StudentProfileView } from "../(aluno)/aluno/perfil/student-profile-view";

// ALU-95 a ALU-97: o perfil mostra somente os dados do proprio aluno da
// sessao, sem controles de edicao, e trata ausencias com "nao informado" ou o
// estado vazio das aulas fixas.

const fullData = {
  student: {
    name: "Ana Souza",
    phone: "(11) 99999-8888",
    email: "ana@example.com",
    birthDate: "1990-05-10",
    enrollmentDate: "2026-01-15",
  },
  plan: { name: "Mensal" },
  fixedEnrollments: [
    {
      id: "enrollment-1",
      classTypeName: "Yoga clássico",
      weekday: 1,
      startTime: "19:00:00",
      endTime: "20:00:00",
    },
  ],
};

describe("student profile page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("C38 renders only the student's own fields in the admin page and light-panel pattern", async () => {
    sessionMock.requireStudentPageActor.mockResolvedValue({
      studentId: "student-1",
      name: "Ana Souza",
    });
    studentsServiceMock.getStudentProfile.mockResolvedValue({
      ok: true,
      value: {
        student: {
          id: "student-1",
          userId: null,
          status: "ATIVO",
          planId: "plan-1",
          notes: "anotacao privada",
          healthDeclaration: "declaracao privada",
          healthDeclarationAcceptedAt: null,
          createdAt: new Date("2026-01-15T12:00:00Z"),
          updatedAt: new Date("2026-01-15T12:00:00Z"),
          ...fullData.student,
        },
        plan: {
          id: "plan-1",
          price: "250.00",
          weeklyFrequency: 2,
          description: "plano descricao privada",
          status: "ATIVO",
          createdAt: new Date("2026-01-01T12:00:00Z"),
          updatedAt: new Date("2026-01-01T12:00:00Z"),
          ...fullData.plan,
        },
        fixedEnrollments: [
          {
            ...fullData.fixedEnrollments[0],
            classSlotId: "slot-1",
            startDate: "2026-01-15",
            endDate: null,
          },
        ],
        credits: [],
        bookings: [],
      },
    });

    const html = renderToStaticMarkup(await StudentProfilePage());

    expect(html).toContain('data-student-page="true"');
    expect(html.match(/<h1\b/g) ?? []).toHaveLength(1);
    expect(html).toContain(">Meu perfil</h1>");
    expect(html).toContain("Seus dados e aulas fixas ativas.");
    expect(html).toContain("border border-[var(--linha)] bg-[var(--pena)]");
    expect(html).toContain("divide-y divide-[var(--linha)]");
    expect(html).not.toContain("max-w-[760px]");
    expect(html).toContain("Ana Souza");
    expect(html).toContain("(11) 99999-8888");
    expect(html).toContain("ana@example.com");
    expect(html).toContain("10/05/1990");
    expect(html).toContain("Mensal");
    expect(html).toContain("15/01/2026");
    expect(html).toContain("Segunda, 19h - Yoga clássico");
    expect(html).not.toContain("anotacao privada");
    expect(html).not.toContain("declaracao privada");
    expect(html).not.toContain("plano descricao privada");
    expect(studentsServiceMock.getStudentProfile).toHaveBeenCalledWith(
      {},
      "student-1",
    );
  });

  it("C39 has no editing controls or data-changing actions", () => {
    const html = renderToStaticMarkup(
      createElement(StudentProfileView, { data: fullData }),
    );

    expect(html).toContain('data-student-page="true"');
    expect(html).not.toContain("<input");
    expect(html).not.toContain("<select");
    expect(html).not.toContain("<textarea");
    expect(html).not.toContain("<form");
    expect(html).not.toContain("<button");
    expect(html).not.toContain("contenteditable");
    expect(html).not.toContain("Editar");
    expect(html).not.toContain("Salvar");
    expect(html).not.toContain("Alterar");
  });

  it("shows nao informado or the matching empty state for missing data", () => {
    const html = renderToStaticMarkup(
      createElement(StudentProfileView, {
        data: {
          student: {
            name: "Ana Souza",
            phone: "",
            email: "ana@example.com",
            birthDate: null,
            enrollmentDate: "2026-01-15",
          },
          plan: null,
          fixedEnrollments: [],
        },
      }),
    );

    expect(html).toContain("não informado");
    expect(html).toContain("Nenhuma aula fixa ativa");
    expect(html).not.toContain("undefined");
  });

  it("C40 renders the reading error with retry instead of profile data", async () => {
    sessionMock.requireStudentPageActor.mockResolvedValue({
      studentId: "student-1",
      name: "Ana Souza",
    });
    studentsServiceMock.getStudentProfile.mockRejectedValue(
      new Error("database secret"),
    );

    const html = renderToStaticMarkup(await StudentProfilePage());

    expect(html).toContain('data-student-page="true"');
    expect(html).toContain(">Meu perfil</h1>");
    expect(html).toContain("Seus dados e aulas fixas ativas.");
    expect(html).toContain("Não foi possível carregar o perfil");
    expect(html).toContain('data-state="error"');
    expect(html).toContain("Tentar de novo");
    expect(html).toContain('href="/aluno/perfil"');
    expect(html).not.toContain("database secret");
    expect(html).not.toContain("profile-data-heading");
    expect(html).not.toContain("profile-fixed-heading");
    expect(html).not.toContain("Seus dados</h2>");
    expect(html).not.toContain("Aulas fixas ativas</h2>");
    expect(html).not.toContain("Nenhuma aula fixa ativa");
  });

  it("C40 renders the same error state when the profile result is not ok", async () => {
    sessionMock.requireStudentPageActor.mockResolvedValue({
      studentId: "student-1",
      name: "Ana Souza",
    });
    studentsServiceMock.getStudentProfile.mockResolvedValue({
      ok: false,
      error: "internal database secret",
    });

    const html = renderToStaticMarkup(await StudentProfilePage());

    expect(html).toContain("Não foi possível carregar o perfil");
    expect(html).toContain('data-state="error"');
    expect(html).toContain("Tentar de novo");
    expect(html).toContain('href="/aluno/perfil"');
    expect(html).not.toContain("internal database secret");
    expect(html).not.toContain("Ana Souza");
  });
});
