import { existsSync, readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const redirectMock = vi.hoisted(() =>
  vi.fn((destination: string) => {
    const error = new Error("NEXT_REDIRECT") as Error & { digest?: string };
    error.digest = `NEXT_REDIRECT;replace;${destination};307;`;
    throw error;
  }),
);

const calendarMock = vi.hoisted(() => ({
  getStudentCalendarAgenda: vi.fn(),
}));

const creditsMock = vi.hoisted(() => ({
  getStudentCreditsView: vi.fn(),
}));

const sessionMock = vi.hoisted(() => ({
  requireStudentPageActor: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  usePathname: () => "/aluno",
  redirect: redirectMock,
}));
vi.mock("../../db", () => ({ db: {} }));
vi.mock("../../modules/student-area/actions", () => ({
  notifyFixedAbsenceAction: vi.fn(),
  cancelMakeupAction: vi.fn(),
  bookMakeupAction: vi.fn(),
}));
vi.mock("../../modules/student-area/services/session", () => sessionMock);
vi.mock("../../modules/student-area/services/calendar", () => calendarMock);
vi.mock("../../modules/student-area/services/credits", () => creditsMock);
vi.mock("../../modules/classes/domain/occurrences", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("../../modules/classes/domain/occurrences")
    >();
  return { ...actual, todayInStudio: () => "2026-12-25" };
});

import LegacyStudentCalendarRedirect from "../(aluno)/aluno/calendario/page";
import LegacyStudentCreditsRedirect from "../(aluno)/aluno/creditos/page";
import LegacyStudentMakeupRedirect from "../(aluno)/aluno/repor/page";
import StudentCalendarPage from "../(aluno)/aluno/page";
import {
  STUDENT_NAV,
  StudentShell,
} from "../(aluno)/aluno/student-shell";
import { ResponsiveWorkflow } from "../../modules/ui/components/responsive-workflow";
import type {
  StudentCalendarDay,
  StudentCalendarOccurrence,
  StudentCalendarWindow,
} from "../../modules/student-area/domain/calendar";
import { StudentOccurrenceDetail } from "../(aluno)/aluno/calendario/student-occurrence-detail";

// Agenda unica do aluno: /aluno passa a ser o calendario completo e a rota
// antiga /aluno/calendario vira redirect fino preservando view, data e
// ocorrencia.

const actor = {
  userId: "user-1",
  studentId: "student-1",
  name: "Aluno",
  email: "aluno@example.com",
};

const BASE_TODAY = "2026-12-25";

const weekWindow: StudentCalendarWindow = {
  view: "semana",
  date: BASE_TODAY,
  from: "2026-12-21",
  to: "2026-12-27",
};

const occurrenceFixture: StudentCalendarOccurrence = {
  key: "slot-1:2026-12-24",
  classSlotId: "slot-1",
  date: "2026-12-24",
  startTime: "19:00:00",
  endTime: "20:00:00",
  classTypeName: "Yoga clássico",
  capacity: 8,
  own: false,
  ownTypeLabel: null,
  status: "AGENDADA",
  statusLabel: null,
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

function occurrence(
  overrides: Partial<StudentCalendarOccurrence> = {},
): StudentCalendarOccurrence {
  return {
    ...occurrenceFixture,
    ...overrides,
    occupancy: {
      ...occurrenceFixture.occupancy,
      ...(overrides.occupancy ?? {}),
    },
  };
}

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

async function renderPage(
  params: Record<string, string | string[] | undefined> = {},
): Promise<string | null> {
  const element = await StudentCalendarPage({
    searchParams: Promise.resolve(params),
  });
  return element === null ? null : renderToStaticMarkup(element);
}

function cardsFor(html: string, variant: "day" | "week"): string[] {
  const pattern =
    variant === "day"
      ? /<a\b[^>]*data-calendar-card="day"[^>]*>[\s\S]*?<\/a>/g
      : /<a\b[^>]*data-calendar-card="week"[^>]*>[\s\S]*?<\/a>/g;
  return html.match(pattern) ?? [];
}

async function redirectDestination(
  params: Record<string, string | string[] | undefined>,
): Promise<string> {
  redirectMock.mockClear();
  const error = await LegacyStudentCalendarRedirect({
    searchParams: Promise.resolve(params),
  }).then(
    () => null,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(Error);
  expect(redirectMock).toHaveBeenCalledTimes(1);
  const destination = redirectMock.mock.calls[0][0] as string;
  expect((error as Error & { digest?: string }).digest).toBe(
    `NEXT_REDIRECT;replace;${destination};307;`,
  );
  return destination;
}

function captureRedirect(run: () => unknown): {
  destination: string;
  digest: string | undefined;
} {
  redirectMock.mockClear();
  let thrown: unknown;
  try {
    run();
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(Error);
  expect(redirectMock).toHaveBeenCalledTimes(1);
  return {
    destination: redirectMock.mock.calls[0][0] as string,
    digest: (thrown as Error & { digest?: string }).digest,
  };
}

describe("calendario unico do aluno", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionMock.requireStudentPageActor.mockResolvedValue(actor);
    calendarMock.getStudentCalendarAgenda.mockImplementation(
      async (
        _db: unknown,
        _studentId: string,
        window: StudentCalendarWindow,
      ) => ({
        window,
        days: renderAgendaDays(window, [occurrence({ date: "2026-12-24" })]),
      }),
    );
    creditsMock.getStudentCreditsView.mockResolvedValue({
      count: 1,
      expiryHint: "Vence em 10 dias (04 jan)",
      canBook: true,
      credits: [],
    });
  });

  it("cards do dia abrem o painel pela ocorrencia", async () => {
    const html = (await renderPage({
      view: "dia",
      data: "2026-12-24",
      ocorrencia: occurrenceFixture.key,
    }))!;

    const card = cardsFor(html, "day")[0];

    expect(card).toBeDefined();
    expect(card).toContain(
      'href="/aluno?view=dia&amp;data=2026-12-24&amp;ocorrencia=slot-1%3A2026-12-24"',
    );
    expect(html).toContain('data-workflow-panel="true"');
    expect(html).toContain('data-student-occurrence-detail="true"');
    expect(html).toContain("Quinta, 19h");
    expect(html).toContain(
      'href="/aluno?view=dia&amp;data=2026-12-24"',
    );
    expect(html).toContain(">Voltar</a>");
    expect(html).not.toContain("Aula não encontrada");
  });

  it("card selecionado ganha destaque e aria-current", async () => {
    const html = (await renderPage({
      view: "dia",
      data: "2026-12-24",
      ocorrencia: occurrenceFixture.key,
    }))!;
    const card = html.match(
      /<a[^>]*data-calendar-card="day"[^>]*>/,
    )?.[0];

    expect(card).toBeDefined();
    expect(card).toContain("is-selected");
    expect(card).toContain('aria-current="true"');
    expect(card).toContain("border-2 border-[var(--preto)]");
    expect(card).toContain("bg-[var(--pessego-claro)]");
    expect(html.match(/aria-current="true"/g) ?? []).toHaveLength(1);
  });

  it("mantem overview e mostra Aula nao encontrada para ocorrencia invalida", async () => {
    const html = (await renderPage({
      view: "semana",
      data: "2026-12-25",
      ocorrencia: "slot-inexistente:2026-12-24",
    }))!;

    expect(html).toContain('data-calendar-state="loaded"');
    expect(html).toContain('data-state="empty"');
    expect(html).toContain("Aula não encontrada");
    expect(html).toContain(
      "Ela não existe ou não está mais disponível neste período. Escolha uma aula da agenda para continuar.",
    );
    expect(html).toContain('data-calendar-view="semana"');
    expect(html).toContain("Yoga clássico");
    expect(html).not.toContain('data-workflow-panel="true"');
    expect(html).not.toContain('aria-current="true"');
  });

  it("painel mostra informativo sem participantes", async () => {
    calendarMock.getStudentCalendarAgenda.mockImplementationOnce(
      async (
        _db: unknown,
        _studentId: string,
        window: StudentCalendarWindow,
      ) => ({
        window,
        days: renderAgendaDays(window, [
          occurrence({ date: "2026-12-24", statusLabel: "Agendada" }),
        ]),
      }),
    );

    const html = (await renderPage({
      view: "dia",
      data: "2026-12-24",
      ocorrencia: occurrenceFixture.key,
    }))!;
    const panel = html.match(
      /<article[^>]*data-student-occurrence-detail="true"[\s\S]*?<\/article>/,
    )?.[0];

    expect(panel).toBeDefined();
    expect(panel).toContain("Quinta, 19h");
    expect(panel).toContain("Yoga clássico · Quinta, 24 de dezembro");
    expect(panel).toContain('aria-label="Vagas da aula"');
    expect(panel).toContain(">4 vagas livres</h3>");
    expect(panel).toContain("Agendada");
    expect(panel).toContain("chip cl");
    expect(panel).toContain('role="img" aria-label="4 vagas livres de 8"');
    expect(panel).toContain("vagas md");
    expect(panel).not.toContain("Participantes");
    expect(panel).not.toContain("Nenhuma pessoa");
    expect(panel).not.toContain("/alunos/");
    expect(panel).not.toContain("Sua reserva");
  });

  it("mostra reserva propria e notas de leitura no painel", () => {
    const fixed = renderToStaticMarkup(
      createElement(StudentOccurrenceDetail, {
        occurrence: occurrence({
          own: true,
          ownTypeLabel: "Fixa",
          noticeState: "none",
          occupancy: { ownType: "FIXED" },
        }),
        today: "2026-12-25",
      }),
    );
    const makeup = renderToStaticMarkup(
      createElement(StudentOccurrenceDetail, {
        occurrence: occurrence({
          own: true,
          ownTypeLabel: "Reposição",
          noticeState: "none",
          occupancy: { ownType: "MAKEUP" },
        }),
        today: "2026-12-25",
      }),
    );
    const registered = renderToStaticMarkup(
      createElement(StudentOccurrenceDetail, {
        occurrence: occurrence({
          own: true,
          ownTypeLabel: "Fixa",
          noticeState: "registered",
          notice: {
            status: "CANCELADA",
            message: "Aviso registrado.",
          },
        }),
        today: "2026-12-25",
      }),
    );
    const blocked = renderToStaticMarkup(
      createElement(StudentOccurrenceDetail, {
        occurrence: occurrence({
          date: "2026-12-25",
          status: "BLOQUEADA",
          statusLabel: "Bloqueada",
        }),
        today: "2026-12-25",
      }),
    );

    expect(fixed).toContain(">Sua reserva</h3>");
    expect(fixed).toContain(
      "Aula fixa do seu plano, com presença confirmada pela reserva ativa.",
    );
    expect(fixed).toContain(
      "Esta data já passou. A aula aparece em modo de leitura.",
    );
    expect(makeup).toContain("Você está agendada nesta aula como");
    expect(makeup).toContain("<b>Reposição</b>.");
    expect(registered).not.toContain("Sua reserva");
    expect(blocked).toContain("Bloqueada");
    expect(blocked).toContain("chip pes");
    expect(blocked).toContain(
      "Esta turma está bloqueada pelo estúdio nesta data.",
    );
    expect(blocked).not.toContain("A aula aparece em modo de leitura");
  });

  it("painel concentra acoes de aviso, cancelamento e agendamento", () => {
    const today = BASE_TODAY;
    const future = "2026-12-26";
    const notice = renderToStaticMarkup(
      createElement(StudentOccurrenceDetail, {
        occurrence: occurrence({
          key: "notice",
          date: future,
          own: true,
          ownTypeLabel: "Fixa",
          noticeState: "can-notice",
          occupancy: { ownType: "FIXED" },
        }),
        today,
      }),
    );
    const cancel = renderToStaticMarkup(
      createElement(StudentOccurrenceDetail, {
        occurrence: occurrence({
          key: "cancel",
          date: future,
          own: true,
          ownTypeLabel: "Reposição",
          status: "AGENDADA",
          statusLabel: "Agendada",
          cancelMakeupBookingId: "booking-1",
          occupancy: { ownType: "MAKEUP" },
        }),
        today,
      }),
    );
    const book = renderToStaticMarkup(
      createElement(StudentOccurrenceDetail, {
        occurrence: occurrence({
          key: "book",
          date: future,
          makeupOption: {
            creditId: "credit-1",
            availableSpots: 4,
            capacity: 8,
          },
        }),
        today,
      }),
    );
    const past = renderToStaticMarkup(
      createElement(StudentOccurrenceDetail, {
        occurrence: occurrence({
          key: "past",
          date: "2026-12-24",
          own: true,
          ownTypeLabel: "Reposição",
          cancelMakeupBookingId: "booking-old",
          makeupOption: {
            creditId: "credit-old",
            availableSpots: 4,
            capacity: 8,
          },
          occupancy: { ownType: "MAKEUP" },
        }),
        today,
      }),
    );
    const blocked = renderToStaticMarkup(
      createElement(StudentOccurrenceDetail, {
        occurrence: occurrence({
          key: "blocked",
          date: future,
          own: true,
          ownTypeLabel: "Fixa",
          status: "BLOQUEADA",
          statusLabel: "Bloqueada",
          noticeState: "can-notice",
          makeupOption: {
            creditId: "credit-blocked",
            availableSpots: 4,
            capacity: 8,
          },
          occupancy: { ownType: "FIXED" },
        }),
        today,
      }),
    );

    expect(notice).toContain('data-panel-actions="true"');
    expect(notice).toContain("Avisar que não vou");
    expect(notice).toContain(
      "Você deseja avisar que não poderá comparecer a esta aula?",
    );
    expect(notice).toContain('name="classSlotId" value="slot-1"');
    expect(notice).toContain('name="date" value="2026-12-26"');

    expect(cancel).toContain('data-panel-actions="true"');
    expect(cancel).toContain(">Cancelar reposição</button>");
    expect(cancel).toContain(
      "Com 24 horas ou mais de antecedência, a reposição é cancelada e o crédito volta para Disponível com o vencimento original. Abaixo de 24 horas, a aula fica como falta e o crédito é cancelado.",
    );
    expect(cancel).toContain(">Manter aula</button>");
    expect(cancel).toContain('name="bookingId" value="booking-1"');

    expect(book).toContain('data-panel-actions="true"');
    expect(book).toContain(">Agendar</button>");
    expect(book).toContain(
      "Você usará 1 crédito para agendar esta aula. Deseja confirmar?",
    );
    expect(book).toContain(">Confirmar agendamento</button>");
    expect(book).toContain(">Voltar</button>");
    expect(book).toContain('name="creditId" value="credit-1"');

    expect(past).not.toContain('data-panel-actions="true"');
    expect(past).not.toContain("Cancelar reposição");
    expect(past).not.toContain(">Agendar</button>");
    expect(blocked).not.toContain('data-panel-actions="true"');
    expect(blocked).not.toContain("Avisar que não vou");
    expect(blocked).not.toContain(">Agendar</button>");
  });

  it("aula propria com aviso fica sem chip e painel mostra Aviso registrado", async () => {
    const noticeMessage =
      "Aviso registrado. Você ganhou 1 crédito de reposição, válido até 23 de janeiro.";
    const key = "slot-1:2026-12-26";
    calendarMock.getStudentCalendarAgenda.mockImplementationOnce(
      async (
        _db: unknown,
        _studentId: string,
        window: StudentCalendarWindow,
      ) => ({
        window,
        days: renderAgendaDays(window, [
          occurrence({
            key,
            date: "2026-12-26",
            own: true,
            ownTypeLabel: "Fixa",
            status: "CANCELADA",
            statusLabel: null,
            noticeState: "registered",
            notice: { status: "CANCELADA", message: noticeMessage },
            occupancy: { ownType: "FIXED" },
          }),
        ]),
      }),
    );

    const html = (await renderPage({
      view: "dia",
      data: "2026-12-26",
      ocorrencia: key,
    }))!;
    const card = html.match(
      /<a[^>]*data-calendar-card="day"[^>]*>[\s\S]*?<\/a>/,
    )?.[0];
    const panel = html.match(
      /<article[^>]*data-student-occurrence-detail="true"[\s\S]*?<\/article>/,
    )?.[0];

    expect(card).toBeDefined();
    expect(card).toContain('data-own="true"');
    expect(card).toContain("Fixa · Sábado, 26 de dezembro");
    expect(card).not.toContain('class="chip');
    expect(panel).toBeDefined();
    expect(panel).toContain('data-panel-actions="true"');
    expect(panel).toContain(">Aviso registrado</button>");
    expect(panel).toMatch(/<button[^>]*disabled[^>]*>Aviso registrado<\/button>/);
    expect(panel).toMatch(
      /<button[^>]*aria-disabled="true"[^>]*>Aviso registrado<\/button>/,
    );
    expect(panel).toContain(noticeMessage);
    expect(panel).not.toContain("Avisar que não vou");
    expect(panel).not.toContain("Sua reserva");

    const faltaMessage =
      "Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.";
    const falta = renderToStaticMarkup(
      createElement(StudentOccurrenceDetail, {
        occurrence: occurrence({
          key: "falta",
          date: "2026-12-26",
          own: true,
          ownTypeLabel: "Fixa",
          status: "FALTA",
          statusLabel: null,
          noticeState: "registered",
          notice: { status: "FALTA", message: faltaMessage },
        }),
        today: BASE_TODAY,
      }),
    );
    expect(falta).toContain(">Aviso registrado</button>");
    expect(falta).toContain(faltaMessage);
    expect(falta).not.toContain("Avisar que não vou");
  });

  it("experimental e avulsa proprias nao oferecem cancelamento", () => {
    const experimental = renderToStaticMarkup(
      createElement(StudentOccurrenceDetail, {
        occurrence: occurrence({
          key: "experimental",
          date: "2026-12-26",
          own: true,
          ownTypeLabel: "Experimental",
          status: "AGENDADA",
          statusLabel: "Agendada",
          cancelMakeupBookingId: null,
          occupancy: { ownType: "EXPERIMENTAL", experimentalCount: 1 },
        }),
        today: BASE_TODAY,
      }),
    );
    const single = renderToStaticMarkup(
      createElement(StudentOccurrenceDetail, {
        occurrence: occurrence({
          key: "single",
          date: "2026-12-26",
          own: true,
          ownTypeLabel: "Avulsa",
          status: "AGENDADA",
          statusLabel: "Agendada",
          cancelMakeupBookingId: null,
          occupancy: { ownType: "SINGLE", singleCount: 1 },
        }),
        today: BASE_TODAY,
      }),
    );

    for (const [html, label] of [
      [experimental, "Experimental"],
      [single, "Avulsa"],
    ] as const) {
      expect(html).toContain(label);
      expect(html).toContain("Você está agendada nesta aula como");
      expect(html).not.toContain('data-panel-actions="true"');
      expect(html).not.toContain("Cancelar reposição");
      expect(html).not.toContain("Avisar que não vou");
      expect(html).not.toContain(">Agendar</button>");
      expect(html).not.toContain("<dialog");
    }
  });

  it("cards da semana viram links do painel", async () => {
    const overview = (await renderPage({
      view: "semana",
      data: BASE_TODAY,
    }))!;
    const card = cardsFor(overview, "week")[0];

    expect(card).toBeDefined();
    expect(card).toContain(
      'href="/aluno?view=semana&amp;data=2026-12-25&amp;ocorrencia=slot-1%3A2026-12-24"',
    );
    expect(card).not.toContain("<button");
    expect(overview).not.toContain('data-workflow-panel="true"');

    const opened = (await renderPage({
      view: "semana",
      data: BASE_TODAY,
      ocorrencia: occurrenceFixture.key,
    }))!;
    expect(opened).toContain('data-workflow-panel="true"');
    expect(opened).toContain('data-student-occurrence-detail="true"');
    expect(opened).toContain("Quinta, 19h");
    const selectedCard = cardsFor(opened, "week")[0];
    expect(selectedCard).toBeDefined();
    expect(selectedCard).toContain("is-selected");
    expect(selectedCard).toContain('aria-current="true"');
  });

  it("cards ficam brancos sem fundo laranja", async () => {
    const own = occurrence({
      key: "own-1:2026-12-24",
      classSlotId: "own-1",
      own: true,
      ownTypeLabel: "Fixa",
      statusLabel: "Agendada",
      occupancy: { ownType: "FIXED", fixedCount: 5 },
    });
    const other = occurrence({
      key: "other-1:2026-12-24",
      classSlotId: "other-1",
      own: false,
      ownTypeLabel: null,
      occupancy: { ownType: null },
    });
    const agenda = async (
      _db: unknown,
      _studentId: string,
      window: StudentCalendarWindow,
    ) => ({
      window,
      days: renderAgendaDays(window, [own, other]),
    });

    calendarMock.getStudentCalendarAgenda.mockImplementationOnce(agenda);
    const dayHtml = (await renderPage({
      view: "dia",
      data: "2026-12-24",
    }))!;
    const dayCards = cardsFor(dayHtml, "day");
    expect(dayCards).toHaveLength(2);
    expect(dayCards.join("")).toContain('data-own="true"');
    expect(dayCards.join("")).toContain('data-own="false"');

    calendarMock.getStudentCalendarAgenda.mockImplementationOnce(agenda);
    const weekHtml = (await renderPage({
      view: "semana",
      data: BASE_TODAY,
    }))!;
    const weekCards = cardsFor(weekHtml, "week");
    expect(weekCards).toHaveLength(2);
    expect(weekCards.join("")).toContain('data-own="true"');

    for (const card of [...dayCards, ...weekCards]) {
      expect(card).toContain("border-[var(--linha)] bg-[var(--pena)]");
      expect(card).not.toContain("bg-[var(--pessego)]");
    }
    const ownDay = dayCards.find((item) => item.includes('data-own="true"'));
    expect(ownDay).toContain("Fixa · Quinta, 24 de dezembro");
  });

  it("mantem indicadores de aula propria em semana e mes", async () => {
    const ownWeek = occurrence({
      key: "own-week:2026-12-24",
      classSlotId: "own-week",
      date: "2026-12-24",
      own: true,
      ownTypeLabel: "Fixa",
      occupancy: { ownType: "FIXED", fixedCount: 5 },
    });
    const bookableWeek = occurrence({
      key: "book-week:2026-12-24",
      classSlotId: "book-week",
      date: "2026-12-24",
      makeupOption: {
        creditId: "credit-1",
        availableSpots: 4,
        capacity: 8,
      },
    });
    calendarMock.getStudentCalendarAgenda.mockImplementationOnce(
      async (
        _db: unknown,
        _studentId: string,
        window: StudentCalendarWindow,
      ) => ({
        window,
        days: renderAgendaDays(window, [ownWeek, bookableWeek]),
      }),
    );
    const weekHtml = (await renderPage({
      view: "semana",
      data: BASE_TODAY,
    }))!;
    expect(weekHtml).toContain('1 agendada');
    expect(weekHtml).toContain('<span class="chip cl">1 agendada</span>');
    expect(weekHtml).toContain("1 turma com vaga");
    for (const card of cardsFor(weekHtml, "week")) {
      expect(card).not.toContain("bg-[var(--pessego)]");
    }

    const ownMonth = occurrence({
      key: "own-month:2026-12-01",
      classSlotId: "own-month",
      date: "2026-12-01",
      own: true,
      ownTypeLabel: "Fixa",
      occupancy: { ownType: "FIXED", fixedCount: 5 },
    });
    const bookableMonth = occurrence({
      key: "book-month:2026-12-02",
      classSlotId: "book-month",
      date: "2026-12-02",
      makeupOption: {
        creditId: "credit-2",
        availableSpots: 4,
        capacity: 8,
      },
    });
    calendarMock.getStudentCalendarAgenda.mockImplementationOnce(
      async (
        _db: unknown,
        _studentId: string,
        window: StudentCalendarWindow,
      ) => ({
        window,
        days: renderAgendaDays(window, [ownMonth, bookableMonth]),
      }),
    );
    const monthHtml = (await renderPage({
      view: "mes",
      data: "2026-12-15",
    }))!;
    expect(monthHtml).toContain('1 agendada');
    expect(monthHtml).toContain('<span class="chip cl">1 agendada</span>');
    expect(monthHtml).toContain("1 turma com vaga");
  });

  it("cards nao tem controles de acao", async () => {
    const canNotice = occurrence({
      key: "fixed:2026-12-26",
      classSlotId: "fixed",
      date: "2026-12-26",
      own: true,
      ownTypeLabel: "Fixa",
      noticeState: "can-notice",
      occupancy: { ownType: "FIXED", fixedCount: 5 },
    });
    const cancel = occurrence({
      key: "cancel:2026-12-26",
      classSlotId: "cancel",
      date: "2026-12-26",
      own: true,
      ownTypeLabel: "Reposição",
      status: "AGENDADA",
      statusLabel: "Agendada",
      cancelMakeupBookingId: "booking-1",
      occupancy: { ownType: "MAKEUP", makeupCount: 1 },
    });
    const book = occurrence({
      key: "book:2026-12-26",
      classSlotId: "book",
      date: "2026-12-26",
      makeupOption: {
        creditId: "credit-1",
        availableSpots: 4,
        capacity: 8,
      },
    });
    const agenda = async (
      _db: unknown,
      _studentId: string,
      window: StudentCalendarWindow,
    ) => ({
      window,
      days: renderAgendaDays(window, [canNotice, cancel, book]),
    });
    const forbiddenInCard = [
      "<button",
      "<form",
      "<dialog",
      "data-panel-actions",
      "Avisar que não vou",
      "Aviso registrado",
      "Cancelar reposição",
      ">Agendar</button>",
      "Confirmar agendamento",
      "Manter aula",
    ];

    calendarMock.getStudentCalendarAgenda.mockImplementationOnce(agenda);
    const dayHtml = (await renderPage({
      view: "dia",
      data: "2026-12-26",
    }))!;
    calendarMock.getStudentCalendarAgenda.mockImplementationOnce(agenda);
    const weekHtml = (await renderPage({
      view: "semana",
      data: BASE_TODAY,
    }))!;
    const dayCards = cardsFor(dayHtml, "day");
    const weekCards = cardsFor(weekHtml, "week");
    expect(dayCards).toHaveLength(3);
    expect(weekCards).toHaveLength(3);
    for (const card of [...dayCards, ...weekCards]) {
      for (const forbidden of forbiddenInCard) {
        expect(card).not.toContain(forbidden);
      }
    }

    calendarMock.getStudentCalendarAgenda.mockImplementationOnce(agenda);
    const selectedHtml = (await renderPage({
      view: "dia",
      data: "2026-12-26",
      ocorrencia: canNotice.key,
    }))!;
    const selectedCards = cardsFor(selectedHtml, "day");
    expect(selectedCards).toHaveLength(3);
    for (const card of selectedCards) {
      for (const forbidden of forbiddenInCard) {
        expect(card).not.toContain(forbidden);
      }
    }
    const panel = selectedHtml.match(
      /<article[^>]*data-student-occurrence-detail="true"[\s\S]*?<\/article>/,
    )?.[0];
    expect(panel).toBeDefined();
    expect(panel).toContain('data-panel-actions="true"');
    expect(panel).toContain("Avisar que não vou");
  });

  it("mantem nomes internos e rotas preservadas", () => {
    const actions = readFileSync("src/modules/student-area/actions.ts", "utf8");
    for (const name of [
      "notifyFixedAbsenceAction",
      "bookMakeupAction",
      "cancelMakeupAction",
    ]) {
      expect(actions).toContain(`export async function ${name}(`);
    }
    const domain = readFileSync(
      "src/modules/student-area/domain/calendar.ts",
      "utf8",
    );
    expect(domain).toContain("export function buildStudentCalendarHref(");
    expect(domain).toContain("export function resolveStudentCalendarSelection(");

    const shell = readFileSync(
      "src/app/(aluno)/aluno/student-shell.tsx",
      "utf8",
    );
    expect(shell).toContain('href: "/aluno"');
    expect(shell).toContain('href: "/aluno/perfil"');
    expect(existsSync("src/app/(aluno)/aluno/page.tsx")).toBe(true);
    expect(existsSync("src/app/(aluno)/aluno/perfil/page.tsx")).toBe(true);
    expect(existsSync("src/app/(aluno)/aluno/calendario/page.tsx")).toBe(true);
    expect(existsSync("src/app/(aluno)/aluno/notice-action.tsx")).toBe(true);
    expect(existsSync("src/app/(aluno)/aluno/cancel-makeup-action.tsx")).toBe(
      true,
    );
    expect(existsSync("src/app/(aluno)/aluno/makeup-booking-action.tsx")).toBe(
      true,
    );
  });

  it("exibe dois destinos na casca do aluno", () => {
    const html = renderToStaticMarkup(
      createElement(
        StudentShell,
        {
          studentName: "Maria Silva",
          logoutAction: async () => {},
        },
        createElement("p", null, "Conteúdo da tela"),
      ),
    );

    expect(STUDENT_NAV.map((item) => item.label)).toEqual([
      "Meu calendário",
      "Meu perfil",
    ]);
    expect(STUDENT_NAV.map((item) => item.href)).toEqual([
      "/aluno",
      "/aluno/perfil",
    ]);
    expect(html).toContain('href="/aluno"');
    expect(html).toContain('href="/aluno/perfil"');
    expect(html).toContain(">Meu calendário<");
    expect(html).toContain(">Meu perfil<");
    expect(html).not.toContain(">Home<");
    expect(html).not.toContain("Meus créditos");
    expect(html).toContain("Maria Silva");
    expect(html).toContain(">Sair</button>");
  });

  it("preserva o rotulo Agenda e o aria-label do admin no ResponsiveWorkflow", () => {
    const html = renderToStaticMarkup(
      createElement(
        ResponsiveWorkflow,
        {
          title: "Detalhe da aula",
          closeHref: "/grade?view=semana",
          overview: createElement("p", null, "Agenda do admin"),
          detail: true,
        },
        createElement("p", null, "Conteudo do detalhe"),
      ),
    );

    expect(html).toContain('href="/grade?view=semana"');
    expect(html).toContain(">Agenda</a>");
    expect(html).toContain('aria-label="Voltar para a Agenda"');
  });

  it("aceita rotulo de fecho personalizado sem aria-label redundante", () => {
    const html = renderToStaticMarkup(
      createElement(
        ResponsiveWorkflow,
        {
          title: "Detalhe da aula",
          closeHref: "/aluno?view=dia&data=2026-12-24",
          closeLabel: "Voltar",
          overview: createElement("p", null, "Calendario do aluno"),
          detail: true,
        },
        createElement("p", null, "Conteudo do detalhe"),
      ),
    );
    const closeLink = html.match(/<a[^>]*href="\/aluno\?view=dia[^"]*"[^>]*>[\s\S]*?<\/a>/)?.[0];

    expect(closeLink).toBeDefined();
    expect(closeLink).toContain(">Voltar</a>");
    expect(closeLink).not.toContain("aria-label=");
  });

  it("mostra resumo compacto de creditos", async () => {
    creditsMock.getStudentCreditsView.mockResolvedValueOnce({
      count: 2,
      expiryHint: "Vence em 10 dias (04 jan)",
      canBook: true,
      credits: [],
    });

    const html = (await renderPage())!;

    expect(html).toContain('data-testid="credits-summary"');
    expect(html).toContain('aria-label="Créditos disponíveis"');
    expect(html).toContain(">2<");
    expect(html).toContain("créditos disponíveis");
    expect(html).toContain("Vence em 10 dias (04 jan)");
    expect(html.indexOf('data-testid="credits-summary"')).toBeLessThan(
      html.indexOf('data-calendar-view='),
    );

    creditsMock.getStudentCreditsView.mockResolvedValueOnce({
      count: 1,
      expiryHint: "Vence em 10 dias (04 jan)",
      canBook: true,
      credits: [],
    });
    const singular = (await renderPage())!;
    expect(singular).toContain(">1<");
    expect(singular).toContain("crédito disponível");
    expect(singular).not.toContain("créditos disponíveis");
  });

  it("orienta quando nao ha creditos disponiveis", async () => {
    creditsMock.getStudentCreditsView.mockResolvedValueOnce({
      count: 0,
      expiryHint: null,
      canBook: false,
      credits: [],
    });

    const html = (await renderPage())!;
    const summary = html.match(
      /<section[^>]*data-testid="credits-summary"[\s\S]*?<\/section>/,
    )?.[0];

    expect(summary).toContain(">0<");
    expect(summary).toContain("créditos disponíveis");
    expect(summary).toContain(
      "Faltas avisadas com 24 horas ou mais geram crédito de reposição.",
    );
    expect(summary).not.toContain("Não foi possível carregar");
    expect(summary).not.toContain('data-state="error"');
    expect(html).toContain('data-calendar-state="loaded"');
  });

  it("mantem calendario quando resumo de creditos falha", async () => {
    creditsMock.getStudentCreditsView.mockRejectedValueOnce(
      new Error("credits database secret"),
    );

    const html = (await renderPage())!;
    const summary = html.match(
      /<section[^>]*data-testid="credits-summary"[\s\S]*?<\/section>/,
    )?.[0];

    expect(summary).toContain("–");
    expect(summary).toContain(
      "Não foi possível carregar seus créditos agora.",
    );
    expect(html).toContain('data-calendar-state="loaded"');
    expect(html).toContain('data-calendar-view="semana"');
    expect(html).toContain("Yoga clássico");
    expect(html).not.toContain('data-state="error"');
    expect(html).not.toContain("Tentar de novo");
    expect(html).not.toContain("credits database secret");
    expect(calendarMock.getStudentCalendarAgenda).toHaveBeenCalledTimes(1);
  });

  it("mantem resumo quando calendario falha", async () => {
    calendarMock.getStudentCalendarAgenda.mockRejectedValueOnce(
      new Error("calendar database secret"),
    );

    const html = (await renderPage())!;

    expect(html).toContain('data-testid="credits-summary"');
    expect(html).toContain(">1<");
    expect(html).toContain("crédito disponível");
    expect(html).toContain("Vence em 10 dias (04 jan)");
    expect(html).toContain('data-calendar-state="error"');
    expect(html).toContain("Não foi possível carregar o calendário");
    expect(html).not.toContain("calendar database secret");
    expect(creditsMock.getStudentCreditsView).toHaveBeenCalledTimes(1);
  });

  it("nao renderiza historico de creditos", async () => {
    creditsMock.getStudentCreditsView.mockResolvedValueOnce({
      count: 1,
      expiryHint: "Vence em 10 dias (04 jan)",
      canBook: true,
      credits: [
        {
          id: "credit-1",
          status: "DISPONIVEL",
          source: "CANCELAMENTO_AULA_FIXA",
          generatedAt: new Date("2026-12-20T12:00:00Z"),
          expiresAt: new Date("2027-01-19T12:00:00Z"),
          usedOccurrence: {
            date: "2026-12-24",
            startTime: "19:00:00",
            classTypeName: "Yoga clássico",
          },
          transactions: [
            {
              id: "transaction-1",
              action: "CREDITO_GERADO",
              createdAt: new Date("2026-12-20T12:00:00Z"),
            },
          ],
        },
      ],
    });

    const html = (await renderPage())!;

    expect(html).toContain('data-testid="credits-summary"');
    expect(html).not.toContain('data-testid="credit-card"');
    expect(html).not.toContain("Histórico");
    expect(html).not.toContain("Origem:");
    expect(html).not.toContain("Gerado em");
    expect(html).not.toContain("Usado na aula");
    expect(html).not.toContain("válido até");
  });

  it("serve o calendario completo em /aluno com os dados da sessao", async () => {
    const html = await renderPage();

    expect(html).not.toBeNull();
    expect(sessionMock.requireStudentPageActor).toHaveBeenCalledWith({});
    expect(calendarMock.getStudentCalendarAgenda).toHaveBeenCalledWith(
      {},
      actor.studentId,
      weekWindow,
    );
    expect(html).toContain('data-student-page="true"');
    expect(html).toContain('data-student-calendar-frame="true"');
    expect(html).toContain('data-calendar-state="loaded"');
    expect(html).toContain(">Meu calendário</h1>");
    expect(html).toContain('data-calendar-view="semana"');
    expect(html).toContain("Yoga clássico");
    expect(html).toContain('action="/aluno"');
    expect(html).not.toContain("Próximas aulas");
    expect(html).not.toContain("Aulas extras agendadas");
  });

  it("redireciona /aluno/calendario preservando view data e ocorrencia", async () => {
    const destination = await redirectDestination({
      view: "dia",
      data: "2026-12-24",
      ocorrencia: "slot-1:2026-12-24",
      outro: "descartado",
    });

    expect(destination).toBe(
      "/aluno?view=dia&data=2026-12-24&ocorrencia=slot-1%3A2026-12-24",
    );
  });

  it("descarta parametros vazios ou repetidos no redirect legado", async () => {
    await expect(redirectDestination({})).resolves.toBe("/aluno");
    await expect(
      redirectDestination({ view: ["dia", "mes"], data: "", ocorrencia: [] }),
    ).resolves.toBe("/aluno");
    await expect(
      redirectDestination({ data: "2026-12-24", view: "", ocorrencia: "k" }),
    ).resolves.toBe("/aluno?data=2026-12-24&ocorrencia=k");
  });

  it("redireciona /aluno/creditos para /aluno", () => {
    const { destination, digest } = captureRedirect(() =>
      LegacyStudentCreditsRedirect(),
    );

    expect(destination).toBe("/aluno");
    expect(digest).toBe("NEXT_REDIRECT;replace;/aluno;307;");
  });

  it("redireciona /aluno/repor para /aluno", () => {
    const { destination, digest } = captureRedirect(() =>
      LegacyStudentMakeupRedirect(),
    );

    expect(destination).toBe("/aluno");
    expect(digest).toBe("NEXT_REDIRECT;replace;/aluno;307;");
  });
});
