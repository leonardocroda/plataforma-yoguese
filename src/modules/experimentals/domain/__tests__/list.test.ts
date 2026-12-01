import { describe, expect, it } from "vitest";

import {
  buildExperimentalBoard,
  parseExperimentalBoardParams,
  partitionExperimentals,
  type ExperimentalBoardRecord,
} from "../list";

function request(
  id: string,
  status: ExperimentalBoardRecord["status"],
  date: string,
  phoneNormalized = "11988887777",
): ExperimentalBoardRecord {
  return {
    id,
    status,
    phoneNormalized,
    occurrence: { date, startTime: "19:00:00" },
  };
}

describe("experimental board", () => {
  it("partitions pending, upcoming and history on the studio date boundary", () => {
    // 02:30 UTC ainda e 01/06 as 23:30 em America/Sao_Paulo, nao 02/06.
    const now = new Date("2026-06-02T02:30:00.000Z");
    const items = [
      request("pending-past", "PENDENTE", "2026-05-31"),
      request("approved-yesterday", "APROVADA", "2026-05-31"),
      request("approved-today", "APROVADA", "2026-06-01"),
      request("approved-tomorrow", "APROVADA", "2026-06-02"),
      request("refused", "RECUSADA", "2026-06-02"),
      request("cancelled", "CANCELADA_COM_DIREITO", "2026-06-02"),
      request("no-show", "FALTA", "2026-06-02"),
      request("duplicate", "DUPLICADA", "2026-06-02"),
      request("converted", "CONVERTIDA", "2026-06-02"),
    ];

    const board = partitionExperimentals(items, now);

    expect(board.pending.map((item) => item.id)).toEqual(["pending-past"]);
    expect(board.upcoming.map((item) => item.id)).toEqual([
      "approved-today",
      "approved-tomorrow",
    ]);
    expect(board.history.map((item) => item.id)).toEqual([
      "approved-yesterday",
      "refused",
      "cancelled",
      "no-show",
      "duplicate",
      "converted",
    ]);
  });

  it("selects each URL view and falls back safely for invalid params", () => {
    const now = new Date("2026-06-01T12:00:00.000Z");
    const items = [
      request("pending", "PENDENTE", "2026-06-01"),
      request("upcoming", "APROVADA", "2026-06-02"),
      request("history", "RECUSADA", "2026-06-02"),
    ];

    expect(
      buildExperimentalBoard(items, parseExperimentalBoardParams({}), now).items.map(
        (item) => item.id,
      ),
    ).toEqual(["pending", "upcoming"]);
    expect(
      buildExperimentalBoard(
        items,
        parseExperimentalBoardParams({ visao: "pendentes" }),
        now,
      ).items.map((item) => item.id),
    ).toEqual(["pending"]);
    expect(
      buildExperimentalBoard(
        items,
        parseExperimentalBoardParams({ visao: "proximas" }),
        now,
      ).items.map((item) => item.id),
    ).toEqual(["upcoming"]);
    expect(
      buildExperimentalBoard(
        items,
        parseExperimentalBoardParams({ visao: "historico" }),
        now,
      ).items.map((item) => item.id),
    ).toEqual(["history"]);
    expect(
      buildExperimentalBoard(
        items,
        parseExperimentalBoardParams({ visao: "todas" }),
        now,
      ).items.map((item) => item.id),
    ).toEqual(["pending", "upcoming", "history"]);
    expect(parseExperimentalBoardParams({ visao: "invalida" })).toEqual({
      view: "agora",
    });
    expect(parseExperimentalBoardParams({ visao: ["historico"] })).toEqual({
      view: "agora",
    });
    expect(parseExperimentalBoardParams({ telefone: "abc" })).toEqual({
      view: "agora",
    });
  });

  it("returns every phone attempt without applying the selected view", () => {
    const now = new Date("2026-06-01T12:00:00.000Z");
    const items = [
      request("pending", "PENDENTE", "2026-06-01"),
      request("past", "APROVADA", "2026-05-01"),
      request("duplicate", "DUPLICADA", "2026-06-02"),
      request("other-phone", "RECUSADA", "2026-06-02", "11977776666"),
    ];
    const query = parseExperimentalBoardParams({
      visao: "proximas",
      telefone: "+55 (11) 98888-7777",
    });

    const board = buildExperimentalBoard(items, query, now);

    expect(board.items.map((item) => item.id)).toEqual([
      "pending",
      "past",
      "duplicate",
    ]);
    expect(board.pending).toEqual([]);
    expect(board.upcoming).toEqual([]);
    expect(board.history).toEqual([]);
  });
});
