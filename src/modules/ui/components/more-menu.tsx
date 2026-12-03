"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";

import {
  ADMIN_MORE_NAV,
  type AdminNavItem,
} from "../admin-navigation";
import { Icon } from "./icon";
import { Button } from "./kit";
import { containDialogFocus } from "./dialog-focus";

// Menu "Mais": bottom sheet nativo para os destinos secundarios. O `<dialog>`
// ja entrega foco contido, Escape e top layer; o componente so abre com
// `showModal()`, fecha no backdrop, na navegacao e devolve o foco ao gatilho.
export function MoreMenu({
  adminName,
  items = ADMIN_MORE_NAV,
  logoutAction,
}: {
  adminName: string;
  items?: AdminNavItem[];
  logoutAction: () => void | Promise<void>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  function openMenu() {
    dialogRef.current?.showModal();
    setOpen(true);
  }

  function closeMenu() {
    dialogRef.current?.close();
  }

  function handleClose() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleBackdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current) closeMenu();
  }

  useEffect(() => {
    // A troca de rota fecha o menu mesmo quando o clique nao passou por um
    // link (por exemplo, voltar/avancar do navegador).
    dialogRef.current?.close();
  }, [pathname]);

  const initials = adminName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="flex min-h-[56px] w-full flex-col items-center justify-center gap-1 rounded-[var(--r-md)] px-1 text-[12px] font-semibold text-[color:var(--grafite)] focus-visible:shadow-[var(--foco)] focus-visible:outline-none"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="admin-more-menu"
        onClick={openMenu}
      >
        <Icon name="mais" />
        <span>Mais</span>
      </button>

      <dialog
        ref={dialogRef}
        id="admin-more-menu"
        aria-labelledby="admin-more-menu-title"
        onClose={handleClose}
        onClick={handleBackdrop}
        onKeyDown={containDialogFocus}
        className="bottom-0 top-auto m-0 max-h-none w-full max-w-none rounded-t-[var(--r-lg)] border-0 bg-[var(--pena)] p-0 text-[color:var(--preto)] backdrop:bg-[var(--preto)]/40"
      >
        <div className="mx-auto w-full max-w-[520px] px-5 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3">
          <span
            aria-hidden="true"
            className="mx-auto mb-4 block h-1 w-10 rounded-[var(--r-pill)] bg-[var(--linha)]"
          />

          <div className="mb-2 flex items-center justify-between gap-4">
            <h2
              id="admin-more-menu-title"
              className="text-[24px] font-extrabold tracking-[-0.03em]"
            >
              Mais
            </h2>
            <button
              type="button"
              aria-label="Fechar menu"
              className="flex h-11 w-11 items-center justify-center rounded-[var(--r-pill)] border-2 border-[var(--preto)] bg-transparent text-[color:var(--preto)] focus-visible:shadow-[var(--foco)] focus-visible:outline-none"
              onClick={closeMenu}
            >
              <Icon name="fechar" />
            </button>
          </div>

          <nav aria-label="Destinos secundários">
            <ul className="divide-y divide-[var(--linha)]">
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    onClick={closeMenu}
                    className="flex min-h-[56px] items-center gap-3 text-[16px] font-semibold text-[color:var(--preto)] focus-visible:shadow-[var(--foco)] focus-visible:outline-none"
                  >
                    <Icon name={item.icon} />
                    <span className="flex-1">{item.label}</span>
                    <Icon name="proximo" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-4 flex items-center justify-between gap-4 border-t border-[var(--linha)] pt-4">
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 flex-none items-center justify-center rounded-[var(--r-pill)] border-2 border-[var(--preto)] bg-[var(--pena)] text-[12px] font-bold"
              >
                {initials}
              </span>
              <span className="truncate text-[14px] text-[color:var(--cinza)]">
                {adminName}
              </span>
            </div>
            <form action={logoutAction}>
              <Button type="submit" variant="txt" small>
                Sair
              </Button>
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
}
