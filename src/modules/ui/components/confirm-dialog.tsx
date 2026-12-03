"use client";

import { useRef, useState, type MouseEvent, type ReactNode } from "react";

import { Button } from "./kit";
import { containDialogFocus } from "./dialog-focus";

// Confirmacao de mutation destrutiva: `<dialog>` nativo, sem focus trap
// proprio. O gatilho abre com `showModal()`; cancelar e Escape fecham sem
// submeter; o botao final submete o formulario existente pelo atributo `form`,
// entao nao existe um segundo fluxo de mutation. O sucesso continua sendo
// responsabilidade da server action e do feedback da tela.
export function ConfirmDialog({
  formId,
  trigger,
  title,
  consequence,
  confirmLabel,
  cancelLabel = "Cancelar",
  confirmDisabled = false,
}: {
  formId: string;
  trigger: ReactNode;
  title: string;
  consequence: string;
  confirmLabel: string;
  cancelLabel?: string;
  confirmDisabled?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  const dialogId = `confirm-${formId}`;
  const titleId = `${dialogId}-title`;
  const descriptionId = `${dialogId}-description`;

  function openDialog() {
    dialogRef.current?.showModal();
    setOpen(true);
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  function handleClose() {
    setOpen(false);
  }

  function handleBackdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current) closeDialog();
  }

  return (
    <>
      <Button
        type="button"
        variant="sec"
        small
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        onClick={openDialog}
      >
        {trigger}
      </Button>

      <dialog
        ref={dialogRef}
        id={dialogId}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onClose={handleClose}
        onClick={handleBackdrop}
        onKeyDown={containDialogFocus}
        className="m-auto w-[min(92vw,480px)] rounded-[var(--r-lg)] border border-[var(--linha)] bg-[var(--pena)] p-0 text-[color:var(--preto)] backdrop:bg-[var(--preto)]/40"
      >
        <div className="p-5 sm:p-6">
          <h2
            id={titleId}
            className="text-[22px] font-extrabold tracking-[-0.03em]"
          >
            {title}
          </h2>
          <p id={descriptionId} className="mt-2 text-[15px]">
            {consequence}
          </p>

          <div className="mt-5 flex flex-col gap-3 border-t border-[var(--linha)] pt-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="sec"
              small
              autoFocus
              onClick={closeDialog}
            >
              {cancelLabel}
            </Button>
            <Button
              type="submit"
              form={formId}
              variant="prim"
              small
              disabled={confirmDisabled}
              aria-disabled={confirmDisabled}
              onClick={closeDialog}
            >
              {confirmLabel}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
