import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { listOccurrences } from "../../modules/bookings/services/occurrences";
import AdminGradePage from "../(admin)/grade/page";

vi.mock("../../db", () => ({ db: {} }));
vi.mock("../../modules/bookings/services/occurrences", () => ({
  listOccurrences: vi.fn(),
}));

describe("Agenda failure states", () => {
  it("keeps the agenda error and retry distinct from the empty list", async () => {
    vi.mocked(listOccurrences).mockRejectedValue(new Error("database secret"));

    const html = renderToStaticMarkup(await AdminGradePage({
      searchParams: Promise.resolve({ view: "dia", data: "2026-12-01" }),
    }));

    expect(html).toContain("Não foi possível carregar a agenda");
    expect(html).toContain("Tentar de novo");
    expect(html).toContain('href="/grade?view=dia&amp;data=2026-12-01"');
    expect(html).toContain('data-state="error"');
    expect(html).not.toContain("Nenhuma aula neste dia");
    expect(html).not.toContain("database secret");
  });
});
