"use client";

import { usePathname } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";

import { Icon } from "../../../modules/ui/components/icon";
import { containDialogFocus } from "../../../modules/ui/components/dialog-focus";
import { Button } from "../../../modules/ui/components/kit";

// Menu da conta no cabecalho compacto do aluno (ALUV-02, ALUV-03, ALUV-08,
// ALUV-46 a ALUV-49, ALUV-54): iniciais no gatilho, dialogo nativo com o nome
// completo e "Sair" apenas. O foco fica contido, Escape/backdrop/fechar
// devolvem o foco ao gatilho e a navegacao fecha o menu com seguranca.

const MENU_ID = "student-account-menu";

export function StudentAvatarMenu({
  studentName,
  logoutAction,
}: {
  studentName: string;
  logoutAction: () => void | Promise<void>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const initials = studentName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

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
    dialogRef.current?.close();
  }, [pathname]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={studentName ? `Conta: ${studentName}` : "Conta do aluno"}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={MENU_ID}
        onClick={openMenu}
        className="flex size-11 flex-none items-center justify-center rounded-full border border-[var(--preto)] bg-[var(--pessego-claro)] text-[13px] font-bold text-[color:var(--preto)] focus-visible:shadow-[var(--foco)] focus-visible:outline-none"
      >
        {initials}
      </button>

      <dialog
        ref={dialogRef}
        id={MENU_ID}
        aria-labelledby={`${MENU_ID}-title`}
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

          <div className="mb-3 flex items-center justify-between gap-4">
            <h2
              id={`${MENU_ID}-title`}
              className="min-w-0 truncate text-[20px] font-extrabold tracking-[-0.02em]"
            >
              {studentName || "Área do aluno"}
            </h2>
            <button
              type="button"
              aria-label="Fechar menu"
              className="flex h-11 w-11 flex-none items-center justify-center rounded-[var(--r-pill)] border border-[var(--linha)] bg-transparent text-[color:var(--preto)] focus-visible:shadow-[var(--foco)] focus-visible:outline-none"
              onClick={closeMenu}
            >
              <Icon name="fechar" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-[var(--linha)] pt-4">
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 flex-none items-center justify-center rounded-full border border-[var(--preto)] bg-[var(--pessego-claro)] text-[13px] font-bold"
              >
                {initials}
              </span>
              <span className="min-w-0 truncate text-[15px] text-[color:var(--cinza)]">
                {studentName || "Área do aluno"}
              </span>
            </div>
            <form action={logoutAction} className="flex-none">
              <Button type="submit" variant="sec" small>
                Sair
              </Button>
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
}
