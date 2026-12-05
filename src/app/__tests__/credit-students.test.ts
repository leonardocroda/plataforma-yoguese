import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => undefined }),
}));

import { CreditList } from "../(admin)/creditos/credit-list";
import { CreditStudentSelect } from "../(admin)/creditos/credit-forms";
import type { StudentCredit } from "../../modules/credits/services/credits";

describe("credit students", () => {
  it("offers experimental students in the credit workspace", () => {
    const pageSource = readFileSync("src/app/(admin)/creditos/page.tsx", "utf8");
    expect(pageSource).toContain("listCreditStudents");
    expect(pageSource).not.toContain("listActiveStudents");

    const html = renderToStaticMarkup(
      createElement(CreditStudentSelect, {
        id: "credit-student",
        students: [
          { id: "active-1", name: "Ana Ativa" },
          { id: "experimental-1", name: "Clara Experimental" },
        ],
      }),
    );
    expect(html).toContain('value="active-1"');
    expect(html).toContain('value="experimental-1"');
    expect(html).toContain("Clara Experimental");
  });

  it("keeps the experimental credit source visible in the wallet", () => {
    const credit: StudentCredit = {
      id: "experimental-credit",
      studentId: "experimental-1",
      source: "CANCELAMENTO_AULA_EXPERIMENTAL",
      sourceBookingId: "experimental-booking",
      sourceSessionId: "session-1",
      generatedAt: new Date("2026-12-05T12:00:00Z"),
      expiresAt: new Date("2027-01-04T02:59:59.999Z"),
      status: "DISPONIVEL",
      persistedStatus: "DISPONIVEL",
      usedBookingId: null,
      adminLabel: "Admin Yogue-se",
      transactions: [],
    };

    const html = renderToStaticMarkup(
      createElement(CreditList, {
        studentId: "experimental-1",
        studentName: "Clara Experimental",
        credits: [credit],
      }),
    );
    expect(html).toContain("Cancelamento de aula experimental");
    expect(html).toContain("Disponível");
    expect(html).toContain("Créditos de Clara Experimental");
  });
});
