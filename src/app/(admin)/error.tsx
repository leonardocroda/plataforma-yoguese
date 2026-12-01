"use client";

import { Icon } from "../../modules/ui/components/icon";
import { Button } from "../../modules/ui/components/kit";

/** A Next registra o erro no servidor; a interface recebe apenas a acao de
 * recuperacao, sem mensagem interna, digest ou stack trace. */
export default function AdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section
      data-state="error"
      role="alert"
      className="flex min-h-[320px] flex-col items-start justify-center gap-3 rounded-[var(--r-lg)] border border-[color:var(--erro)] bg-[var(--erro-claro)] p-5 text-[color:var(--erro)]"
    >
      <Icon name="fechar" />
      <h1 className="text-[24px] font-extrabold tracking-[-0.03em]">
        Não foi possível carregar
      </h1>
      <p className="text-[15px]">A leitura falhou. Tente de novo em instantes.</p>
      <Button type="button" variant="sec" small onClick={reset}>
        Tentar de novo
      </Button>
    </section>
  );
}
