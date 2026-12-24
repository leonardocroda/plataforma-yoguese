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
  bookMakeupAction: vi.fn(),
}));

const sessionMock = vi.hoisted(() => ({
  requireStudentPageActor: vi.fn(),
}));

const makeupServiceMock = vi.hoisted(() => ({
  getStudentMakeupOptions: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => routerMock,
  usePathname: () => "/aluno/repor",
  redirect: redirectMock,
}));
vi.mock("../../db", () => ({ db: {} }));
vi.mock("../../modules/student-area/actions", () => actionsMock);
vi.mock("../../modules/student-area/services/session", () => sessionMock);
vi.mock("../../modules/student-area/services/makeups", () => makeupServiceMock);

import {
  MakeupBookingActionView,
} from "../(aluno)/aluno/repor/makeup-booking-action";
import {
  MakeupBookingFlow,
  MakeupBookingView,
  spotsLabel,
} from "../(aluno)/aluno/repor/makeup-booking";
import StudentMakeupPage from "../(aluno)/aluno/repor/page";
import type { MakeupOption } from "../../modules/student-area/services/makeups";

// ALUV-41, ALUV-42, ALUV-43, ALUV-45, ALUV-46, ALUV-68 e ALUV-70: a lista
// agrupa as aulas elegiveis por data com hora, modalidade e vagas por extenso;
// cada opcao usa a confirmacao compartilhada de agendar aula; sem opcoes
// mostra o motivo sem controle de confirmacao.

const optionA: MakeupOption = {
  classSlotId: "slot-1",
  date: "2026-12-22",
  startTime: "19:00:00",
  endTime: "20:00:00",
  classTypeName: "Superioga clássico",
  capacity: 8,
  availableSpots: 3,
  creditId: "credit-1",
  creditExpiresAt: new Date("2027-01-15T23:59:59Z"),
};

const optionB: MakeupOption = {
  classSlotId: "slot-2",
  date: "2026-12-22",
  startTime: "20:00:00",
  endTime: "21:00:00",
  classTypeName: "Yoga intenso",
  capacity: 8,
  availableSpots: 1,
  creditId: "credit-1",
  creditExpiresAt: new Date("2027-01-15T23:59:59Z"),
};

const optionC: MakeupOption = {
  classSlotId: "slot-3",
  date: "2026-12-23",
  startTime: "18:00:00",
  endTime: "19:00:00",
  classTypeName: "Superioga clássico",
  capacity: 8,
  availableSpots: 5,
  creditId: "credit-2",
  creditExpiresAt: new Date("2027-01-20T23:59:59Z"),
};

function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]*>/g, " ");
}

describe("student makeup ui", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows eligible classes with date time modality and spots", () => {
    const html = renderToStaticMarkup(
      createElement(MakeupBookingView, {
        options: [optionA, optionB, optionC],
        emptyReason: null,
      }),
    );

    expect(html).toContain("Terça, 22 de dezembro");
    expect(html).toContain("Quarta, 23 de dezembro");
    expect(html).toContain("Terça, 19h");
    expect(html).toContain("Terça, 20h");
    expect(html).toContain("Quarta, 18h");
    expect(html).toContain("Superioga clássico");
    expect(html).toContain("Yoga intenso");
    expect(html).toContain("3 vagas livres de 8");
    expect(html).toContain("1 vaga livre de 8");
    expect(html).toContain("5 vagas livres de 8");
    expect(html).toContain(">Agendar</button>");
    expect(html).toContain(">Agendar aula</h2>");
    expect(html).toContain(
      "Você usará 1 crédito para agendar esta aula. Deseja confirmar?",
    );
    expect(html).toContain(">Confirmar agendamento</button>");
    expect(html).toContain('name="classSlotId" value="slot-1"');
    expect(html).toContain('name="date" value="2026-12-22"');
    expect(html).toContain('name="creditId" value="credit-1"');
    expect(html).toContain('name="creditId" value="credit-2"');
    expect(html).toContain('form="makeup-slot-1-2026-12-22-credit-1"');
    expect(html).toContain(
      '<form id="makeup-slot-1-2026-12-22-credit-1"',
    );

    // Agrupamento por data: 22/12 antes de 23/12, sem repetir o cabecalho.
    const firstDate = html.indexOf("Terça, 22 de dezembro");
    const secondDate = html.indexOf("Quarta, 23 de dezembro");
    expect(firstDate).toBeGreaterThan(-1);
    expect(secondDate).toBeGreaterThan(firstDate);
    expect(html.split("Terça, 22 de dezembro")).toHaveLength(2);

    const text = visibleText(html);
    expect(text).not.toMatch(/\d+\s*\/\s*8/);
    expect(text).not.toMatch(/\b(slot|booking|submit|enviar|ok)\b/i);
    expect(text).not.toMatch(/sess(ã|a)o/i);
    expect(text).not.toMatch(/aluna/i);
    expect(text).not.toMatch(/!/);
  });

  it("shows the blocking reason without a confirmation control when no class is eligible", () => {
    const reason =
      "Você não tem créditos disponíveis para agendar uma reposição.";
    const html = renderToStaticMarkup(
      createElement(MakeupBookingView, {
        options: [],
        emptyReason: reason,
      }),
    );

    expect(html).toContain('data-state="empty"');
    expect(html).toContain("Nenhuma aula disponível para agendar");
    expect(html).toContain(reason);
    expect(html).not.toContain("Agendar reposição");
    expect(html).not.toContain("Confirmar reposição");
    expect(html).not.toContain("<dialog");
    expect(html).not.toContain("<form");
    expect(html).not.toContain('type="submit"');
    expect(html).not.toContain("Agendar");
  });

  it("shows the shared booking feedback for success and failure", () => {
    const success = renderToStaticMarkup(
      createElement(MakeupBookingActionView, {
        classSlotId: optionA.classSlotId,
        date: optionA.date,
        creditId: optionA.creditId,
        state: {
          ok: true,
          message:
            "Aula extra agendada para Terça, 22 de dezembro, às 19h — Superioga clássico.",
        },
      }),
    );

    expect(success).toContain('data-feedback="success"');
    expect(success).toContain('role="status"');
    expect(success).toContain("Aula extra agendada");
    expect(success).toContain("Terça, 22 de dezembro");
    expect(success).toContain("às 19h");
    expect(success).toContain("Superioga clássico");
    expect(success).not.toContain('data-feedback="error"');

    const error = renderToStaticMarkup(
      createElement(MakeupBookingActionView, {
        classSlotId: optionA.classSlotId,
        date: optionA.date,
        creditId: optionA.creditId,
        state: {
          ok: false,
          message: "Esta turma está lotada. Escolha outra aula extra.",
        },
      }),
    );
    expect(error).toContain('data-feedback="error"');
    expect(error).toContain('role="alert"');
    expect(error).toContain("Esta turma está lotada. Escolha outra aula extra.");
    expect(error).not.toContain('role="status"');
    expect(error).toContain(">Agendar</button>");
  });

  it("keeps the booking dialog from submitting when dismissed", () => {
    const html = renderToStaticMarkup(
      createElement(MakeupBookingView, {
        options: [optionA],
        emptyReason: null,
      }),
    );

    expect(html).toContain('aria-haspopup="dialog"');

    const trigger = html.match(
      /<button[^>]*aria-haspopup="dialog"[^>]*>Agendar<\/button>/,
    );
    expect(trigger).not.toBeNull();
    expect(trigger![0]).toContain('type="button"');

    const cancel = html.match(/<button[^>]*>Voltar<\/button>/);
    expect(cancel).not.toBeNull();
    expect(cancel![0]).toContain('type="button"');
    expect(cancel![0]).not.toContain("form=");

    const submits = [
      ...html.matchAll(/<button[^>]*type="submit"[^>]*>[^<]*<\/button>/g),
    ].map((match) => match[0]);
    expect(submits).toHaveLength(1);
    expect(submits[0]).toContain("Confirmar agendamento");
    expect(submits[0]).toContain(
      'form="makeup-slot-1-2026-12-22-credit-1"',
    );
  });

  it("wires the list to the shared guarded booking action and refresh", () => {
    const html = renderToStaticMarkup(
      createElement(MakeupBookingFlow, {
        options: [optionA],
        emptyReason: null,
      }),
    );
    const listSource = readFileSync(
      "src/app/(aluno)/aluno/repor/makeup-booking.tsx",
      "utf8",
    );
    const actionSource = readFileSync(
      "src/app/(aluno)/aluno/repor/makeup-booking-action.tsx",
      "utf8",
    );

    expect(html).toContain(">Agendar</button>");
    expect(html).toContain("Confirmar agendamento");
    expect(listSource).toContain("<MakeupBookingAction");
    expect(listSource).toContain("groupMakeupOptionsByDate");
    expect(listSource).toContain("spotsLabel");
    expect(listSource).not.toContain("useActionState");
    expect(listSource).not.toContain("bookMakeupAction");
    expect(listSource).not.toContain("ConfirmDialog");
    expect(actionSource).toContain("bookMakeupAction");
    expect(actionSource).toContain("makeupBookedMessage");
    expect(actionSource).toContain("useStudentActionFeedback");
    expect(actionSource).toContain("router.refresh");
  });

  it("formats spots as words without shortcuts", () => {
    expect(spotsLabel(1, 8)).toBe("1 vaga livre de 8");
    expect(spotsLabel(4, 8)).toBe("4 vagas livres de 8");
    expect(spotsLabel(0, 8)).toBe("0 vagas livres de 8");
  });

  it("renders the guarded page with the session options and return link", async () => {
    sessionMock.requireStudentPageActor.mockResolvedValue({
      studentId: "student-1",
      name: "Student",
    });
    makeupServiceMock.getStudentMakeupOptions.mockResolvedValue({
      options: [optionA, optionC],
      emptyReason: null,
    });

    const html = renderToStaticMarkup(await StudentMakeupPage());

    expect(html).toContain(">Agendar aula</h1>");
    expect(html).toContain(
      "Escolha uma aula com vaga livre para usar um crédito.",
    );
    expect(html).toContain('data-student-page="true"');
    expect(html).toContain('aria-labelledby="makeup-date-2026-12-22"');
    expect(html).toContain("Terça, 22 de dezembro");
    expect(html).toContain("Quarta, 23 de dezembro");
    expect(html).toContain("Superioga clássico");
    expect(html).toContain("3 vagas livres de 8");
    expect(html).toContain("5 vagas livres de 8");
    expect(html).toContain(">Agendar</button>");
    expect(html).toContain("Voltar para a Home");
    expect(makeupServiceMock.getStudentMakeupOptions).toHaveBeenCalledWith(
      {},
      "student-1",
    );
  });

  it("renders the page empty state without a confirmation control", async () => {
    sessionMock.requireStudentPageActor.mockResolvedValue({
      studentId: "student-1",
      name: "Student",
    });
    makeupServiceMock.getStudentMakeupOptions.mockResolvedValue({
      options: [],
      emptyReason: "Você não tem créditos disponíveis para agendar uma reposição.",
    });

    const html = renderToStaticMarkup(await StudentMakeupPage());

    expect(html).toContain(">Agendar aula</h1>");
    expect(html).toContain("Nenhuma aula disponível para agendar");
    expect(html).toContain("Você não tem créditos disponíveis para agendar uma reposição.");
    expect(html).toContain('data-state="empty"');
    expect(html).not.toContain("aria-haspopup");
    expect(html).not.toContain("<dialog");
    expect(html).not.toContain("<form");
    expect(html).not.toContain("Confirmar agendamento");
    expect(html).toContain("Voltar para a Home");
  });

  it("renders the page reading error with retry", async () => {
    sessionMock.requireStudentPageActor.mockResolvedValue({
      studentId: "student-1",
      name: "Student",
    });
    makeupServiceMock.getStudentMakeupOptions.mockRejectedValue(
      new Error("database secret"),
    );

    const html = renderToStaticMarkup(await StudentMakeupPage());

    expect(html).toContain(">Agendar aula</h1>");
    expect(html).toContain("Não foi possível carregar as aulas");
    expect(html).toContain('data-state="error"');
    expect(html).toContain("Tentar de novo");
    expect(html).toContain('href="/aluno/repor"');
    expect(html).not.toContain("database secret");
  });
});
