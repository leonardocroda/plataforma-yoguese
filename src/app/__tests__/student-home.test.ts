import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const routerMock = vi.hoisted(() => ({
  refresh: vi.fn(),
}));

const redirectMock = vi.hoisted(() =>
  vi.fn((destination: string) => {
    throw new Error(`NEXT_REDIRECT:${destination}`);
  }),
);

const actionsMock = vi.hoisted(() => ({
  notifyFixedAbsenceAction: vi.fn(),
  cancelMakeupAction: vi.fn(),
}));

const sessionMock = vi.hoisted(() => ({
  requireStudentPageActor: vi.fn(),
}));

const homeMock = vi.hoisted(() => ({
  getStudentHome: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => routerMock,
  usePathname: () => "/aluno",
  redirect: redirectMock,
}));
vi.mock("../../db", () => ({ db: {} }));
vi.mock("../../modules/student-area/actions", () => actionsMock);
vi.mock("../../modules/student-area/services/session", () => sessionMock);
vi.mock("../../modules/student-area/services/home", () => homeMock);

import {
  CancelMakeupAction,
  CancelMakeupActionView,
} from "../(aluno)/aluno/cancel-makeup-action";
import {
  NoticeActionView,
  NoticeAction,
} from "../(aluno)/aluno/notice-action";
import StudentHomePage from "../(aluno)/aluno/page";
import { StudentHomeView } from "../(aluno)/aluno/student-home-view";
import type {
  StudentHome,
  UpcomingFixedClass,
  UpcomingMakeup,
} from "../../modules/student-area/services/home";

// ALU-42, ALU-50, ALU-53: o aviso de falta pede a confirmacao exata antes de
// qualquer mutation, cancelar fecha sem submeter, confirmar chama a action
// com a aula e a data e atualiza a Home, e a area nunca oferece retirada.

function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]*>/g, " ");
}

function buttonMarkup(html: string, label: string): string {
  const match = html.match(
    new RegExp(`<button[^>]*>[^<]*${label}[^<]*</button>`),
  );
  expect(match, `botao ausente: ${label}`).not.toBeNull();
  return match![0];
}

describe("student home page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("asks for the exact notice confirmation before registering", () => {
    const html = renderToStaticMarkup(
      createElement(NoticeActionView, {
        classSlotId: "slot-1",
        date: "2026-12-22",
      }),
    );
    const source = readFileSync(
      "src/app/(aluno)/aluno/notice-action.tsx",
      "utf8",
    );

    expect(html).toContain("Avisar que não vou");
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain("<dialog");
    expect(html).toContain(
      "Você deseja avisar que não poderá comparecer a esta aula?",
    );
    expect(html).toContain('name="classSlotId" value="slot-1"');
    expect(html).toContain('name="date" value="2026-12-22"');

    const trigger = buttonMarkup(html, "Avisar que não vou");
    expect(trigger).toContain('type="button"');
    expect(trigger).toContain('aria-haspopup="dialog"');
    expect(trigger).not.toContain('type="submit"');

    const confirm = buttonMarkup(html, "Confirmar aviso");
    expect(confirm).toContain('type="submit"');
    expect(confirm).toContain('form="notice-slot-1-2026-12-22"');
    expect(html).toContain('<form id="notice-slot-1-2026-12-22"');

    expect(source).toContain("useActionState");
    expect(source).toContain("notifyFixedAbsenceAction");
    expect(source).toContain("ConfirmDialog");
    expect(source).toContain("ActionFeedback");
    expect(source).toContain("router.refresh");
  });

  it("keeps the notice form unsubmitted when the dialog is dismissed", () => {
    const html = renderToStaticMarkup(
      createElement(NoticeActionView, {
        classSlotId: "slot-1",
        date: "2026-12-22",
      }),
    );

    const cancel = buttonMarkup(html, "Manter aula");
    expect(cancel).toContain('type="button"');
    expect(cancel).not.toContain("form=");
    expect(cancel).not.toContain('type="submit"');
    // O unico botao de submissao vive dentro do dialogo de confirmacao.
    const submits = [
      ...html.matchAll(/<button[^>]*type="submit"[^>]*>[^<]*<\/button>/g),
    ].map((match) => match[0]);
    expect(submits).toHaveLength(1);
    expect(submits[0]).toContain("Confirmar aviso");
    expect(html).toContain(">Manter aula</button>");
  });

  it("never offers a withdrawal control for the student notice", () => {
    const html = renderToStaticMarkup(
      createElement(NoticeActionView, {
        classSlotId: "slot-1",
        date: "2026-12-22",
      }),
    );
    const source = readFileSync(
      "src/app/(aluno)/aluno/notice-action.tsx",
      "utf8",
    );
    const text = visibleText(html);

    expect(text).not.toMatch(/retirar aviso/i);
    expect(text).not.toMatch(/retirada/i);
    expect(text).not.toMatch(/desfazer/i);
    expect(source).not.toMatch(/withdraw/i);
  });

  it("shows the action error and success feedback", () => {
    const error = renderToStaticMarkup(
      createElement(NoticeActionView, {
        classSlotId: "slot-1",
        date: "2026-12-22",
        state: {
          ok: false,
          message: "Esta aula já começou e não aceita mais aviso.",
        },
      }),
    );
    expect(error).toContain('data-feedback="error"');
    expect(error).toContain("Esta aula já começou e não aceita mais aviso.");

    const success = renderToStaticMarkup(
      createElement(NoticeActionView, {
        classSlotId: "slot-1",
        date: "2026-12-22",
        state: { ok: true, message: "Aviso registrado." },
      }),
    );
    expect(success).toContain('data-feedback="success"');
    expect(success).toContain("Aviso registrado.");
  });

  it("wires the client notice action to the guarded action", () => {
    const html = renderToStaticMarkup(
      createElement(NoticeAction, {
        classSlotId: "slot-1",
        date: "2026-12-22",
      }),
    );
    expect(html).toContain("Avisar que não vou");
    expect(html).toContain('name="classSlotId" value="slot-1"');
    expect(html).toContain('name="date" value="2026-12-22"');
  });

  it("reports notice feedback to the page provider and keeps local fallback outside it", () => {
    const source = readFileSync(
      "src/app/(aluno)/aluno/notice-action.tsx",
      "utf8",
    );
    expect(source).toContain("useStudentActionFeedback");
    expect(source).toContain("report?.(next)");
    expect(source).toContain("showFeedback={report === null}");

    const delegated = renderToStaticMarkup(
      createElement(NoticeActionView, {
        classSlotId: "slot-1",
        date: "2026-12-22",
        state: { ok: true, message: "Aviso registrado." },
        showFeedback: false,
      }),
    );
    expect(delegated).toContain("Avisar que não vou");
    expect(delegated).not.toContain('data-feedback="success"');

    const local = renderToStaticMarkup(
      createElement(NoticeActionView, {
        classSlotId: "slot-1",
        date: "2026-12-22",
        state: { ok: true, message: "Aviso registrado." },
      }),
    );
    expect(local).toContain('data-feedback="success"');
    expect(local).toContain("Aviso registrado.");
  });

  it("asks for confirmation before cancelling a makeup", () => {
    const html = renderToStaticMarkup(
      createElement(CancelMakeupActionView, { bookingId: "booking-1" }),
    );
    const source = readFileSync(
      "src/app/(aluno)/aluno/cancel-makeup-action.tsx",
      "utf8",
    );

    expect(html).toContain("Cancelar aula extra");
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain("<dialog");
    expect(html).toContain("a aula extra é cancelada");
    expect(html).toContain("24 horas ou mais");
    expect(html).toContain("volta para Disponível");
    expect(html).toContain("Abaixo de 24 horas");
    expect(html).toContain("o crédito é cancelado");
    expect(html).toContain('name="bookingId" value="booking-1"');

    const trigger = buttonMarkup(html, "Cancelar aula extra");
    expect(trigger).toContain('type="button"');
    expect(trigger).not.toContain('type="submit"');

    const confirm = buttonMarkup(html, "Confirmar cancelamento");
    expect(confirm).toContain('type="submit"');
    expect(confirm).toContain('form="cancel-makeup-booking-1"');
    expect(html).toContain('<form id="cancel-makeup-booking-1"');

    expect(source).toContain("useActionState");
    expect(source).toContain("cancelMakeupAction");
    expect(source).toContain("ConfirmDialog");
    expect(source).toContain("ActionFeedback");
    expect(source).toContain("useStudentActionFeedback");
    expect(source).toContain("report?.(next)");
    expect(source).toContain("showFeedback={report === null}");
    expect(source).toContain("router.refresh");
  });

  it("keeps the makeup unchanged when the cancel dialog is dismissed", () => {
    const html = renderToStaticMarkup(
      createElement(CancelMakeupActionView, { bookingId: "booking-1" }),
    );

    const cancel = buttonMarkup(html, "Manter aula extra");
    expect(cancel).toContain('type="button"');
    expect(cancel).not.toContain("form=");
    expect(cancel).not.toContain('type="submit"');

    const submits = [
      ...html.matchAll(/<button[^>]*type="submit"[^>]*>[^<]*<\/button>/g),
    ].map((match) => match[0]);
    expect(submits).toHaveLength(1);
    expect(submits[0]).toContain("Confirmar cancelamento");
  });

  it("shows the credit consequence feedback after cancelling a makeup", () => {
    const success = renderToStaticMarkup(
      createElement(CancelMakeupActionView, {
        bookingId: "booking-1",
        state: {
          ok: true,
          message:
            "Aula extra cancelada. Seu crédito de reposição voltou para Disponível e continua válido até o vencimento original.",
        },
      }),
    );
    expect(success).toContain('data-feedback="success"');
    expect(success).toContain(
      "Seu crédito de reposição voltou para Disponível e continua válido até o vencimento original.",
    );

    const error = renderToStaticMarkup(
      createElement(CancelMakeupActionView, {
        bookingId: "booking-1",
        state: {
          ok: false,
          message: "Esta aula extra já começou e não pode ser cancelada.",
        },
      }),
    );
    expect(error).toContain('data-feedback="error"');
    expect(error).toContain(
      "Esta aula extra já começou e não pode ser cancelada.",
    );
  });

  it("offers cancellation only for makeup bookings", () => {
    const fixed = renderToStaticMarkup(
      createElement(NoticeActionView, {
        classSlotId: "slot-1",
        date: "2026-12-22",
      }),
    );
    expect(fixed).not.toContain("Cancelar aula extra");
    expect(fixed).not.toContain("Confirmar cancelamento");

    const makeup = renderToStaticMarkup(
      createElement(CancelMakeupAction, { bookingId: "booking-1" }),
    );
    expect(makeup).toContain("Cancelar aula extra");
    expect(makeup).not.toContain("Avisar que não vou");
  });

  it("keeps local cancel feedback outside a provider and delegates it inside one", () => {
    const local = renderToStaticMarkup(
      createElement(CancelMakeupActionView, {
        bookingId: "booking-1",
        state: { ok: true, message: "Aula extra cancelada." },
      }),
    );
    expect(local).toContain('data-feedback="success"');

    const delegated = renderToStaticMarkup(
      createElement(CancelMakeupActionView, {
        bookingId: "booking-1",
        state: { ok: true, message: "Aula extra cancelada." },
        showFeedback: false,
      }),
    );
    expect(delegated).toContain("Cancelar aula extra");
    expect(delegated).not.toContain('data-feedback="success"');
  });

  describe("home page composition", () => {
    const fixedClass: UpcomingFixedClass = {
      enrollmentId: "enrollment-1",
      classSlotId: "slot-1",
      sessionId: "session-1",
      date: "2026-12-22",
      startTime: "19:00:00",
      endTime: "20:00:00",
      classTypeName: "Superioga clássico",
      weekday: 3,
      startInstant: new Date("2026-12-22T22:00:00Z"),
      relativeLabel: "daqui a 4 dias",
      capacity: 8,
      composition: {
        fixedCount: 3,
        makeupCount: 1,
        experimentalCount: 0,
        singleCount: 0,
        availableSpots: 4,
        own: true,
      },
      notice: null,
      canNotice: true,
    };

    const makeup: UpcomingMakeup = {
      bookingId: "booking-1",
      bookingType: "MAKEUP",
      date: "2026-12-24",
      startTime: "19:00:00",
      endTime: "20:00:00",
      classTypeName: "Superioga clássico",
    };

    const experimental: UpcomingMakeup = {
      bookingId: "booking-2",
      bookingType: "EXPERIMENTAL",
      date: "2026-12-26",
      startTime: "10:00:00",
      endTime: "11:00:00",
      classTypeName: "Yoga restaurativa",
    };

    const single: UpcomingMakeup = {
      bookingId: "booking-3",
      bookingType: "SINGLE",
      date: "2026-12-28",
      startTime: "12:00:00",
      endTime: "13:00:00",
      classTypeName: "Pilates solo",
    };

    function homeFixture(overrides: Partial<StudentHome> = {}): StudentHome {
      return {
        studentName: "Marina Silva",
        availableCredits: {
          count: 2,
          expiryHint: "O mais antigo vence em 18 dez",
          canBook: true,
        },
        fixedClasses: [fixedClass],
        makeups: [],
        ...overrides,
      };
    }

    function renderView(home: StudentHome): string {
      return renderToStaticMarkup(createElement(StudentHomeView, { home }));
    }

    function actorFixture() {
      return {
        userId: "user-1",
        studentId: "student-1",
        name: "Marina Silva",
        email: "marina@teste.com",
      };
    }

    it("renders the greeting, credit card, fixed classes and conditional extras composition", async () => {
      sessionMock.requireStudentPageActor.mockResolvedValueOnce(actorFixture());
      homeMock.getStudentHome.mockResolvedValueOnce(
        homeFixture({
          fixedClasses: [fixedClass],
          makeups: [makeup],
        }),
      );

      const html = renderToStaticMarkup(await StudentHomePage());

      expect(sessionMock.requireStudentPageActor).toHaveBeenCalledTimes(1);
      expect(homeMock.getStudentHome).toHaveBeenCalledWith({}, "student-1");
      expect(html).toContain("Oi,");
      expect(html).toContain("Marina Silva");
      expect(html).toContain("Suas aulas, créditos e aulas extras.");
      expect(html).toContain("Créditos de reposição");
      expect(html).toContain("Suas aulas fixas");
      expect(html).toContain("Aulas extras agendadas");
      expect(html).toContain("Terça, 19h");
      expect(html).toContain("Superioga clássico, daqui a 4 dias");
      expect(html).toContain("Quinta, 24 de dezembro");
      expect(html).toContain("Aula extra");
      expect(html).not.toContain("Reposições marcadas");
      expect(html).not.toContain("Próxima aula");
    });

    it("renders available credit count and expiry hint", () => {
      const html = renderView(
        homeFixture({
          availableCredits: {
            count: 2,
            expiryHint: "O mais antigo vence em 18 dez",
            canBook: true,
          },
        }),
      );

      expect(html).toContain(">2</span>");
      expect(html).toContain("créditos de reposição");
      expect(html).toContain("O mais antigo vence em 18 dez");
    });

    it("shows Agendar with available credits", () => {
      const html = renderView(
        homeFixture({
          availableCredits: {
            count: 1,
            expiryHint: "Vence em 3 dias",
            canBook: true,
          },
        }),
      );

      expect(html).toContain("crédito de reposição");
      expect(html).toContain("Vence em 3 dias");
      expect(html).toContain('href="/aluno/repor"');
      expect(html).toContain(">Agendar</a>");
    });

    it("omits expiry text and Agendar with zero credits", () => {
      const html = renderView(
        homeFixture({
          availableCredits: { count: 0, expiryHint: null, canBook: false },
        }),
      );

      expect(html).toContain(">0</span>");
      expect(html).toContain("créditos de reposição");
      expect(html).not.toContain("O mais antigo vence");
      expect(html).not.toContain("Vence ");
      expect(html).not.toContain('href="/aluno/repor"');
      expect(html).not.toContain(">Agendar</a>");
    });

    it("renders fixed classes with day, time, modality, relative time, ducks and notice action", () => {
      const html = renderView(homeFixture());

      expect(html).toContain("Terça, 19h");
      expect(html).toContain("Superioga clássico, daqui a 4 dias");
      expect(html).toContain('role="img"');
      expect(html).toContain('aria-label="4 vagas livres de 8"');
      expect(html.match(/class="pato fixo"/g) ?? []).toHaveLength(2);
      expect(html.match(/class="pato rep"/g) ?? []).toHaveLength(1);
      expect(html.match(/class="pato eu"/g) ?? []).toHaveLength(1);
      expect(html.match(/class="pato livre"/g) ?? []).toHaveLength(4);
      expect(html.match(/class="pato /g)).toHaveLength(8);
      expect(html).toContain("Avisar que não vou");
      expect(html).toContain("Você deseja avisar que não poderá comparecer a esta aula?");
      expect(html).toContain('name="classSlotId" value="slot-1"');
      expect(html).toContain('name="date" value="2026-12-22"');
    });

    it("styles the student's own fixed seat without occupying an extra vacancy", () => {
      const html = renderView(
        homeFixture({
          fixedClasses: [
            {
              ...fixedClass,
              composition: {
                fixedCount: 1,
                makeupCount: 0,
                experimentalCount: 0,
                singleCount: 0,
                availableSpots: 7,
                own: true,
              },
            },
          ],
        }),
      );

      expect(html).toContain('aria-label="7 vagas livres de 8"');
      expect(html.match(/class="pato fixo"/g) ?? []).toHaveLength(0);
      expect(html.match(/class="pato eu"/g) ?? []).toHaveLength(1);
      expect(html.match(/class="pato livre"/g) ?? []).toHaveLength(7);
    });

    it("renders extras with date, time, modality and MAKEUP cancel action", () => {
      const html = renderView(
        homeFixture({ makeups: [makeup, experimental, single] }),
      );

      expect(html).toContain("Aulas extras agendadas");
      expect(html).toContain("Quinta, 24 de dezembro, 19h");
      expect(html).toContain("Superioga clássico · Aula extra");
      expect(html).toContain("Sábado, 26 de dezembro, 10h");
      expect(html).toContain("Yoga restaurativa · Aula extra");
      expect(html).toContain("Segunda, 28 de dezembro, 12h");
      expect(html).toContain("Pilates solo · Aula extra");
      expect(html).toContain('name="bookingId" value="booking-1"');
      expect(html).toContain("Cancelar aula extra");
      expect(html).not.toContain("Nenhuma reposição marcada");
      expect(html).not.toContain("Nenhuma aula extra marcada");
    });

    it("omits the extras section entirely when there is none", () => {
      const html = renderView(homeFixture({ makeups: [] }));

      expect(html).not.toContain("Aulas extras agendadas");
      expect(html).not.toContain("Nenhuma reposição marcada");
      expect(html).not.toContain("Nenhuma aula extra marcada");
      expect(html).not.toContain("Você tem créditos para usar quando quiser.");
      expect(html).not.toContain("url=%2Fassets%2Fpato.png");
      expect(html).not.toContain("Cancelar aula extra");
    });

    it("shows the fixed classes empty state without notice button", () => {
      const html = renderView(homeFixture({ fixedClasses: [] }));

      expect(html).toContain("Nenhuma aula fixa marcada");
      expect(html).not.toContain("Avisar que não vou");
      expect(html).not.toContain("Aviso registrado");
    });

    it("hides the notice action once a notice is registered", () => {
      const html = renderView(
        homeFixture({
          fixedClasses: [
            {
              ...fixedClass,
              canNotice: false,
              composition: {
                ...fixedClass.composition,
                fixedCount: 4,
                makeupCount: 0,
                availableSpots: 4,
                own: false,
              },
              notice: {
                status: "CANCELADA",
                message:
                  "Aviso registrado. Você ganhou 1 crédito de reposição, válido até 12 dez.",
              },
            },
          ],
        }),
      );

      expect(html).not.toContain("Avisar que não vou");
      expect(html).toContain("Aviso registrado");
      expect(html).toMatch(/<button[^>]*disabled[^>]*>Aviso registrado<\/button>/);
      expect(html).toContain(
        "Aviso registrado. Você ganhou 1 crédito de reposição, válido até 12 dez.",
      );
      expect(html).toContain("bg-[var(--pessego-claro)]");
      expect(html).toContain('aria-label="4 vagas livres de 8"');
    });

    it("renders the under 24 hours notice message in the bordered state", () => {
      const html = renderView(
        homeFixture({
          fixedClasses: [
            {
              ...fixedClass,
              canNotice: false,
              notice: {
                status: "FALTA",
                message:
                  "Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.",
              },
            },
          ],
        }),
      );

      expect(html).not.toContain("Avisar que não vou");
      expect(html).toContain("Aviso registrado");
      expect(html).toContain(
        "Aviso registrado. Como faltam menos de 24 horas, esta aula não gera crédito.",
      );
      expect(html).toContain("border-[var(--preto)] bg-[var(--pena)]");
    });

    it("offers cancellation only for MAKEUP extras", () => {
      const onlyFixed = renderView(homeFixture({ makeups: [] }));
      expect(onlyFixed).not.toContain("Cancelar aula extra");
      expect(onlyFixed).not.toContain("Confirmar cancelamento");

      const html = renderView(
        homeFixture({
          fixedClasses: [fixedClass],
          makeups: [makeup, experimental, single],
        }),
      );
      const fixedSection = html.slice(
        html.indexOf("Suas aulas fixas"),
        html.indexOf("Aulas extras agendadas"),
      );
      const extrasSection = html.slice(html.indexOf("Aulas extras agendadas"));
      expect(fixedSection).toContain("Avisar que não vou");
      expect(fixedSection).not.toContain("Cancelar aula extra");

      expect(extrasSection).toContain("Cancelar aula extra");
      expect(extrasSection).toContain("Confirmar cancelamento");
      expect(extrasSection).toContain('value="booking-1"');
      expect(extrasSection).not.toContain('value="booking-2"');
      expect(extrasSection).not.toContain('value="booking-3"');
    });

    it("shows the Home error state with retry when reading fails", async () => {
      sessionMock.requireStudentPageActor.mockResolvedValueOnce(actorFixture());
      homeMock.getStudentHome.mockRejectedValueOnce(new Error("database secret"));

      const html = renderToStaticMarkup(await StudentHomePage());

      expect(html).toContain(">Home</h1>");
      expect(html).toContain("Suas aulas, créditos e aulas extras.");
      expect(html).toContain('data-student-page="true"');
      expect(html).toContain("Não foi possível carregar sua Home");
      expect(html).toContain("Tentar de novo");
      expect(html).toContain('href="/aluno"');
      expect(html).toContain('data-state="error"');
      expect(html).not.toContain("Marina Silva");
      expect(html).not.toContain("database secret");
      expect(html).not.toContain("Suas aulas fixas");
    });

    it("returns nothing when the guard finds no linked student", async () => {
      sessionMock.requireStudentPageActor.mockResolvedValueOnce(null);

      const html = renderToStaticMarkup(await StudentHomePage());

      expect(html).toBe("");
      expect(homeMock.getStudentHome).not.toHaveBeenCalled();
    });

    it("keeps the Home copy free of forbidden terms", () => {
      const html = renderView(
        homeFixture({
          fixedClasses: [{ ...fixedClass, canNotice: true }],
          makeups: [makeup],
        }),
      );
      const text = visibleText(html);

      expect(text).not.toMatch(/\b(slot|booking|submit|enviar|ok)\b/i);
      expect(text).not.toMatch(/sess(ã|a)o/i);
      expect(text).not.toMatch(/aluna/i);
      expect(text).not.toMatch(/agendamento recorrente/i);
      expect(text).not.toMatch(/!/);
      expect(text).not.toMatch(/\d+\s*\/\s*8/);
      expect(
        html.match(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}]/gu) ?? [],
      ).toEqual([]);
    });
  });
});
