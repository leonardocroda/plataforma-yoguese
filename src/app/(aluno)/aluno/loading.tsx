/**
 * Loading da area do aluno (ALUV-08, ALUV-09, ALUV-57): estado acessivel
 * dentro do conteudo da casca, sem `main` aninhado, com o texto exato
 * "Respirando fundo…" e sem risco de overflow horizontal.
 */
export default function StudentLoading() {
  return (
    <div
      data-student-loading="true"
      aria-busy="true"
      className="flex min-h-[60vh] items-center justify-center overflow-x-clip px-2 py-8"
    >
      <p
        role="status"
        className="text-center text-[16px] font-semibold text-[color:var(--grafite)]"
      >
        Respirando fundo…
      </p>
    </div>
  );
}
