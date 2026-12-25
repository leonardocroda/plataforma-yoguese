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

const creditsServiceMock = vi.hoisted(() => ({
  getStudentCreditsView: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
  usePathname: () => "/aluno/creditos",
}));
vi.mock("../../db", () => ({ db: {} }));
vi.mock("../../modules/student-area/services/session", () => sessionMock);
vi.mock("../../modules/student-area/services/credits", () => creditsServiceMock);

import StudentCreditsPage from "../(aluno)/aluno/creditos/page";
import { StudentCreditsView } from "../(aluno)/aluno/creditos/student-credits-view";
import type { StudentCreditsView as StudentCreditsViewModel } from "../../modules/student-area/services/credits";

// ALU-87 a ALU-94: a tela mostra o resumo dos disponiveis e cada credito com
// status efetivo, origem, geracao, vencimento, uso e historico; aluno sem
// creditos ve estado vazio claro.

const baseCredit = {
  id: "credit-1",
  studentId: "student-1",
  sourceBookingId: null,
  sourceSessionId: null,
  generatedAt: new Date("2026-12-22T12:00:00Z"),
  expiresAt: new Date("2026-12-29T12:00:00Z"),
  persistedStatus: "DISPONIVEL" as const,
  usedBookingId: null,
  usedOccurrence: null,
  adminLabel: null,
  transactions: [],
};

function creditWith(overrides: Partial<typeof baseCredit>) {
  return { ...baseCredit, ...overrides };
}

const fullView: StudentCreditsViewModel = {
  count: 2,
  expiryHint: "Vence em 3 dias",
  canBook: true,
  credits: [
    creditWith({ id: "credit-available", status: "DISPONIVEL" }),
    creditWith({ id: "credit-used", status: "UTILIZADO" }),
  ],
};

describe("student credits page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the five effective status labels", () => {
    const view: StudentCreditsViewModel = {
      count: 1,
      expiryHint: null,
      canBook: true,
      credits: [
        creditWith({ id: "credit-1", status: "DISPONIVEL" }),
        creditWith({ id: "credit-2", status: "RESERVADO" }),
        creditWith({ id: "credit-3", status: "UTILIZADO" }),
        creditWith({ id: "credit-4", status: "VENCIDO" }),
        creditWith({ id: "credit-5", status: "CANCELADO" }),
      ],
    };

    const html = renderToStaticMarkup(createElement(StudentCreditsView, { view }));

    expect(html).toContain("Disponível");
    expect(html).toContain("Reservado");
    expect(html).toContain("Utilizado");
    expect(html).toContain("Vencido");
    expect(html).toContain("Cancelado");
    expect(html.match(/data-testid="credit-card"/g) ?? []).toHaveLength(5);
  });

  it("shows available count and earliest expiry", () => {
    const html = renderToStaticMarkup(createElement(StudentCreditsView, { view: fullView }));

    expect(html).toContain('data-testid="credits-summary"');
    expect(html).toContain('aria-label="Créditos disponíveis"');
    expect(html).toContain(">2</span>");
    expect(html).toContain("créditos disponíveis");
    expect(html).toContain("Vence em 3 dias");
  });

  it("C36 uses the shared admin header and light panel pattern", () => {
    const html = renderToStaticMarkup(createElement(StudentCreditsView, { view: fullView }));
    const headings = html.match(/<h1\b/g) ?? [];

    expect(html).toContain('data-student-page="true"');
    expect(headings).toHaveLength(1);
    expect(html).toContain(">Meus créditos</h1>");
    expect(html).toContain("Créditos de reposição, origem e histórico de uso.");
    expect(html).toContain("border border-[var(--linha)] bg-[var(--pena)]");
    expect(html).not.toContain("max-w-[760px]");
    expect(html).not.toContain("border-2 border-[var(--preto)]");
  });

  it("shows the used class date and time", () => {
    const view: StudentCreditsViewModel = {
      count: 0,
      expiryHint: null,
      canBook: false,
      credits: [
        creditWith({
          status: "UTILIZADO",
          usedBookingId: "booking-1",
          usedOccurrence: {
            date: "2026-12-23",
            startTime: "19:00:00",
            endTime: "20:00:00",
            classTypeName: "Yoga clássico",
          },
        }),
      ],
    };

    const html = renderToStaticMarkup(createElement(StudentCreditsView, { view }));

    expect(html).toContain("Usado na aula de Quarta, 23 de dezembro, às 19h");
    expect(html).toContain("Yoga clássico");
  });

  it("renders source, generation date, expiry date and transaction history", () => {
    const view: StudentCreditsViewModel = {
      count: 1,
      expiryHint: null,
      canBook: true,
      credits: [
        creditWith({
          source: "CANCELAMENTO_AULA_FIXA",
          transactions: [
            {
              id: "transaction-1",
              creditId: "credit-1",
              action: "CONCESSAO",
              previousStatus: null,
              newStatus: "DISPONIVEL",
              reason: "aviso de falta",
              adminLabel: "professora",
              adminUserId: null,
              usedBookingId: null,
              createdAt: new Date("2026-12-22T12:00:00Z"),
            },
            {
              id: "transaction-2",
              creditId: "credit-1",
              action: "RESERVA",
              previousStatus: "DISPONIVEL",
              newStatus: "RESERVADO",
              reason: "reposicao",
              adminLabel: "professora",
              adminUserId: null,
              usedBookingId: "booking-1",
              createdAt: new Date("2026-12-23T12:00:00Z"),
            },
          ],
        }),
      ],
    };

    const html = renderToStaticMarkup(createElement(StudentCreditsView, { view }));

    expect(html).toContain("Cancelamento de aula fixa");
    expect(html).toContain("Gerado em 22/12/2026");
    expect(html).toContain("válido até 29/12/2026");
    expect(html).toContain("Histórico");
    expect(html).toContain("divide-y divide-[var(--linha)]");
    expect(html).toContain("Concessão, 22/12/2026");
    expect(html).toContain("Reserva, 23/12/2026");
  });

  it("shows the credits empty state", () => {
    const view: StudentCreditsViewModel = {
      count: 0,
      expiryHint: null,
      canBook: false,
      credits: [],
    };

    const html = renderToStaticMarkup(createElement(StudentCreditsView, { view }));

    expect(html).toContain('data-state="empty"');
    expect(html).toContain('data-student-page="true"');
    expect(html).toContain("Você não tem créditos agora");
    expect(html).toContain("Faltas avisadas com 24 horas ou mais geram crédito de reposição.");
    expect(html).toContain("Meus créditos");
    expect(html).not.toContain("Tentar de novo");
    expect(html).not.toContain("data-testid=\"credits-summary\"");
  });

  it("C37 renders the reading error with retry instead of the empty state", async () => {
    sessionMock.requireStudentPageActor.mockResolvedValue({
      studentId: "student-1",
      name: "Student",
    });
    creditsServiceMock.getStudentCreditsView.mockRejectedValue(
      new Error("database secret"),
    );

    const html = renderToStaticMarkup(await StudentCreditsPage());

    expect(html).toContain('data-student-page="true"');
    expect(html).toContain(">Meus créditos</h1>");
    expect(html).toContain("Créditos de reposição, origem e histórico de uso.");
    expect(html).toContain("Não foi possível carregar os créditos");
    expect(html).toContain('data-state="error"');
    expect(html).toContain("Tentar de novo");
    expect(html).toContain('href="/aluno/creditos"');
    expect(html).not.toContain("database secret");
    expect(html).not.toContain("Você não tem créditos agora");
    expect(html).not.toContain('data-state="empty"');
    expect(html).not.toContain('data-testid="credits-summary"');
    expect(creditsServiceMock.getStudentCreditsView).toHaveBeenCalledWith({}, "student-1");
  });

  it("renders the successful credits page through the shared student page", async () => {
    sessionMock.requireStudentPageActor.mockResolvedValue({
      studentId: "student-1",
      name: "Student",
    });
    creditsServiceMock.getStudentCreditsView.mockResolvedValue(fullView);

    const html = renderToStaticMarkup(await StudentCreditsPage());

    expect(html).toContain('data-student-page="true"');
    expect(html).toContain(">Meus créditos</h1>");
    expect(html).toContain('data-testid="credits-summary"');
    expect(html).toContain(">2</span>");
    expect(html).toContain("créditos disponíveis");
    expect(html).toContain("Vence em 3 dias");
    expect(html.match(/data-testid="credit-card"/g) ?? []).toHaveLength(2);
  });
});
