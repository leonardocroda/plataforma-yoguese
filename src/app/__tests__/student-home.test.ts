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

vi.mock("next/navigation", () => ({
  useRouter: () => routerMock,
  usePathname: () => "/aluno",
  redirect: redirectMock,
}));
vi.mock("../../db", () => ({ db: {} }));
vi.mock("../../modules/student-area/actions", () => actionsMock);
vi.mock("../../modules/student-area/services/session", () => sessionMock);

import {
  CancelMakeupAction,
  CancelMakeupActionView,
} from "../(aluno)/aluno/cancel-makeup-action";
import {
  NoticeActionView,
  NoticeAction,
} from "../(aluno)/aluno/notice-action";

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

  it("asks for confirmation before cancelling a makeup", () => {
    const html = renderToStaticMarkup(
      createElement(CancelMakeupActionView, { bookingId: "booking-1" }),
    );
    const source = readFileSync(
      "src/app/(aluno)/aluno/cancel-makeup-action.tsx",
      "utf8",
    );

    expect(html).toContain("Cancelar reposição");
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain("<dialog");
    expect(html).toContain("24 horas ou mais");
    expect(html).toContain("volta para Disponível");
    expect(html).toContain("Abaixo de 24 horas");
    expect(html).toContain("o crédito é cancelado");
    expect(html).toContain('name="bookingId" value="booking-1"');

    const trigger = buttonMarkup(html, "Cancelar reposição");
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
    expect(source).toContain("router.refresh");
  });

  it("keeps the makeup unchanged when the cancel dialog is dismissed", () => {
    const html = renderToStaticMarkup(
      createElement(CancelMakeupActionView, { bookingId: "booking-1" }),
    );

    const cancel = buttonMarkup(html, "Manter reposição");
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
            "Reposição cancelada. Seu crédito voltou para Disponível e continua válido até o vencimento original.",
        },
      }),
    );
    expect(success).toContain('data-feedback="success"');
    expect(success).toContain(
      "Seu crédito voltou para Disponível e continua válido até o vencimento original.",
    );

    const error = renderToStaticMarkup(
      createElement(CancelMakeupActionView, {
        bookingId: "booking-1",
        state: {
          ok: false,
          message: "Esta reposição já começou e não pode ser cancelada.",
        },
      }),
    );
    expect(error).toContain('data-feedback="error"');
    expect(error).toContain(
      "Esta reposição já começou e não pode ser cancelada.",
    );
  });

  it("offers cancellation only for makeup bookings", () => {
    const fixed = renderToStaticMarkup(
      createElement(NoticeActionView, {
        classSlotId: "slot-1",
        date: "2026-12-22",
      }),
    );
    expect(fixed).not.toContain("Cancelar reposição");
    expect(fixed).not.toContain("Confirmar cancelamento");

    const makeup = renderToStaticMarkup(
      createElement(CancelMakeupAction, { bookingId: "booking-1" }),
    );
    expect(makeup).toContain("Cancelar reposição");
    expect(makeup).not.toContain("Avisar que não vou");
  });
});
