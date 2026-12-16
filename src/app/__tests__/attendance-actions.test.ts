import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => undefined }),
}));

import { AttendanceActions } from "../(admin)/grade/attendance-actions";
import type { GradeNotice } from "../(admin)/grade/agenda-overview";
import { buildAttendanceOptions } from "../../modules/credits/domain/attendance-options";

const baseProps = {
  classSessionId: "session-1",
  started: false,
  sessionStatus: "AGENDADA" as const,
  studioCancelled: 0,
  studioCredits: 0,
};

function notice(overrides: Partial<GradeNotice>): GradeNotice {
  return {
    id: "notice-1",
    name: "Ana",
    status: "CANCELADA",
    bookingType: "FIXED",
    accessChannel: null,
    creditId: "credit-1",
    creditStatus: "DISPONIVEL",
    creditExpiresAt: "30/12/2026",
    ...overrides,
  };
}

describe("attendance actions", () => {
  it("renders all eligible participant kinds without the public experimental", () => {
    const options = buildAttendanceOptions(
      [{ id: "fixed-1", name: "Ana Fixa" }],
      [
        {
          id: "makeup-1",
          name: "Bia Reposição",
          kind: "reposição",
          accessChannel: null,
          studentId: "makeup-student",
          bookingId: "makeup-booking",
        },
        {
          id: "experimental-booking",
          name: "Clara Experimental",
          kind: "experimental",
          accessChannel: null,
          studentId: "experimental-student",
          bookingId: "experimental-booking",
        },
        {
          id: "public-experimental",
          name: "Visitante Pública",
          kind: "experimental",
          accessChannel: null,
          studentId: null,
          bookingId: null,
        },
      ],
    );

    const html = renderToStaticMarkup(
      createElement(AttendanceActions, { ...baseProps, options, notices: [] }),
    );
    expect(html).toContain("Ana Fixa — Fixa");
    expect(html).toContain("Bia Reposição — Reposição");
    expect(html).toContain("Clara Experimental — Experimental");
    expect(html).not.toContain("Visitante Pública");
    expect(html).toContain('value="FIXED:fixed-1"');
    expect(html).toContain('value="BOOKING_ID:makeup-booking"');
    expect(html).toContain('value="BOOKING_ID:experimental-booking"');
  });

  it("disables notice submission when no participant is eligible", () => {
    const html = renderToStaticMarkup(
      createElement(AttendanceActions, { ...baseProps, options: [], notices: [] }),
    );

    expect(html).toContain("Nenhuma participante elegível");
    expect(html.match(/disabled=""/g)).toHaveLength(2);
  });

  it("shows returned cancelled and granted credit outcomes with withdraw actions", () => {
    const notices = [
      notice({
        id: "makeup-returned",
        bookingType: "MAKEUP",
        creditStatus: "DISPONIVEL",
      }),
      notice({
        id: "makeup-cancelled",
        bookingType: "MAKEUP",
        status: "FALTA",
        creditStatus: "CANCELADO",
      }),
      notice({
        id: "experimental-granted",
        bookingType: "EXPERIMENTAL",
        creditStatus: "DISPONIVEL",
      }),
    ];
    const html = renderToStaticMarkup(
      createElement(AttendanceActions, { ...baseProps, options: [], notices }),
    );
    const text = html.replace(/<[^>]*>/g, "");

    expect(text).toContain("Reposição: cancelamento, crédito devolvido, vence em 30/12/2026");
    expect(text).toContain("Reposição: falta, crédito cancelado, sem novo crédito");
    expect(text).toContain("Experimental: cancelamento, crédito gerado, vence em 30/12/2026");
    expect(html.match(/Retirar aviso/g)).toHaveLength(3);
  });

  it("shows an avulsa notice with status and the no-credit consequence", () => {
    const options = buildAttendanceOptions(
      [],
      [
        {
          id: "avulsa-1",
          name: "Carla Avulsa",
          kind: "avulsa",
          accessChannel: "WELLHUB",
          studentId: "avulsa-student",
          bookingId: "avulsa-booking",
        },
      ],
    );
    const notices = [
      notice({
        id: "avulsa-notice",
        name: "Carla Avulsa",
        status: "FALTA",
        bookingType: "SINGLE",
        accessChannel: "WELLHUB",
        creditId: null,
        creditStatus: null,
        creditExpiresAt: null,
      }),
    ];
    const html = renderToStaticMarkup(
      createElement(AttendanceActions, { ...baseProps, options, notices }),
    );
    const text = html.replace(/<[^>]*>/g, "");

    expect(text).toContain("Carla Avulsa — Avulsa (Wellhub): falta, sem crédito.");
    expect(text).toContain("Carla Avulsa — Avulsa · Wellhub");
    expect(html).toContain('value="BOOKING_ID:avulsa-booking"');
    expect(html).toContain("Retirar aviso");
  });

  it("hides the avulsa withdraw action after the occurrence starts", () => {
    const notices = [
      notice({
        id: "avulsa-notice",
        status: "CANCELADA",
        bookingType: "SINGLE",
        accessChannel: "STUDIO",
        creditId: null,
        creditStatus: null,
        creditExpiresAt: null,
      }),
    ];
    const html = renderToStaticMarkup(
      createElement(AttendanceActions, { ...baseProps, started: true, options: [], notices }),
    );

    const text = html.replace(/<[^>]*>/g, "");
    expect(text).toContain("Avulsa (Estúdio): cancelamento, sem crédito.");
    expect(html).not.toContain("Retirar aviso");
  });
});
