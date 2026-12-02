const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** Apresentacao do valor armazenado; a validacao continua no servidor. */
export function formatPlanPrice(price: string): string {
  const value = Number(price);
  return Number.isFinite(value) ? brl.format(value) : price;
}

export const PLAN_PRICE_HELP =
  "Use o valor mensal com ponto decimal, por exemplo 180.00. Na lista, ele aparece em reais.";
