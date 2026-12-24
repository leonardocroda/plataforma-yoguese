import type { ReactNode } from "react";

// Icones da administracao: traco local de 20px, `currentColor` e nenhuma
// dependencia externa. O traco segue o peso do guia da marca; quando um icone
// precisa de nome acessivel, o chamador passa `label` e ele deixa de ser
// decorativo.
export const ICON_NAMES = [
  "agenda",
  "home",
  "perfil",
  "alunas",
  "experimentais",
  "mais",
  "creditos",
  "turmas",
  "planos",
  "feriados",
  "busca",
  "fechar",
  "anterior",
  "proximo",
  "adicionar",
  "excluir",
  "editar",
  "check",
] as const;

export type IconName = (typeof ICON_NAMES)[number];

const PATHS: Record<IconName, ReactNode> = {
  agenda: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 11h18" />
    </>
  ),
  home: (
    <>
      <path d="M3.5 10.5L12 3l8.5 7.5" />
      <path d="M5.5 9.5V21h13V9.5" />
      <path d="M10 21v-6h4v6" />
    </>
  ),
  perfil: (
    <>
      <circle cx="12" cy="8" r="3.4" />
      <path d="M4.5 20.5c.6-4 3.4-6.5 7.5-6.5s6.9 2.5 7.5 6.5" />
    </>
  ),
  alunas: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 20c.4-3.4 2.6-5.5 5.5-5.5s5.1 2.1 5.5 5.5" />
      <path d="M16 5.2a3 3 0 0 1 0 5.6M17.5 14.6c2 .5 3.2 2.4 3.5 5.4" />
    </>
  ),
  experimentais: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 20c.4-3.4 2.6-5.5 5.5-5.5s5.1 2.1 5.5 5.5" />
      <path d="M18 7.5v7M14.5 11h7" />
    </>
  ),
  mais: (
    <>
      <circle cx="5" cy="12" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="19" cy="12" r="1.6" />
    </>
  ),
  creditos: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v10" />
      <path d="M15 9.5c-.6-.8-1.7-1.2-3-1.2-1.6 0-2.8.8-2.8 2s1.2 1.7 2.8 1.7 2.8.6 2.8 1.8-1.2 2-2.8 2c-1.3 0-2.4-.4-3-1.2" />
    </>
  ),
  turmas: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5.5l3.5 2" />
    </>
  ),
  planos: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5v-13Z" />
      <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
    </>
  ),
  feriados: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" />
    </>
  ),
  busca: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </>
  ),
  fechar: <path d="M6 6l12 12M18 6L6 18" />,
  anterior: <path d="M15 5l-7 7 7 7" />,
  proximo: <path d="M9 5l7 7-7 7" />,
  adicionar: <path d="M12 5v14M5 12h14" />,
  excluir: (
    <>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
      <path d="M10 11v6M14 11v6" />
    </>
  ),
  editar: (
    <>
      <path d="M4 20h4l11-11a2.8 2.8 0 0 0-4-4L4 16v4Z" />
      <path d="M13.5 6.5l4 4" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
};

export function Icon({
  name,
  size = 20,
  label,
}: {
  name: IconName;
  size?: number;
  label?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": "true" as const })}
    >
      {PATHS[name]}
    </svg>
  );
}
