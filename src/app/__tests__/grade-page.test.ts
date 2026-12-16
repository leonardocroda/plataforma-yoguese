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

  it("passes singleCount from the read model to the summary and ducks", async () => {
    vi.mocked(listOccurrences).mockResolvedValue({
      ok: true,
      value: [{
        classSlotId: "slot-1",
        date: "2026-12-01",
        sessionId: "session-1",
        sessionStatus: "AGENDADA",
        classTypeId: "type-1",
        classTypeName: "Yoga Clássico",
        weekday: 3,
        startTime: "19:00",
        endTime: "20:00",
        capacity: 8,
        composition: {
          fixedCount: 1,
          makeupCount: 0,
          experimentalCount: 0,
          singleCount: 2,
          total: 3,
          availableSpots: 5,
        },
        fixedStudents: [],
        participants: [],
        notices: [],
        classBlocked: false,
        blockSource: null,
        studioCancelled: 0,
        studioCredits: 0,
        credits: [],
      }],
    });

    const html = renderToStaticMarkup(await AdminGradePage({
      searchParams: Promise.resolve({
        view: "dia",
        data: "2026-12-01",
        ocorrencia: "slot-1|2026-12-01",
      }),
    }));

    expect(html).toContain("1 fixas · 2 avulsas");
    expect(html.match(/class="pato eu"/g)).toHaveLength(2);
  });
});
