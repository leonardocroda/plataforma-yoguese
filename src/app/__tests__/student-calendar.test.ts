import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  usePathname: () => "/aluno/calendario",
}));
vi.mock("../../modules/student-area/actions", () => ({
  notifyFixedAbsenceAction: vi.fn(),
  cancelMakeupAction: vi.fn(),
  bookMakeupAction: vi.fn(),
}));

import { StudentCalendarFrame } from "../(aluno)/aluno/calendario/student-calendar-view";
import type { StudentCalendarOccurrence } from "../../modules/student-area/domain/calendar";

// ALUV-22, ALUV-23, ALUV-53 a ALUV-57: o calendario carregado usa a agenda
// completa do estudio, sem corte de 20 aulas nem as listas legadas de proximas
// aulas/historico, e entrega os dias sanitizados a vista ativa.

const occurrences: StudentCalendarOccurrence[] = Array.from(
  { length: 25 },
  (_, index) => {
    const hour = String(6 + Math.floor(index / 4)).padStart(2, "0");
    const minute = String((index % 4) * 15).padStart(2, "0");
    return {
      key: `slot-${String(index).padStart(2, "0")}:2026-12-24`,
      classSlotId: `slot-${String(index).padStart(2, "0")}`,
      date: "2026-12-24",
      startTime: `${hour}:${minute}:00`,
      endTime: `${hour}:${minute}:00`,
      classTypeName: `Modalidade ${index + 1}`,
      capacity: 8,
      own: false,
      ownTypeLabel: null,
      status: "AGENDADA" as const,
      statusLabel: "Agendada" as const,
      occupancy: {
        fixedCount: 4,
        makeupCount: 0,
        experimentalCount: 0,
        singleCount: 0,
        availableSpots: 4,
        capacity: 8,
        ownType: null,
      },
      noticeState: "none" as const,
      notice: null,
      cancelMakeupBookingId: null,
      makeupOption: null,
    };
  },
);

describe("student calendar complete studio coverage", () => {
  it("renders every occurrence beyond 20 in Dia with no legacy list sections", () => {
    const html = renderToStaticMarkup(
      createElement(StudentCalendarFrame, {
        window: {
          view: "dia",
          date: "2026-12-24",
          from: "2026-12-24",
          to: "2026-12-24",
        },
        today: "2026-12-25",
        days: [
          {
            date: "2026-12-24",
            occurrences,
            ownCount: 0,
            eligibleOptionCount: 0,
          },
        ],
      }),
    );

    expect(html.match(/data-calendar-card="day"/g) ?? []).toHaveLength(25);
    expect(html).toContain("Modalidade 1");
    expect(html).toContain("Modalidade 25");
    expect(html).not.toContain("Próximas aulas");
    expect(html).not.toContain("Histórico");
    expect(html).not.toContain("Reposição");
    expect(html).not.toContain("Experimental");
    expect(html).not.toContain("Avulsa");
    expect(html).not.toContain("Repor");
    expect(html).not.toContain("Agendar reposição");
  });
});
