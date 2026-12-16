import type { ReactNode } from "react";

// Vagas sao patinhos (guia, secao "Vagas"): cada vaga da turma e um pato. A
// capacidade real chega pela prop; o default preserva as 8 vagas do guia.
// Estado: fixo (preto solido), reposicao (pena, contorno
// preto), experimental (pontilhado pessego), sua vaga (pessego solido) e livre
// (tracejado cinza). A avulsa reutiliza o pessego solido ("sua vaga"). A regra
// de negocio - fixo, reposicao, experimental e avulsa ocupam vaga do mesmo
// jeito - vive na composicao; aqui e so a leitura visual.
// Rotulo acessivel ("N vagas livres de 8") para leitor de tela, sem texto
// visivel duplicado (BRAND-09). O pato nunca e redesenhado: o desenho e o do
// guia, em paths.

const DEFAULT_CAPACITY = 8;

type DuckSize = "xs" | "sm" | "md" | "lg";

type DuckState = "fixo" | "rep" | "exp" | "eu" | "livre";

const DUCK_PATH =
  "M10 1C7.4 1 6.2 2.8 6.2 5.2c0 2.2.9 3.4.6 5C4.2 11.6 1 14 1 18.5 1 22.6 5 25 10 25s9-2.4 9-6.5c0-4.5-3.2-6.9-5.8-8.3-.3-1.6.6-2.8.6-5C13.8 2.8 12.6 1 10 1Z";
const BEAK_PATH =
  "M7.7 5.1q2.3-1.3 4.6 0-.4 2.3-2.3 2.5-1.9-.2-2.3-2.5Z";

function Duck({ state }: { state: DuckState }) {
  return (
    <svg
      className={`pato ${state}`}
      viewBox="0 0 20 26"
      aria-hidden="true"
      focusable="false"
    >
      <path className="corpo" d={DUCK_PATH} />
      <path className="bico" d={BEAK_PATH} />
    </svg>
  );
}

export function VacancyDucks({
  fixed = 0,
  makeup = 0,
  experimental = 0,
  single = 0,
  own = false,
  size = "xs",
  capacity = DEFAULT_CAPACITY,
  label,
  children,
}: {
  fixed?: number;
  makeup?: number;
  experimental?: number;
  /** Avulsas ativas: ocupam vaga com o estado pessego solido ("sua vaga"). */
  single?: number;
  own?: boolean;
  size?: DuckSize;
  /** Capacidade real da turma. */
  capacity?: number;
  /** Rotulo acessivel; sem ele, o componente deriva "N vagas livres de <capacidade>". */
  label?: string;
  children?: ReactNode;
}) {
  const occupied = fixed + makeup + experimental + single + (own ? 1 : 0);
  const free = Math.max(0, capacity - occupied);
  const states: DuckState[] = [];
  const push = (state: DuckState, count: number) => {
    for (let i = 0; i < count && states.length < capacity; i++) {
      states.push(state);
    }
  };
  if (occupied <= capacity) {
    // Ordem canonica do guia: fixo, reposicao, experimental, a sua, livre.
    push("fixo", fixed);
    push("rep", makeup);
    push("exp", experimental);
    push("eu", single);
    if (own) push("eu", 1);
  } else {
    // Turma lotada demais nao pode sumir com o pato de alguem: cada tipo
    // presente ganha um pato antes do preenchimento (BRAND-41).
    const kinds: Array<[DuckState, number]> = [
      ["fixo", fixed],
      ["rep", makeup],
      ["exp", experimental],
      ["eu", single + (own ? 1 : 0)],
    ];
    for (const [kind, count] of kinds) {
      if (count > 0 && states.length < capacity) states.push(kind);
    }
    for (const [kind, count] of kinds) {
      for (let i = 1; i < count && states.length < capacity; i++) {
        states.push(kind);
      }
    }
  }
  while (states.length < capacity) states.push("livre");
  const spoken =
    label ??
    (free === 1
      ? `1 vaga livre de ${capacity}`
      : `${free} vagas livres de ${capacity}`);

  if (size === "sm") {
    // Versao miniatura (calendario do admin): bolinhas em grade 4x2
    return (
      <span className="vagas sm" role="img" aria-label={spoken}>
        {states.map((state, i) => (
          <span key={`${state}-${i}`} className={`dot ${state}`} />
        ))}
        {children}
      </span>
    );
  }

  return (
    <span className={`vagas ${size}`} role="img" aria-label={spoken}>
      {states.map((state, i) => (
        <Duck key={`${state}-${i}`} state={state} />
      ))}
      {children}
    </span>
  );
}
