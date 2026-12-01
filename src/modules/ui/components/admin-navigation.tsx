"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  ADMIN_PRIMARY_NAV,
  ADMIN_SIDEBAR_AGENDA,
  ADMIN_SIDEBAR_GROUPS,
  adminNavItemState,
  type AdminNavItem,
} from "../admin-navigation";
import { Icon } from "./icon";
import { Button } from "./kit";
import { MoreMenu } from "./more-menu";

// Navegacao responsiva do admin: sidebar no desktop e barra inferior compacta
// no mobile/tablet estreito. As duas leem o mesmo modelo (T3), inclusive o
// estado ativo, para que a rota e `aria-current` nunca divirjam.
export function AdminNavigation({
  adminName,
  logoutAction,
}: {
  adminName: string;
  logoutAction: () => void | Promise<void>;
}) {
  const pathname = usePathname() ?? "";

  return (
    <>
      <aside
        aria-label="Navegação administrativa"
        className="sticky top-0 hidden h-screen w-[232px] flex-none flex-col border-r border-[var(--linha)] bg-[var(--pena)] px-4 py-6 lg:flex"
      >
        <span className="px-3 text-[18px] font-extrabold tracking-[-0.03em]">
          Yogue-se
        </span>

        <div className="mt-7">
          <SidebarLink item={ADMIN_SIDEBAR_AGENDA} pathname={pathname} />
        </div>

        {ADMIN_SIDEBAR_GROUPS.map((group) => (
          <div key={group.label} className="mt-6">
            <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[color:var(--cinza)]">
              {group.label}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => (
                <li key={item.id}>
                  <SidebarLink item={item} pathname={pathname} />
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--linha)] pt-4">
          <span className="truncate text-[13px] text-[color:var(--cinza)]">
            {adminName}
          </span>
          <form action={logoutAction}>
            <Button type="submit" variant="txt" small>
              Sair
            </Button>
          </form>
        </div>
      </aside>

      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--linha)] bg-[var(--pena)] px-2 pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto grid h-[72px] max-w-[520px] grid-cols-4">
          {ADMIN_PRIMARY_NAV.map((item) => (
            <BottomItem
              key={item.id}
              item={item}
              pathname={pathname}
              adminName={adminName}
              logoutAction={logoutAction}
            />
          ))}
        </ul>
      </nav>
    </>
  );
}

function SidebarLink({
  item,
  pathname,
}: {
  item: AdminNavItem;
  pathname: string;
}) {
  const state = adminNavItemState(pathname, item.href);

  return (
    <Link
      href={item.href}
      aria-current={state["aria-current"]}
      className={`flex min-h-11 items-center gap-3 rounded-[var(--r-md)] px-3 text-[14.5px] focus-visible:shadow-[var(--foco)] focus-visible:outline-none ${state.className}`}
    >
      <Icon name={item.icon} />
      <span>{item.label}</span>
    </Link>
  );
}

function BottomItem({
  item,
  pathname,
  adminName,
  logoutAction,
}: {
  item: AdminNavItem;
  pathname: string;
  adminName: string;
  logoutAction: () => void | Promise<void>;
}) {
  const state = adminNavItemState(pathname, item.href);

  if (item.id === "mais") {
    return (
      <li
        data-admin-nav={item.id}
        aria-current={state["aria-current"]}
        className={`flex rounded-[var(--r-md)] ${state.className}`}
      >
        <MoreMenu adminName={adminName} logoutAction={logoutAction} />
      </li>
    );
  }

  return (
    <li data-admin-nav={item.id} className="flex">
      <Link
        href={item.href}
        aria-current={state["aria-current"]}
        className={`flex w-full flex-col items-center justify-center gap-1 rounded-[var(--r-md)] px-1 text-[12px] focus-visible:shadow-[var(--foco)] focus-visible:outline-none ${state.className}`}
      >
        <Icon name={item.icon} />
        <span>{item.label}</span>
      </Link>
    </li>
  );
}
