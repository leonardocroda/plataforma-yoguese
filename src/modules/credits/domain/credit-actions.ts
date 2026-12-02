import type { CreditStatus } from "./credit-status";

const RETURNABLE_STATUSES: readonly CreditStatus[] = [
  "RESERVADO",
  "UTILIZADO",
  "CANCELADO",
];

export type CreditActionView = {
  action: "return" | "cancel";
  label: string;
  reasonRequired: true;
  requiresConfirmation: boolean;
};

export function canReturnCredit(status: CreditStatus): boolean {
  return RETURNABLE_STATUSES.includes(status);
}

export function getCreditActions(status: CreditStatus): CreditActionView[] {
  const actions: CreditActionView[] = [];

  if (canReturnCredit(status)) {
    actions.push({
      action: "return",
      label: "Devolver crédito",
      reasonRequired: true,
      requiresConfirmation: false,
    });
  }

  // O servico atual aceita cancelamento em qualquer status persistido. A view
  // nao inventa uma recusa nova; a confirmacao protege a consequencia definitiva.
  actions.push({
    action: "cancel",
    label: "Cancelar crédito",
    reasonRequired: true,
    requiresConfirmation: true,
  });

  return actions;
}
