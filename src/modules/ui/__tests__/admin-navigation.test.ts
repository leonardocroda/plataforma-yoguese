import { describe, expect, it } from "vitest";

import {
  ADMIN_MORE_NAV,
  ADMIN_NAV_ACTIVE_CLASS,
  ADMIN_NAV_IDLE_CLASS,
  ADMIN_PRIMARY_NAV,
  ADMIN_SIDEBAR_GROUPS,
  adminNavItemState,
  isAdminNavActive,
} from "../admin-navigation";

// Contrato: T3 e AMF-02..AMF-05. O modelo e a unica fonte de rotulos e de
// estado ativo; a view nao decide sozinha qual destino esta atual.
describe("admin navigation", () => {
  it("exposes exactly four bottom destinations with the design labels", () => {
    expect(ADMIN_PRIMARY_NAV.map((item) => item.label)).toEqual([
      "Agenda",
      "Alunas",
      "Experimentais",
      "Mais",
    ]);
    expect(ADMIN_PRIMARY_NAV.map((item) => item.href)).toEqual([
      "/grade",
      "/alunos",
      "/experimentais",
      "/mais",
    ]);
    expect(ADMIN_PRIMARY_NAV).toHaveLength(4);
  });

  it("exposes the sidebar groups and their destinations in design order", () => {
    expect(ADMIN_SIDEBAR_GROUPS.map((group) => group.label)).toEqual([
      "Pessoas",
      "Estúdio",
    ]);
    expect(ADMIN_SIDEBAR_GROUPS[0].items.map((item) => item.label)).toEqual([
      "Alunas",
      "Experimentais",
      "Créditos",
    ]);
    expect(ADMIN_SIDEBAR_GROUPS[1].items.map((item) => item.label)).toEqual([
      "Turmas e modalidades",
      "Planos",
      "Feriados e recessos",
    ]);
    expect(ADMIN_SIDEBAR_GROUPS.flatMap((group) => group.items)).toHaveLength(6);
  });

  it("keeps child routes under the parent destination and credits under Mais", () => {
    expect(isAdminNavActive("/alunos/abc", "/alunos")).toBe(true);
    expect(isAdminNavActive("/alunos", "/alunos")).toBe(true);
    expect(isAdminNavActive("/experimentais/abc", "/experimentais")).toBe(true);
    expect(isAdminNavActive("/creditos", "/mais")).toBe(true);
    expect(isAdminNavActive("/creditos/abc", "/mais")).toBe(true);

    expect(isAdminNavActive("/alunosx", "/alunos")).toBe(false);
    expect(isAdminNavActive("/alunos/abc", "/experimentais")).toBe(false);
    expect(isAdminNavActive("/grade", "/mais")).toBe(false);
  });

  it("never matches an admin destination from the site root", () => {
    const destinations = [
      ...ADMIN_PRIMARY_NAV,
      ...ADMIN_MORE_NAV,
    ];
    for (const destination of destinations) {
      expect(isAdminNavActive("/", destination.href), destination.label).toBe(
        false,
      );
    }
  });

  it("returns the active class and aria-current together", () => {
    expect(adminNavItemState("/creditos/abc", "/mais")).toEqual({
      active: true,
      className: ADMIN_NAV_ACTIVE_CLASS,
      "aria-current": "page",
    });
    expect(adminNavItemState("/planos", "/alunos")).toEqual({
      active: false,
      className: ADMIN_NAV_IDLE_CLASS,
      "aria-current": undefined,
    });
    expect(ADMIN_NAV_ACTIVE_CLASS).not.toBe(ADMIN_NAV_IDLE_CLASS);
    expect(ADMIN_NAV_ACTIVE_CLASS).toContain("bg-[var(--pessego)]");
  });
});
