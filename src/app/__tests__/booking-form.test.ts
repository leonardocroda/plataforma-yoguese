import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => undefined }),
}));

import { BookingForm } from "../(admin)/grade/booking-form";

describe("BookingForm", () => {
  it("offers the Avulsa type and the required channel select", () => {
    const html = renderToStaticMarkup(
      createElement(BookingForm, {
        students: [],
        classSlotId: "slot-1",
        date: "2026-12-22",
        creditsByStudent: {},
        quando: "Terça, 22 de dezembro",
        initialType: "SINGLE",
      }),
    );

    expect(html).toContain('value="SINGLE"');
    expect(html).toContain(">Avulsa</option>");
    expect(html).toContain('id="grade-canal"');
    expect(html).toContain('name="accessChannel"');
    expect(html).toMatch(/<select[^>]*name="accessChannel"[^>]*required=""/);
    for (const [value, label] of [
      ["STUDIO", "Estúdio"],
      ["WELLHUB", "Wellhub"],
      ["TOTALPASS", "TotalPass"],
    ]) {
      expect(html).toContain(`value="${value}"`);
      expect(html).toContain(`>${label}</option>`);
    }
  });
});
