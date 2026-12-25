"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { IconName } from "../../../modules/ui/components/icon";
import { Icon } from "../../../modules/ui/components/icon";
import { Button } from "../../../modules/ui/components/kit";
import { StudentAvatarMenu } from "./student-avatar-menu";

/**
 * Casca da area do aluno (ALUV-01, ALUV-02, ALUV-04, ALUV-05, ALUV-06,
 * ALUV-07, ALUV-08, ALUV-10, ALUV-44, ALUV-46 a ALUV-48, ALUV-53 a ALUV-55):
 * mesma medida do admin. Sidebar de 232px a partir de 1024px, cabecalho
 * compacto de 60px com avatar e barra inferior de 72px abaixo disso. Os dois
 * modelos visiveis leem o mesmo destino ativo, inclusive subrotas.
 */

export const STUDENT_NAV = [
  { id: "home", href: "/aluno", label: "Home", icon: "home" },
  {
    id: "calendario",
    href: "/aluno/calendario",
    label: "Meu calendário",
    icon: "agenda",
  },
  {
    id: "creditos",
    href: "/aluno/creditos",
    label: "Meus créditos",
    icon: "creditos",
  },
  {
    id: "perfil",
    href: "/aluno/perfil",
    label: "Meu perfil",
    icon: "perfil",
  },
] as const satisfies readonly {
  id: string;
  href: string;
  label: string;
  icon: IconName;
}[];

export type StudentNavItem = (typeof STUDENT_NAV)[number];

const STUDENT_NAV_ACTIVE_CLASS =
  "bg-[var(--pessego)] font-semibold text-[color:var(--preto)]";
const STUDENT_NAV_IDLE_CLASS = "text-[color:var(--grafite)]";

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

export function isStudentNavActive(pathname: string, href: string): boolean {
  const path = normalize(pathname);
  const target = normalize(href);
  if (target === "/aluno") {
    return path === "/aluno" || path.startsWith("/aluno/repor");
  }
  return matchesPath(pathname, href);
}

function studentNavItemState(pathname: string, item: StudentNavItem) {
  const active = isStudentNavActive(pathname, item.href);
  return {
    active,
    className: active ? STUDENT_NAV_ACTIVE_CLASS : STUDENT_NAV_IDLE_CLASS,
    "aria-current": active ? ("page" as const) : undefined,
  };
}

export function StudentShell({
  studentName,
  logoutAction,
  children,
}: {
  studentName: string;
  logoutAction: () => void | Promise<void>;
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const initials = studentName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--papel)] lg:flex">
      <aside
        aria-label="Navegação do aluno"
        className="sticky top-0 hidden h-screen w-[232px] flex-none flex-col border-r border-[var(--linha)] bg-[var(--pena)] px-4 py-6 lg:flex"
      >
        <Link
          href="/aluno"
          className="rounded-[var(--r-sm)] px-3 text-[18px] font-extrabold tracking-[-0.03em] text-[color:var(--preto)] focus-visible:shadow-[var(--foco)] focus-visible:outline-none"
        >
          Yogue-se
        </Link>

        <nav aria-label="Destinos do aluno" className="mt-7">
          <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[color:var(--cinza)]">
            Sua área
          </p>
          <ul className="flex flex-col gap-1">
            {STUDENT_NAV.map((item) => (
              <SidebarItem key={item.id} item={item} pathname={pathname} />
            ))}
          </ul>
        </nav>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--linha)] pt-4">
          <span className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className="flex size-8 flex-none items-center justify-center rounded-full border border-[var(--preto)] bg-[var(--pessego-claro)] text-[11px] font-bold"
            >
              {initials}
            </span>
            <span className="min-w-0 truncate text-[12px] text-[color:var(--cinza)]">
              {studentName}
            </span>
          </span>
          <form action={logoutAction} className="flex-none">
            <Button type="submit" variant="txt" small>
              Sair
            </Button>
          </form>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header
          data-student-mobile-header="true"
          className="flex h-[60px] items-center justify-between border-b border-[var(--linha)] bg-[var(--pena)] px-4 lg:hidden"
        >
          <Link
            href="/aluno"
            className="flex-none rounded-[var(--r-sm)] text-[18px] font-extrabold tracking-[-0.03em] focus-visible:shadow-[var(--foco)] focus-visible:outline-none"
          >
            Yogue-se
          </Link>
          <StudentAvatarMenu
            studentName={studentName}
            logoutAction={logoutAction}
          />
        </header>

        <main className="mx-auto w-full max-w-[1440px] min-w-0 px-4 pb-[calc(72px+env(safe-area-inset-bottom)+24px)] pt-[22px] sm:px-8 lg:px-8 lg:pb-14 lg:pt-[30px]">
          {children}
        </main>
      </div>

      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--linha)] bg-[var(--pena)] px-2 pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto grid h-[72px] max-w-[520px] grid-cols-4">
          {STUDENT_NAV.map((item) => (
            <BottomItem key={item.id} item={item} pathname={pathname} />
          ))}
        </ul>
      </nav>
    </div>
  );
}

function SidebarItem({
  item,
  pathname,
}: {
  item: StudentNavItem;
  pathname: string;
}) {
  const state = studentNavItemState(pathname, item);

  return (
    <li data-student-nav-sidebar={item.id} className="flex">
      <Link
        href={item.href}
        aria-current={state["aria-current"]}
        className={`flex min-h-11 w-full items-center gap-3 rounded-[var(--r-md)] px-3 text-[14.5px] focus-visible:shadow-[var(--foco)] focus-visible:outline-none ${state.className}`}
      >
        <Icon name={item.icon} />
        <span>{item.label}</span>
      </Link>
    </li>
  );
}

function BottomItem({
  item,
  pathname,
}: {
  item: StudentNavItem;
  pathname: string;
}) {
  const state = studentNavItemState(pathname, item);

  return (
    <li data-student-nav={item.id} className="flex min-w-0">
      <Link
        href={item.href}
        aria-current={state["aria-current"]}
        className={`flex min-h-11 w-full min-w-0 flex-col items-center justify-center gap-1 rounded-[var(--r-md)] px-1 text-center text-[12px] focus-visible:shadow-[var(--foco)] focus-visible:outline-none ${state.className}`}
      >
        <Icon name={item.icon} />
        <span className="max-w-full break-words leading-tight">{item.label}</span>
      </Link>
    </li>
  );
}
