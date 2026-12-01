import { StatePanel } from "../../modules/ui/components/admin-primitives";

/** Reserva o espaco da pagina sem fingir registros: so o estado e os blocos
 * neutros aparecem enquanto a rota busca os dados. O shell nao se move. */
export default function AdminLoading() {
  return (
    <div className="min-h-[480px]" aria-busy="true">
      <div className="mb-6 h-[62px]" aria-hidden="true" />
      <StatePanel
        kind="loading"
        title="Respirando fundo…"
        body="Buscando as informações do estúdio."
      />
      <div className="mt-6 space-y-3" aria-hidden="true">
        <div className="h-20 rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)]" />
        <div className="h-20 rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)]" />
        <div className="h-20 rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)]" />
      </div>
    </div>
  );
}
