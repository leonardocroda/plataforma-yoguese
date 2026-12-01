import type { IconName } from "./components/icon";

// Modelo unico da navegacao administrativa. Sidebar, barra inferior e menu
// "Mais" leem daqui - rota, rotulo, icone e estado ativo nao sao repetidos em
// cada tela. O href de "Mais" e uma chave de correspondencia: o destino real e
// um botao que abre o dialogo, nao um link.
export type AdminNavItem = {
  id:
    | "agenda"
    | "alunas"
    | "experimentais"
    | "mais"
    | "creditos"
    | "turmas"
    | "planos"
    | "feriados";
  label: string;
  href: string;
  icon: IconName;
};

export type AdminNavGroup = {
  label: "Pessoas" | "Estúdio";
  items: AdminNavItem[];
};

export const ADMIN_PRIMARY_NAV: AdminNavItem[] = [
  { id: "agenda", label: "Agenda", href: "/grade", icon: "agenda" },
  { id: "alunas", label: "Alunas", href: "/alunos", icon: "alunas" },
  {
    id: "experimentais",
    label: "Experimentais",
    href: "/experimentais",
    icon: "experimentais",
  },
  { id: "mais", label: "Mais", href: "/mais", icon: "mais" },
];

export const ADMIN_MORE_NAV: AdminNavItem[] = [
  { id: "creditos", label: "Créditos", href: "/creditos", icon: "creditos" },
  {
    id: "turmas",
    label: "Turmas e modalidades",
    href: "/turmas",
    icon: "turmas",
  },
  { id: "planos", label: "Planos", href: "/planos", icon: "planos" },
  {
    id: "feriados",
    label: "Feriados e recessos",
    href: "/feriados",
    icon: "feriados",
  },
];

export const ADMIN_SIDEBAR_AGENDA = ADMIN_PRIMARY_NAV[0];

export const ADMIN_SIDEBAR_GROUPS: AdminNavGroup[] = [
  {
    label: "Pessoas",
    items: [
      ADMIN_PRIMARY_NAV[1],
      ADMIN_PRIMARY_NAV[2],
      ADMIN_MORE_NAV[0],
    ],
  },
  {
    label: "Estúdio",
    items: [ADMIN_MORE_NAV[1], ADMIN_MORE_NAV[2], ADMIN_MORE_NAV[3]],
  },
];

export const ADMIN_NAV_ACTIVE_CLASS =
  "bg-[var(--pessego)] font-semibold text-[color:var(--preto)]";
export const ADMIN_NAV_IDLE_CLASS = "text-[color:var(--grafite)]";

function normalize(path: string): string {
  const clean = path.split(/[?#]/, 1)[0].replace(/\/+$/, "");
  return clean || "/";
}

function matchesPath(pathname: string, href: string): boolean {
  const path = normalize(pathname);
  const target = normalize(href);
  if (path === "/" || target === "/") return false;
  return path === target || path.startsWith(`${target}/`);
}

export function isAdminNavActive(pathname: string, href: string): boolean {
  if (normalize(href) === "/mais") {
    return ADMIN_MORE_NAV.some((item) => matchesPath(pathname, item.href));
  }
  return matchesPath(pathname, href);
}

export function adminNavItemState(pathname: string, href: string) {
  const active = isAdminNavActive(pathname, href);
  return {
    active,
    className: active ? ADMIN_NAV_ACTIVE_CLASS : ADMIN_NAV_IDLE_CLASS,
    "aria-current": active ? ("page" as const) : undefined,
  };
}
