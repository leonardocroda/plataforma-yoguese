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

const calendarServiceMock = vi.hoisted(() => ({
  getStudentCalendar: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
  usePathname: () => "/aluno/calendario",
}));
vi.mock("../../db", () => ({ db: {} }));
vi.mock("../../modules/student-area/services/session", () => sessionMock);
vi.mock("../../modules/student-area/services/calendar", () => calendarServiceMock);

import StudentCalendarPage from "../(aluno)/aluno/calendario/page";
import { StudentCalendarView } from "../(aluno)/aluno/calendario/student-calendar-view";

// ALU-81 e ALU-86: a pagina mostra proximas e historico com data, hora,
// modalidade, tipo e status na ordem do servico, e o estado vazio claro.

const upcoming = [
  {
    key: "fixed:slot-1:2026-12-23",
    date: "2026-12-23",
    startTime: "19:00:00",
    endTime: "20:00:00",
    classTypeName: "Yoga clássico",
    bookingType: "FIXED" as const,
    typeLabel: "Fixa",
    status: "AGENDADA" as const,
    statusLabel: "Agendada",
  },
];

const history = [
  {
    key: "booking:2",
    date: "2026-12-21",
    startTime: "18:00:00",
    endTime: "19:00:00",
    classTypeName: "Yoga intenso",
    bookingType: "MAKEUP" as const,
    typeLabel: "Reposição",
    status: "PRESENCA" as const,
    statusLabel: "Presença",
  },
];

describe("student calendar page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders upcoming and history with date, time, modality, type and status", () => {
    const html = renderToStaticMarkup(
      createElement(StudentCalendarView, {
        calendar: { upcoming, history },
      }),
    );

    expect(html).toContain("Próximas aulas");
    expect(html).toContain("Histórico");
    expect(html).toContain("Quarta, 19h");
    expect(html).toContain("Segunda, 21 de dezembro, 18h");
    expect(html).toContain("Yoga clássico");
    expect(html).toContain("Yoga intenso");
    expect(html).toContain("Fixa");
    expect(html).toContain("Agendada");
    expect(html).toContain("Reposição");
    expect(html).toContain("Presença");

    const upcomingStart = html.indexOf("Quarta, 19h");
    const historyStart = html.indexOf("Segunda, 21 de dezembro, 18h");
    expect(upcomingStart).toBeGreaterThan(-1);
    expect(historyStart).toBeGreaterThan(upcomingStart);
  });

  it("shows the empty calendar state", () => {
    const html = renderToStaticMarkup(
      createElement(StudentCalendarView, {
        calendar: { upcoming: [], history: [] },
      }),
    );

    expect(html).toContain('data-state="empty"');
    expect(html).toContain("Nenhuma aula no seu calendário");
    expect(html).toContain("Próximas aulas");
    expect(html).toContain("Nenhuma aula marcada para os próximos dias.");
    expect(html).toContain("Nenhuma aula passada ainda.");
  });

  it("renders the reading error with retry", async () => {
    sessionMock.requireStudentPageActor.mockResolvedValue({
      studentId: "student-1",
      name: "Student",
    });
    calendarServiceMock.getStudentCalendar.mockRejectedValue(
      new Error("database secret"),
    );

    const html = renderToStaticMarkup(await StudentCalendarPage());

    expect(html).toContain("Não foi possível carregar o calendário");
    expect(html).toContain("Tentar de novo");
    expect(html).toContain('href="/aluno/calendario"');
    expect(html).not.toContain("database secret");
  });
});
