import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const pathnameMock = vi.hoisted(() => ({ current: "/grade" }));
vi.mock("next/navigation", () => ({
  usePathname: () => pathnameMock.current,
}));

import { AdminNavigation } from "../components/admin-navigation";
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
function render(pathname: string): string {
  pathnameMock.current = pathname;
  return renderToStaticMarkup(
    createElement(AdminNavigation, {
      adminName: "Admin Yogue-se",
      logoutAction: async () => {},
    }),
  );
}

function parts(html: string) {
  const marker = 'aria-label="Navegação principal"';
  const split = html.indexOf(marker);
  return { sidebar: html.slice(0, split), bottom: html.slice(split) };
}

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

  it("renders the sidebar groups in design order", () => {
    const { sidebar } = parts(render("/grade"));
    const labels = [
      "Agenda",
      "Pessoas",
      "Alunas",
      "Experimentais",
      "Créditos",
      "Estúdio",
      "Turmas e modalidades",
      "Planos",
      "Feriados e recessos",
    ];
    const positions = labels.map((label) => sidebar.indexOf(label));
    for (const [index, position] of positions.entries()) {
      expect(position, labels[index]).toBeGreaterThan(-1);
      if (index > 0) expect(position).toBeGreaterThan(positions[index - 1]);
    }
  });

  it("renders exactly the four bottom destinations", () => {
    const { bottom } = parts(render("/grade"));
    const ids = [...bottom.matchAll(/data-admin-nav="([^"]+)"/g)].map(
      (match) => match[1],
    );
    expect(ids).toEqual(["agenda", "alunas", "experimentais", "mais"]);
    expect(bottom).toContain(">Agenda</span>");
    expect(bottom).toContain(">Alunas</span>");
    expect(bottom).toContain(">Experimentais</span>");
    expect(bottom).toContain('aria-haspopup="dialog"');
    expect(bottom).toContain(">Mais</span>");
  });

  it("marks the active destination visually and with aria-current", () => {
    const { sidebar, bottom } = parts(render("/alunos/abc"));

    // Uma unica secao ativa em cada navegacao.
    expect(sidebar.match(/aria-current="page"/g)).toHaveLength(1);
    expect(bottom.match(/aria-current="page"/g)).toHaveLength(1);
    expect(sidebar.split(ADMIN_NAV_ACTIVE_CLASS)).toHaveLength(2);
    expect(bottom.split(ADMIN_NAV_ACTIVE_CLASS)).toHaveLength(2);

    const sidebarAlunas = sidebar.match(/<a[^>]*href="\/alunos"[^>]*>/)?.[0];
    const bottomAlunas = bottom.match(/<a[^>]*href="\/alunos"[^>]*>/)?.[0];
    for (const link of [sidebarAlunas, bottomAlunas]) {
      expect(link).toContain('aria-current="page"');
      expect(link).toContain(ADMIN_NAV_ACTIVE_CLASS);
    }

    // A rota filha nao ativa os outros destinos.
    expect(bottom).not.toMatch(/<a[^>]*href="\/grade"[^>]*aria-current/);
    expect(bottom).not.toMatch(
      /<a[^>]*href="\/experimentais"[^>]*aria-current/,
    );

    // "Creditos" pertence a "Mais" na barra inferior.
    const creditos = parts(render("/creditos")).bottom;
    const maisItem = creditos.match(
      /<li data-admin-nav="mais"[^>]*>/,
    )?.[0];
    expect(maisItem).toContain('aria-current="page"');
    expect(maisItem).toContain(ADMIN_NAV_ACTIVE_CLASS);

    // O site publico nao acende nenhum destino administrativo.
    const site = parts(render("/")).bottom;
    expect(site).not.toContain('aria-current="page"');
  });
});
