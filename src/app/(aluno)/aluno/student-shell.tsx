"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "../../../modules/ui/components/kit";

/**
 * Casca da area do aluno (ALU-24, ALU-30): navegacao no topo no desktop e
 * barra inferior no mobile, com estado ativo em `aria-current` e a acao
 * "Sair" sempre acessivel. Os links leem o mesmo modelo nas duas larguras.
 */

export const STUDENT_NAV = [
  { id: "home", href: "/aluno", label: "Home" },
  { id: "calendario", href: "/aluno/calendario", label: "Meu calendário" },
  { id: "creditos", href: "/aluno/creditos", label: "Meus créditos" },
  { id: "perfil", href: "/aluno/perfil", label: "Meu perfil" },
] as const;

export type StudentNavItem = (typeof STUDENT_NAV)[number];

export function isStudentNavActive(pathname: string, href: string): boolean {
  if (href === "/aluno") {
    return pathname === "/aluno" || pathname === "/aluno/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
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
    <div className="min-h-screen overflow-x-clip bg-[var(--papel)]">
      <header className="sticky top-0 z-30 border-b border-[var(--linha)] bg-[var(--pena)]">
        <div className="mx-auto flex min-h-[56px] w-full max-w-[1120px] items-center justify-between gap-3 px-4 sm:px-6 lg:min-h-[68px] lg:gap-6 lg:px-8">
          <Link
            href="/aluno"
            className="flex-none rounded-[var(--r-sm)] text-[18px] font-extrabold tracking-[-0.03em] focus-visible:shadow-[var(--foco)] focus-visible:outline-none"
          >
            Yogue-se
          </Link>

          <nav
            aria-label="Navegação do aluno"
            className="hidden min-w-0 flex-1 lg:block"
          >
            <ul className="flex items-center gap-1">
              {STUDENT_NAV.map((item) => (
                <TopItem key={item.id} item={item} pathname={pathname} />
              ))}
            </ul>
          </nav>

          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <span
              aria-label={studentName ? `Aluno: ${studentName}` : "Área do aluno"}
              className="flex size-8 flex-none items-center justify-center rounded-full border border-[var(--preto)] bg-[var(--pessego-claro)] text-[11px] font-bold"
            >
              {initials}
            </span>
            <span className="hidden min-w-0 truncate text-[13px] text-[color:var(--cinza)] sm:inline">
              {studentName}
            </span>
            <form action={logoutAction} className="flex-none">
              <Button type="submit" variant="txt" small>
                Sair
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1120px] min-w-0 px-4 pb-[calc(84px+env(safe-area-inset-bottom))] pt-5 sm:px-6 lg:px-8 lg:pb-14 lg:pt-7">
        {children}
      </main>

      <nav
        aria-label="Navegação inferior do aluno"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--linha)] bg-[var(--pena)] pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto grid h-[72px] max-w-[520px] grid-cols-4 px-1">
          {STUDENT_NAV.map((item) => (
            <BottomItem key={item.id} item={item} pathname={pathname} />
          ))}
        </ul>
      </nav>
    </div>
  );
}

function linkClasses(active: boolean): string {
  return active
    ? "bg-[var(--pessego-claro)] text-[var(--preto)]"
    : "text-[color:var(--grafite)]";
}

function TopItem({
  item,
  pathname,
}: {
  item: StudentNavItem;
  pathname: string;
}) {
  const active = isStudentNavActive(pathname, item.href);

  return (
    <li data-student-nav-top={item.id} className="flex">
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-[var(--r-pill)] px-3 text-[14px] font-semibold transition-colors focus-visible:shadow-[var(--foco)] focus-visible:outline-none ${linkClasses(active)}`}
      >
        {item.label}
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
  const active = isStudentNavActive(pathname, item.href);

  return (
    <li data-student-nav={item.id} className="flex min-w-0">
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`flex min-h-11 w-full min-w-0 items-center justify-center rounded-[var(--r-md)] px-1 text-center text-[11px] font-semibold leading-tight focus-visible:shadow-[var(--foco)] focus-visible:outline-none ${linkClasses(active)}`}
      >
        <span className="min-w-0 break-words">{item.label}</span>
      </Link>
    </li>
  );
}
