import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const routerMock = vi.hoisted(() => ({
  refresh: vi.fn(),
  push: vi.fn(),
}));

const actionsMock = vi.hoisted(() => ({
  bookMakeupAction: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => routerMock,
}));
vi.mock("../../modules/student-area/actions", () => actionsMock);

import {
  MakeupBookingAction,
  MakeupBookingActionView,
} from "../(aluno)/aluno/repor/makeup-booking-action";

// ALUV-28, ALUV-30, ALUV-31, ALUV-32, ALUV-33, ALUV-43, ALUV-51, ALUV-68,
// ALUV-70, ALUV-71, ALUV-72 e ALUV-76: confirmacao compartilhada de agendar.

const source = readFileSync(
  "src/app/(aluno)/aluno/repor/makeup-booking-action.tsx",
  "utf8",
);

function buttonMarkup(html: string, label: string): string {
  const match = html.match(
    new RegExp(`<button[^>]*>[^<]*${label}[^<]*</button>`),
  );
  expect(match, `botao ausente: ${label}`).not.toBeNull();
  return match![0];
}

const props = {
  classSlotId: "slot-1",
  date: "2026-12-22",
  creditId: "credit-1",
};

describe("makeup booking action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the exact confirmation copy and hidden payload", () => {
    const html = renderToStaticMarkup(
      createElement(MakeupBookingActionView, props),
    );

    expect(html).toContain(">Agendar</button>");
    expect(html).toContain(">Agendar aula</h2>");
    expect(html).toContain(
      "Você usará 1 crédito para agendar esta aula. Deseja confirmar?",
    );
    expect(html).toContain(">Confirmar agendamento</button>");
    expect(html).toContain(">Voltar</button>");
    expect(html).toContain(
      'name="classSlotId" value="slot-1"',
    );
    expect(html).toContain('name="date" value="2026-12-22"');
    expect(html).toContain('name="creditId" value="credit-1"');

    const trigger = buttonMarkup(html, "Agendar");
    expect(trigger).toContain('type="button"');
    expect(trigger).toContain('aria-haspopup="dialog"');
    expect(trigger).not.toContain('type="submit"');

    const confirm = buttonMarkup(html, "Confirmar agendamento");
    expect(confirm).toContain('type="submit"');
    expect(confirm).toContain('form="makeup-slot-1-2026-12-22-credit-1"');
    expect(html).toContain(
      '<form id="makeup-slot-1-2026-12-22-credit-1"',
    );
  });

  it("keeps the confirmation unsubmitted when dismissed", () => {
    const html = renderToStaticMarkup(
      createElement(MakeupBookingActionView, props),
    );

    const cancel = buttonMarkup(html, "Voltar");
    expect(cancel).toContain('type="button"');
    expect(cancel).not.toContain("form=");
    expect(cancel).not.toContain('type="submit"');

    const submits = [
      ...html.matchAll(/<button[^>]*type="submit"[^>]*>[^<]*<\/button>/g),
    ].map((match) => match[0]);
    expect(submits).toHaveLength(1);
    expect(submits[0]).toContain("Confirmar agendamento");
  });

  it("disables confirm while pending", () => {
    const html = renderToStaticMarkup(
      createElement(MakeupBookingActionView, { ...props, pending: true }),
    );
    const confirm = buttonMarkup(html, "Confirmar agendamento");
    expect(confirm).toContain("disabled");
    expect(confirm).toContain('aria-disabled="true"');
  });

  it("shows success and failure feedback in local fallback", () => {
    const successMessage =
      "Aula extra agendada para Terça, 22 de dezembro, às 19h - Superioga clássico.";
    const success = renderToStaticMarkup(
      createElement(MakeupBookingActionView, {
        ...props,
        state: { ok: true, message: successMessage },
      }),
    );
    expect(success).toContain('data-feedback="success"');
    expect(success).toContain(successMessage);

    const error = renderToStaticMarkup(
      createElement(MakeupBookingActionView, {
        ...props,
        state: {
          ok: false,
          message: "Não há vaga livre nesta aula.",
        },
      }),
    );
    expect(error).toContain('data-feedback="error"');
    expect(error).toContain('role="alert"');
    expect(error).toContain("Não há vaga livre nesta aula.");
  });

  it("uses deterministic unique ids for multiple action instances", () => {
    const first = renderToStaticMarkup(
      createElement(MakeupBookingActionView, props),
    );
    const second = renderToStaticMarkup(
      createElement(MakeupBookingActionView, {
        classSlotId: "slot-2",
        date: "2026-12-23",
        creditId: "credit-2",
      }),
    );
    const repeated = renderToStaticMarkup(
      createElement(MakeupBookingActionView, props),
    );

    const firstId = "makeup-slot-1-2026-12-22-credit-1";
    const secondId = "makeup-slot-2-2026-12-23-credit-2";
    expect(first).toContain(`id="${firstId}"`);
    expect(second).toContain(`id="${secondId}"`);
    expect(firstId).not.toBe(secondId);
    expect(first).toContain(`<form id="${firstId}"`);
    expect(repeated).toContain(`<form id="${firstId}"`);
  });

  it("delegates feedback to the page provider while retaining standalone fallback", () => {
    const delegated = renderToStaticMarkup(
      createElement(MakeupBookingActionView, {
        ...props,
        state: { ok: true, message: "Aula extra agendada." },
        hideFeedback: true,
      }),
    );
    expect(delegated).toContain(">Agendar</button>");
    expect(delegated).not.toContain('data-feedback="success"');

    const local = renderToStaticMarkup(
      createElement(MakeupBookingActionView, {
        ...props,
        state: { ok: true, message: "Aula extra agendada." },
      }),
    );
    expect(local).toContain('data-feedback="success"');
  });

  it("wires the client action to booking, provider feedback and refresh without changing the URL", () => {
    const html = renderToStaticMarkup(
      createElement(MakeupBookingAction, props),
    );
    expect(html).toContain(">Agendar</button>");
    expect(html).toContain('name="classSlotId" value="slot-1"');
    expect(html).toContain('name="date" value="2026-12-22"');
    expect(html).toContain('name="creditId" value="credit-1"');
    expect(html).not.toContain('data-feedback=');

    expect(source).toContain("bookMakeupAction");
    expect(source).toContain("useActionState");
    expect(source).toContain("makeupBookedMessage");
    expect(source).toContain("useStudentActionFeedback");
    expect(source).toContain("report?.(next)");
    expect(source).toContain("hideFeedback={report !== null}");
    expect(source).toContain("router.refresh()");
    expect(source).not.toContain("router.push");
    expect(source).not.toContain("router.replace");
  });
});
