"use client";

import { useState } from "react";

import { Icon } from "./icon";

// Feedback de action: o objeto completo do `useActionState` entra aqui, nunca
// apenas `state.ok`. Sucesso e uma pilula preta com `role="status"`, acima da
// bottom bar e da safe area, dispensada manualmente; erro e um alerta inline
// que fica ate a correcao. Cada formulario controla o proprio estado de submit
// - este componente nao sabe se uma mutation esta em andamento.
export type ActionFeedbackState = {
  ok: boolean;
  message?: string;
  field?: string;
};

export function isFeedbackVisible(
  state: ActionFeedbackState,
  dismissedMessage: string | null,
): boolean {
  const message = state.message?.trim();
  if (!message) return false;
  // Erro nunca e dispensado: so a proxima resposta corrigida o substitui.
  if (!state.ok) return true;
  return dismissedMessage !== message;
}

export function ActionFeedback({ state }: { state: ActionFeedbackState }) {
  const [dismissed, setDismissed] = useState<string | null>(null);
  const message = state.message?.trim();

  if (!message || !isFeedbackVisible(state, dismissed)) return null;

  if (state.ok) {
    return (
      <div
        role="status"
        data-feedback="success"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(72px+env(safe-area-inset-bottom)+16px)] z-50 flex items-center justify-between gap-3 rounded-[var(--r-pill)] bg-[var(--preto)] px-5 py-3 text-[color:var(--papel)] lg:inset-x-auto lg:bottom-6 lg:right-6"
      >
        <span className="flex min-w-0 items-center gap-2 text-[15px]">
          <Icon name="check" />
          <span className="truncate">{message}</span>
        </span>
        <button
          type="button"
          aria-label="Fechar aviso"
          className="pointer-events-auto flex h-11 w-11 flex-none items-center justify-center rounded-[var(--r-pill)] text-[color:var(--papel)] focus-visible:shadow-[var(--foco)] focus-visible:outline-none"
          onClick={() => setDismissed(message)}
        >
          <Icon name="fechar" />
        </button>
      </div>
    );
  }

  return (
    <p
      role="alert"
      data-feedback="error"
      className="mt-2 text-[14px] font-medium text-[color:var(--erro)]"
    >
      {message}
    </p>
  );
}
