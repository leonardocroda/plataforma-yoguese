import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { GradeOccurrence } from "../(admin)/grade/agenda-overview";
import { OccurrenceDetail } from "../(admin)/grade/occurrence-detail";

const occurrence: GradeOccurrence = {
  key: "slot-1|2026-12-01",
  classSlotId: "slot-1",
  classSessionId: "session-1",
  date: "2026-12-01",
  startTime: "19:00",
  endTime: "20:00",
  classTypeName: "Yoga Clássico",
  capacity: 8,
  sessionStatus: "AGENDADA",
  classBlocked: false,
  fixedCount: 1,
  makeupCount: 0,
  experimentalCount: 0,
  singleCount: 0,
  availableSpots: 4,
  fixedStudents: [],
  attendanceOptions: [],
  participants: [],
  notices: [],
  studioCancelled: 0,
  studioCredits: 0,
  started: false,
};

describe("OccurrenceDetail", () => {
  it("shows the Avulsa chip with the channel", () => {
    const html = renderToStaticMarkup(
      createElement(OccurrenceDetail, {
        occurrence: {
          ...occurrence,
          participants: [
            {
              id: "avulsa-1",
              name: "Carla Wellhub",
              kind: "avulsa",
              accessChannel: "WELLHUB",
              studentId: "avulsa-1",
              bookingId: "booking-1",
            },
            {
              id: "avulsa-2",
              name: "Bia TotalPass",
              kind: "avulsa",
              accessChannel: "TOTALPASS",
              studentId: "avulsa-2",
              bookingId: "booking-2",
            },
            {
              id: "avulsa-3",
              name: "Ana Estúdio",
              kind: "avulsa",
              accessChannel: "STUDIO",
              studentId: "avulsa-3",
              bookingId: "booking-3",
            },
            {
              id: "fixed-1",
              name: "Duda Fixa",
              kind: "fixo",
              accessChannel: null,
              studentId: "fixed-1",
              bookingId: null,
            },
          ],
        },
        view: "dia",
        date: "2026-12-01",
      }),
    );

    expect(html).toContain(">Avulsa · Wellhub</span>");
    expect(html).toContain(">Avulsa · TotalPass</span>");
    expect(html).toContain(">Avulsa · Estúdio</span>");
    expect(html).toContain(">Fixa</span>");
    expect(html).toContain("/alunos/avulsa-1?from=");
  });
});
