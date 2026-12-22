/**
 * Loading da area do aluno (ALU-32): estado acessivel com o texto exato
 * "Respirando fundo…" e sem risco de overflow horizontal.
 */
export default function StudentLoading() {
  return (
    <main
      aria-busy="true"
      className="flex min-h-[60vh] items-center justify-center overflow-x-clip bg-[var(--papel)] px-5 py-10"
    >
      <p
        role="status"
        className="text-center text-[16px] font-semibold text-[color:var(--grafite)]"
      >
        Respirando fundo…
      </p>
    </main>
  );
}
