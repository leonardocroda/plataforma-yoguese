import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const calendarMock = vi.hoisted(() => ({
  getStudentCalendarAgenda: vi.fn(),
}));

const sessionMock = vi.hoisted(() => ({
  requireStudentPageActor: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  usePathname: () => "/aluno/calendario",
  redirect: vi.fn(),
}));
vi.mock("../../db", () => ({ db: {} }));
vi.mock("../../modules/student-area/actions", () => ({
  notifyFixedAbsenceAction: vi.fn(),
  cancelMakeupAction: vi.fn(),
  bookMakeupAction: vi.fn(),
}));
vi.mock("../../modules/student-area/services/session", () => sessionMock);
vi.mock("../../modules/student-area/services/calendar", () => calendarMock);
vi.mock("../../modules/classes/domain/occurrences", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("../../modules/classes/domain/occurrences")
    >();
  return { ...actual, todayInStudio: () => "2026-12-25" };
});

import StudentCalendarPage from "../(aluno)/aluno/calendario/page";
import type {
  StudentCalendarDay,
  StudentCalendarOccurrence,
  StudentCalendarWindow,
} from "../../modules/student-area/domain/calendar";

// ALUV-11 a ALUV-16, ALUV-22, ALUV-28, ALUV-44, ALUV-45, ALUV-52, ALUV-57:
// a rota resolve view/data com fallback seguro para Semana de hoje, le somente
// a agenda do aluno da sessao, entrega dias sanitizados a moldura e preserva
// view/data no retry sem expor erro interno.

const actor = {
  userId: "user-1",
  studentId: "student-1",
  name: "Aluno",
  email: "aluno@example.com",
};

const BASE_TODAY = "2026-12-25";
const DAY_WINDOW: StudentCalendarWindow = {
  view: "dia",
  date: "2026-12-24",
  from: "2026-12-24",
  to: "2026-12-24",
};
const WEEK_WINDOW: StudentCalendarWindow = {
  view: "semana",
  date: "2026-12-24",
  from: "2026-12-21",
  to: "2026-12-27",
};
const MONTH_WINDOW: StudentCalendarWindow = {
  view: "mes",
  date: "2026-12-24",
  from: "2026-12-01",
  to: "2026-12-31",
};

const occurrenceFixture: StudentCalendarOccurrence = {
  key: "slot-1:2026-12-24",
  classSlotId: "slot-1",
  date: "2026-12-24",
  startTime: "08:00:00",
  endTime: "09:00:00",
  classTypeName: "Modalidade 1",
  capacity: 8,
  own: false,
  ownTypeLabel: null,
  status: "AGENDADA",
  statusLabel: "Agendada",
  occupancy: {
    fixedCount: 4,
    makeupCount: 0,
    experimentalCount: 0,
    singleCount: 0,
    availableSpots: 4,
    capacity: 8,
    ownType: null,
  },
  noticeState: "none",
  notice: null,
  cancelMakeupBookingId: null,
  makeupOption: null,
};

function renderAgendaDays(
  window: StudentCalendarWindow,
  occurrences: StudentCalendarOccurrence[] = [],
): StudentCalendarDay[] {
  const dates: string[] = [];
  let current = new Date(`${window.from}T12:00:00Z`);
  const end = new Date(`${window.to}T12:00:00Z`);
  while (current <= end) {
    dates.push(current.toISOString().slice(0, 10));
    current = new Date(current.getTime() + 24 * 60 * 60 * 1000);
  }
  return dates.map((date) => {
    const dayOccurrences = occurrences.filter((item) => item.date === date);
    return {
      date,
      occurrences: dayOccurrences,
      ownCount: dayOccurrences.filter((item) => item.own).length,
      eligibleOptionCount: dayOccurrences.filter(
        (item) => item.makeupOption !== null,
      ).length,
    };
  });
}

function fullStudioOccurrences(): StudentCalendarOccurrence[] {
  return Array.from({ length: 25 }, (_, index) => {
    const hour = String(6 + Math.floor(index / 4)).padStart(2, "0");
    const minute = String((index % 4) * 15).padStart(2, "0");
    return {
      ...occurrenceFixture,
      key: `slot-${String(index).padStart(2, "0")}:2026-12-24`,
      classSlotId: `slot-${String(index).padStart(2, "0")}`,
      startTime: `${hour}:${minute}:00`,
      endTime: `${hour}:${minute}:00`,
      classTypeName: `Modalidade ${index + 1}`,
    };
  });
}

function normalizar(html: string): string {
  return html.replace(/&amp;/g, "&");
}

function activeTabs(html: string): string[] {
  return [
    ...html.matchAll(
      /<a\b[^>]*aria-current="page"[^>]*>([\s\S]*?)<\/a>/g,
    ),
  ].map((match) => match[1].replace(/<[^>]*>/g, "").trim());
}

function anchorForLabel(html: string, label: string): string {
  const match = html.match(
    new RegExp(`<a\\b[^>]*aria-label="${label}"[^>]*>`),
  );
  expect(match, `link ausente: ${label}`).not.toBeNull();
  return normalizar(match![0]);
}

function todayAnchor(html: string): string {
  const match = html.match(/<a\b[^>]*href="([^"]+)"[^>]*>Hoje<\/a>/);
  expect(match, "link Hoje ausente").not.toBeNull();
  return normalizar(match![1]);
}

async function renderPage(
  params: Record<string, string | string[] | undefined> = {},
): Promise<string | null> {
  const element = await StudentCalendarPage({
    searchParams: Promise.resolve(params),
  });
  return element === null ? null : renderToStaticMarkup(element);
}

describe("student calendar page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionMock.requireStudentPageActor.mockResolvedValue(actor);
    calendarMock.getStudentCalendarAgenda.mockImplementation(
      async (_db: unknown, _studentId: string, window: StudentCalendarWindow) => ({
        window,
        days: renderAgendaDays(
          window,
          window.view === "dia" && window.date === "2026-12-24"
            ? fullStudioOccurrences()
            : [],
        ),
      }),
    );
  });

  it("resolves bare /aluno/calendario to Semana of the studio week containing today", async () => {
    const expectedWindow: StudentCalendarWindow = {
      view: "semana",
      date: BASE_TODAY,
      from: "2026-12-21",
      to: "2026-12-27",
    };

    const html = await renderPage();

    expect(html).not.toBeNull();
    expect(sessionMock.requireStudentPageActor).toHaveBeenCalledWith({});
    expect(calendarMock.getStudentCalendarAgenda).toHaveBeenCalledWith(
      {},
      actor.studentId,
      expectedWindow,
    );

    const pageHtml = html!;
    const normalized = normalizar(pageHtml);
    expect(pageHtml).toContain('data-student-page="true"');
    expect(pageHtml).toContain('data-student-calendar-frame="true"');
    expect(pageHtml).toContain('data-calendar-state="loaded"');
    expect(pageHtml).toContain('data-calendar-view="semana"');
    expect(pageHtml).toContain('data-week-grid="true"');
    expect(pageHtml).toContain('data-week-picker="true"');
    expect(pageHtml.match(/<h1\b/g) ?? []).toHaveLength(1);
    expect(pageHtml).toContain(">Meu calendário</h1>");
    expect(activeTabs(pageHtml)).toEqual(["Semana"]);

    for (const view of ["dia", "semana", "mes"]) {
      expect(normalized).toContain(
        `href="/aluno/calendario?view=${view}&data=${BASE_TODAY}"`,
      );
    }
    expect(todayAnchor(pageHtml)).toBe("/aluno/calendario?view=semana&data=2026-12-25");
    expect(anchorForLabel(pageHtml, "Período anterior")).toContain(
      'href="/aluno/calendario?view=semana&data=2026-12-18"',
    );
    expect(anchorForLabel(pageHtml, "Próximo período")).toContain(
      'href="/aluno/calendario?view=semana&data=2027-01-01"',
    );

    expect(pageHtml).toContain('method="get"');
    expect(pageHtml).toContain('action="/aluno/calendario"');
    expect(pageHtml).toContain(
      '<input type="hidden" name="view" value="semana"/>',
    );
    expect(pageHtml).toContain('aria-label="Data"');
    expect(pageHtml).toContain('type="date"');
    expect(pageHtml).toContain('name="data" value="2026-12-25"');

    expect(pageHtml).not.toContain('data-calendar-state="error"');
    expect(pageHtml).not.toContain('data-state="error"');
    expect(pageHtml).not.toContain("Tentar de novo");
    expect(pageHtml).not.toContain("Próximas aulas");
    expect(pageHtml).not.toContain("Histórico");
    expect(pageHtml).not.toContain("Reposição");
  });

  it("preserves valid view and date while linking tabs, arrows, date picker and Hoje with the current view", async () => {
    const cases: Array<{
      params: Record<string, string>;
      expectedWindow: StudentCalendarWindow;
      view: string;
      label: string;
      previous: string;
      next: string;
    }> = [
      {
        params: { view: "dia", data: "2026-12-24" },
        expectedWindow: DAY_WINDOW,
        view: "dia",
        label: "Dia",
        previous: "2026-12-23",
        next: "2026-12-25",
      },
      {
        params: { view: "semana", data: "2026-12-24" },
        expectedWindow: WEEK_WINDOW,
        view: "semana",
        label: "Semana",
        previous: "2026-12-17",
        next: "2026-12-31",
      },
      {
        params: { view: "mes", data: "2026-12-24" },
        expectedWindow: MONTH_WINDOW,
        view: "mes",
        label: "Mês",
        previous: "2026-11-24",
        next: "2027-01-24",
      },
    ];

    for (const item of cases) {
      calendarMock.getStudentCalendarAgenda.mockClear();
      const html = await renderPage(item.params);
      const pageHtml = html!;
      const normalized = normalizar(pageHtml);

      expect(calendarMock.getStudentCalendarAgenda).toHaveBeenCalledWith(
        {},
        actor.studentId,
        item.expectedWindow,
      );
      expect(pageHtml).toContain('data-calendar-state="loaded"');
      expect(pageHtml).toContain(`data-calendar-view="${item.view}"`);
      expect(activeTabs(pageHtml)).toEqual([item.label]);
      expect(pageHtml).toContain(">Meu calendário</h1>");

      for (const view of ["dia", "semana", "mes"]) {
        expect(normalized).toContain(
          `href="/aluno/calendario?view=${view}&data=2026-12-24"`,
        );
      }
      expect(todayAnchor(pageHtml)).toBe(
        `/aluno/calendario?view=${item.view}&data=${BASE_TODAY}`,
      );
      expect(anchorForLabel(pageHtml, "Período anterior")).toContain(
        `href="/aluno/calendario?view=${item.view}&data=${item.previous}"`,
      );
      expect(anchorForLabel(pageHtml, "Próximo período")).toContain(
        `href="/aluno/calendario?view=${item.view}&data=${item.next}"`,
      );
      expect(pageHtml).toContain(
        `<input type="hidden" name="view" value="${item.view}"/>`,
      );
      expect(pageHtml).toContain('name="data" value="2026-12-24"');

      expect(pageHtml).not.toContain('data-calendar-state="error"');
      expect(pageHtml).not.toContain("Tentar de novo");
    }

    calendarMock.getStudentCalendarAgenda.mockClear();
    const diaHtml = (await renderPage({ view: "dia", data: "2026-12-24" }))!;
    expect(diaHtml.match(/data-calendar-card="day"/g) ?? []).toHaveLength(25);
    expect(diaHtml).toContain("Modalidade 1");
    expect(diaHtml).toContain("Modalidade 25");
    expect(diaHtml).not.toContain("Próximas aulas");
    expect(diaHtml).not.toContain("Histórico");
    expect(diaHtml).not.toContain("Reposição");
    expect(diaHtml).not.toContain("Experimental");
    expect(diaHtml).not.toContain("Avulsa");
    expect(diaHtml).not.toContain("Repor");

    const weekHtml = (await renderPage({
      view: "semana",
      data: "2026-12-24",
    }))!;
    expect(weekHtml).toContain('data-week-grid="true"');
    expect(weekHtml).toContain('data-week-picker="true"');

    const monthHtml = (await renderPage({
      view: "mes",
      data: "2026-12-24",
    }))!;
    expect(monthHtml).toContain('data-month-grid="true"');
    expect(monthHtml).toContain('data-month-list="true"');
    expect(monthHtml).toContain("Nenhuma aula neste mês");
    expect(monthHtml).not.toContain('data-state="error"');
  });

  it("falls back safely to Semana today for invalid or malformed view/data", async () => {
    const expectedWindow: StudentCalendarWindow = {
      view: "semana",
      date: BASE_TODAY,
      from: "2026-12-21",
      to: "2026-12-27",
    };
    const invalidCases: Array<Record<string, string | string[] | undefined>> = [
      { view: "invalida", data: "2026-12-24" },
      { view: "dia", data: "2026-13-40" },
      { view: "semana", data: "2026-02-30" },
      { view: ["dia", "mes"], data: "2026-12-24" },
      { view: "mes", data: ["2026-12-24"] },
      { view: "", data: "" },
    ];

    for (const params of invalidCases) {
      calendarMock.getStudentCalendarAgenda.mockClear();
      const html = await renderPage(params);
      const pageHtml = html!;

      expect(calendarMock.getStudentCalendarAgenda).toHaveBeenCalledTimes(1);
      expect(calendarMock.getStudentCalendarAgenda).toHaveBeenCalledWith(
        {},
        actor.studentId,
        expectedWindow,
      );
      expect(pageHtml).toContain('data-calendar-state="loaded"');
      expect(pageHtml).toContain('data-calendar-view="semana"');
      expect(activeTabs(pageHtml)).toEqual(["Semana"]);
      expect(pageHtml).toContain(
        '<input type="hidden" name="view" value="semana"/>',
      );
      expect(pageHtml).toContain('name="data" value="2026-12-25"');
      expect(pageHtml).not.toContain("invalida");
      expect(pageHtml).not.toContain("2026-13-40");
      expect(pageHtml).not.toContain('data-state="error"');
      expect(pageHtml).not.toContain("Tentar de novo");
    }
  });

  it("renders the error state preserving resolved view/data retry when the service throws", async () => {
    const cases: Array<{
      params: Record<string, string>;
      expectedWindow: StudentCalendarWindow;
      view: string;
      label: string;
      date: string;
    }> = [
      {
        params: { view: "dia", data: "2026-12-24" },
        expectedWindow: DAY_WINDOW,
        view: "dia",
        label: "Dia",
        date: "2026-12-24",
      },
      {
        params: { view: "semana", data: "2026-12-24" },
        expectedWindow: WEEK_WINDOW,
        view: "semana",
        label: "Semana",
        date: "2026-12-24",
      },
      {
        params: { view: "mes", data: "2026-12-24" },
        expectedWindow: MONTH_WINDOW,
        view: "mes",
        label: "Mês",
        date: "2026-12-24",
      },
    ];

    for (const item of cases) {
      calendarMock.getStudentCalendarAgenda.mockClear();
      calendarMock.getStudentCalendarAgenda.mockRejectedValueOnce(
        new Error("secret database password stack"),
      );
      const html = await renderPage(item.params);
      const pageHtml = html!;
      const normalized = normalizar(pageHtml);

      expect(calendarMock.getStudentCalendarAgenda).toHaveBeenCalledWith(
        {},
        actor.studentId,
        item.expectedWindow,
      );
      expect(pageHtml).toContain('data-student-page="true"');
      expect(pageHtml).toContain('data-calendar-state="error"');
      expect(pageHtml).toContain('data-state="error"');
      expect(pageHtml).toContain('role="alert"');
      expect(pageHtml).toContain("Não foi possível carregar o calendário");
      expect(pageHtml).toContain(
        "A leitura da agenda falhou. Tente de novo em instantes.",
      );
      expect(normalized).toContain(
        `href="/aluno/calendario?view=${item.view}&data=${item.date}">Tentar de novo</a>`,
      );
      expect(pageHtml.match(/<h1\b/g) ?? []).toHaveLength(1);
      expect(pageHtml).toContain(">Meu calendário</h1>");
      expect(activeTabs(pageHtml)).toEqual([item.label]);
      expect(pageHtml).toContain('aria-label="Período anterior"');
      expect(pageHtml).toContain('aria-label="Próximo período"');
      expect(pageHtml).toContain('aria-label="Data"');
      expect(pageHtml).toContain('method="get"');
      expect(pageHtml).toContain('action="/aluno/calendario"');

      expect(pageHtml).not.toContain("data-calendar-view=");
      expect(pageHtml).not.toContain("data-calendar-card=");
      expect(pageHtml).not.toContain("data-week-grid=");
      expect(pageHtml).not.toContain("data-month-grid=");
      expect(pageHtml).not.toContain("Nenhuma aula neste dia");
      expect(pageHtml).not.toContain("Nenhuma aula neste mês");
      expect(pageHtml).not.toContain('data-state="empty"');
      expect(pageHtml).not.toContain("Avisar que não vou");
      expect(pageHtml).not.toContain("Cancelar aula extra");
      expect(pageHtml).not.toContain(">Agendar</button>");
      expect(pageHtml).not.toContain("<dialog");
      expect(pageHtml.match(/<form\b/g) ?? []).toHaveLength(1);
      expect(pageHtml).not.toContain("secret database password");
      expect(pageHtml).not.toContain("Error:");
      expect(pageHtml).not.toContain("stack");
    }
  });

  it("returns null without reading the calendar when no student actor exists", async () => {
    sessionMock.requireStudentPageActor.mockResolvedValueOnce(null);

    await expect(renderPage({ view: "dia", data: "2026-12-24" })).resolves.toBeNull();
    expect(calendarMock.getStudentCalendarAgenda).not.toHaveBeenCalled();
  });

  it("propagates actor guard redirects without reading the calendar", async () => {
    sessionMock.requireStudentPageActor.mockRejectedValueOnce(
      new Error("NEXT_REDIRECT:/login"),
    );

    await expect(renderPage()).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(calendarMock.getStudentCalendarAgenda).not.toHaveBeenCalled();
  });

  it("reads only the session student and never trusts a student id from search params", async () => {
    await renderPage({
      view: "dia",
      data: "2026-12-24",
      studentId: "other-student",
      student: "other-student",
    });

    expect(calendarMock.getStudentCalendarAgenda).toHaveBeenCalledTimes(1);
    expect(calendarMock.getStudentCalendarAgenda).toHaveBeenCalledWith(
      {},
      actor.studentId,
      DAY_WINDOW,
    );
  });
});

describe("student calendar page source", () => {
  it("awaits search params, resolves the window, guards the actor and discards internal errors", () => {
    const source = readFileSync(
      "src/app/(aluno)/aluno/calendario/page.tsx",
      "utf8",
    );

    expect(source).toContain("await searchParams");
    expect(source).toContain("todayInStudio");
    expect(source).toContain("resolveStudentCalendarParams");
    expect(source).toContain("singleValue(params.view)");
    expect(source).toContain("singleValue(params.data)");
    expect(source).toContain("requireStudentPageActor");
    expect(source).toContain("getStudentCalendarAgenda(db, actor.studentId, window)");
    expect(source).toContain("StudentCalendarFrame");
    expect(source).toContain("try {");
    expect(source).toContain("} catch {");
    expect(source).toContain("agenda?.window ?? window");
    expect(source).toContain("agenda?.days");

    expect(source).not.toMatch(/\bgetStudentCalendar\b/);
    expect(source).not.toContain("searchParams.student");
    expect(source).not.toContain("params.student");
    expect(source).not.toContain("console.error");
    expect(source).not.toContain("error.message");
    expect(source).not.toContain("redirect(");
    expect(source).not.toContain("StudentCalendarView");
    expect(source).not.toContain("StatePanel");
    expect(source).not.toContain("Próximas aulas");
    expect(source).not.toContain("Histórico");
  });
});
