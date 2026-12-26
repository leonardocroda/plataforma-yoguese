import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import { ICON_NAMES } from "../../modules/ui/components/icon";

// Contrato de qualidade da repaginacao da area do aluno (ALUV-49 a
// ALUV-56, ALUV-58 e ALUV-76): a marca, a copia neutra e a superficie
// compartilhada continuam as mesmas do admin/publico. Os testes leem o
// codigo entregue; nao copiam valores da implementacao.

const STUDENT_UI_ROOT = "src/app/(aluno)";
const STUDENT_MODULE_ROOT = "src/modules/student-area";
const SPEC_PATH = ".specs/features/area-aluno-repaginacao/spec.md";
const TASKS_PATH = ".specs/features/area-aluno-repaginacao/tasks.md";

function walk(directory: string, pattern = /\.(ts|tsx)$/): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(path, pattern));
    } else if (pattern.test(entry.name)) {
      out.push(path);
    }
  }
  return out;
}

function withoutComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^\s*\/\/.*$/gm, " ");
}

/**
 * Copia visivel de um arquivo: textos de JSX e strings literais (inclusive
 * templates), sem comentarios, imports e classes. Assim o teste olha o que a
 * pessoa le, e nao nomes de props ou utilitarios de estilo.
 */
function copyOf(source: string): string {
  const text = withoutComments(source)
    .replace(/^\s*import[\s\S]*?from\s*["'][^"']+["'];?/gm, " ")
    .replace(
      /className\s*=\s*(?:"[^"]*"|'[^']*'|\{`[^`]*`\}|\{[^{}]*\})/g,
      " ",
    );

  const parts: string[] = [];
  for (const match of text.matchAll(/"([^"\n]*)"|'([^'\n]*)'|`([^`]*)`/g)) {
    parts.push(match[1] ?? match[2] ?? match[3] ?? "");
  }
  for (const match of text.matchAll(/>([^<>{}"=;()]+)</g)) {
    parts.push(match[1]);
  }
  return parts.join("\n");
}

function read(path: string): string {
  return readFileSync(path, "utf8");
}

const STUDENT_UI_FILES = walk(STUDENT_UI_ROOT);
const STUDENT_UI_PATH_SET = new Set(STUDENT_UI_FILES);
const STUDENT_SOURCE_FILES = [
  ...STUDENT_UI_FILES,
  ...walk(STUDENT_MODULE_ROOT).filter((path) => !path.includes("__tests__")),
];

const STUDENT_FILES = STUDENT_SOURCE_FILES.map((path) => {
  const source = read(path);
  return {
    path,
    source: withoutComments(source),
    copy: copyOf(source),
  };
});
const allCopy = STUDENT_FILES.map((file) => file.copy).join("\n");
const copyLines = allCopy
  .split("\n")
  .map((line) => line.trim())
  .filter(Boolean);
const studentUiCopy = STUDENT_FILES.filter((file) =>
  STUDENT_UI_PATH_SET.has(file.path),
)
  .map((file) => file.copy)
  .join("\n");

// Arquivos reais da pagina unica do aluno que precisam estar dentro da varredura
// de copy (pagina, painel, cards, resumo e acoes).
const STUDENT_SCREEN_FILES = [
  "src/app/(aluno)/aluno/page.tsx",
  "src/app/(aluno)/aluno/student-shell.tsx",
  "src/app/(aluno)/aluno/student-credits-summary.tsx",
  "src/app/(aluno)/aluno/calendario/student-calendar-view.tsx",
  "src/app/(aluno)/aluno/calendario/student-calendar-card.tsx",
  "src/app/(aluno)/aluno/calendario/student-calendar-day.tsx",
  "src/app/(aluno)/aluno/calendario/student-calendar-week.tsx",
  "src/app/(aluno)/aluno/calendario/student-calendar-month.tsx",
  "src/app/(aluno)/aluno/calendario/student-occurrence-detail.tsx",
  "src/app/(aluno)/aluno/notice-action.tsx",
  "src/app/(aluno)/aluno/cancel-makeup-action.tsx",
  "src/app/(aluno)/aluno/makeup-booking-action.tsx",
];

const SHARED_STUDENT_COMPONENTS = [
  "src/modules/ui/components/action-feedback.tsx",
  "src/modules/ui/components/confirm-dialog.tsx",
  "src/modules/ui/components/kit.tsx",
];

function cssToken(css: string, name: string): string | null {
  const match = css.match(new RegExp(`--${name}\\s*:\\s*([^;]+);`));
  return match ? match[1].trim() : null;
}

function reducedMotionBlock(css: string): string {
  const start = css.indexOf("@media (prefers-reduced-motion: reduce)");
  if (start === -1) return "";
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") depth++;
    if (css[i] === "}") depth--;
    if (depth === 0) return css.slice(open, i + 1);
  }
  return "";
}

const guideCss = read("src/app/globals.css");
const layoutSource = read("src/app/layout.tsx");

describe("student area brand", () => {
  it("removes motion transitions under prefers-reduced-motion", () => {
    const motion =
      /\b(?:transition[A-Za-z]*|transition-[\w-]+|duration-\d+|delay-\d+|ease-(?:in|out|in-out|linear)|animate-[\w-]+)\b/;
    const offenders = [...STUDENT_UI_FILES, ...SHARED_STUDENT_COMPONENTS]
      .filter((path) => motion.test(withoutComments(read(path))))
      .map((path) => relative(".", path));
    expect(offenders).toEqual([]);

    const block = reducedMotionBlock(guideCss);
    expect(block).not.toBe("");
    expect(block).toMatch(/html\s*\{[^{}]*scroll-behavior\s*:\s*auto/);
    expect(block).toMatch(
      /\*,\s*\*::before,\s*\*::after\s*\{[^{}]*transition\s*:\s*none\s*!important/,
    );
    expect(block).toMatch(
      /\*,\s*\*::before,\s*\*::after\s*\{[^{}]*animation\s*:\s*none\s*!important/,
    );
  });

  it("keeps document scrolling without a nested scroll container", () => {
    const nestedScroll =
      /\boverflow-(?:x-|y-)?(?:auto|scroll)\b|style=\{\{[^}]*overflow/i;
    const offenders = [...STUDENT_UI_FILES, ...SHARED_STUDENT_COMPONENTS]
      .filter((path) => nestedScroll.test(withoutComments(read(path))))
      .map((path) => relative(".", path));
    expect(offenders).toEqual([]);

    const shell = withoutComments(read("src/app/(aluno)/aluno/student-shell.tsx"));
    expect(shell).toContain("min-h-screen");
    expect(shell).toContain("overflow-x-clip");
    expect(guideCss).not.toMatch(
      /(?:^|[;{\s])overflow(?:-[xy])?\s*:\s*(?:auto|scroll)\b/i,
    );
  });

  it("keeps exact Yogue-se tokens Outfit pills chips and ducks", () => {
    const expectedTokens: Record<string, string> = {
      papel: "#F3F2F1",
      "papel-2": "#EAE9E7",
      pena: "#FFFBF9",
      preto: "#000",
      grafite: "#373737",
      cinza: "#6B6A68",
      linha: "#D9D7D4",
      pessego: "#FFC798",
      "pessego-claro": "#F3E2D4",
      "pessego-forte": "#F29A55",
      erro: "#B3261E",
      "erro-claro": "#F6DAD6",
      "r-pill": "999px",
      "r-lg": "28px",
      "r-md": "16px",
      "r-sm": "10px",
    };
    for (const [name, value] of Object.entries(expectedTokens)) {
      expect(cssToken(guideCss, name)?.toLowerCase(), `--${name}`).toBe(
        value.toLowerCase(),
      );
    }
    expect(cssToken(guideCss, "foco")).toBe(
      "0 0 0 3px var(--papel), 0 0 0 5px var(--preto)",
    );
    expect(cssToken(guideCss, "f")).toBe(
      '"Outfit", system-ui, -apple-system, "Segoe UI", sans-serif',
    );

    const allowedTokens = new Set([
      ...Object.keys(expectedTokens),
      "f",
      "foco",
      "manchinhas",
    ]);
    const usedTokens = new Set<string>();
    for (const file of STUDENT_FILES) {
      for (const match of file.source.matchAll(/var\(--([a-z0-9-]+)\)/g)) {
        usedTokens.add(match[1]);
      }
      expect(file.source, `token cru em ${file.path}`).not.toMatch(
        /#[0-9a-fA-F]{3,8}(?![0-9a-fA-F])/,
      );
      expect(file.source, `cor crua em ${file.path}`).not.toMatch(
        /\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\s*\(/i,
      );
      expect(file.source, `fonte propria em ${file.path}`).not.toMatch(
        /\b(?:font-family|fontFamily|next\/font)\b|@font-face|\bfont-(?:sans|serif|mono)\b|\bfont-\[[^\]]+\]/i,
      );
      expect(file.source, `mascote em ${file.path}`).not.toMatch(
        /\/assets\/pato\.png|<img\b|\bmascote?\b/i,
      );
    }
    expect(usedTokens.size).toBeGreaterThan(0);
    for (const token of usedTokens) {
      expect(allowedTokens.has(token), `token desconhecido: ${token}`).toBe(true);
    }

    const families = [...guideCss.matchAll(/font-family\s*:\s*([^;]+);/g)].map(
      (match) => match[1],
    );
    expect(families.length).toBeGreaterThan(0);
    for (const family of families) {
      expect(family).toContain("var(--f)");
    }
    expect(layoutSource).toContain('from "next/font/google"');
    expect(layoutSource).toContain("Outfit");

    expect(guideCss).toMatch(
      /\.btn\s*\{[^}]*border-radius:\s*var\(--r-pill\)/,
    );
    expect(guideCss).toMatch(/\.chip\s*\{[^}]*border-radius:\s*var\(--r-pill\)/);
    expect(guideCss).toContain(".pato.fixo");
    expect(guideCss).toContain(".vagas.sm");

    const card = read(
      "src/app/(aluno)/aluno/calendario/student-calendar-card.tsx",
    );
    expect(card).toContain("<Chip");
    expect(card).toContain("<VacancyDucks");
    expect(card).toContain('from "next/link"');
    expect(card).toContain("buildStudentCalendarHref");
    expect(card).toContain("border-[var(--linha)] bg-[var(--pena)]");
    expect(card).not.toContain("bg-[var(--pessego)]");
    const makeupPage = read("src/app/(aluno)/aluno/repor/page.tsx");
    expect(makeupPage).toContain('redirect("/aluno")');
    const creditsPage = read("src/app/(aluno)/aluno/creditos/page.tsx");
    expect(creditsPage).toContain('redirect("/aluno")');
    expect(
      existsSync("src/app/(aluno)/aluno/creditos/student-credits-view.tsx"),
    ).toBe(false);
    expect(
      existsSync("src/app/(aluno)/aluno/repor/makeup-booking.tsx"),
    ).toBe(false);
    const nav = read(
      "src/app/(aluno)/aluno/calendario/student-calendar-nav.tsx",
    );
    expect(nav).toContain("btn btn-sec peq");
    const detail = read(
      "src/app/(aluno)/aluno/calendario/student-occurrence-detail.tsx",
    );
    expect(detail).toContain("<Chip");
    expect(detail).toContain("<VacancyDucks");

    const pkg = JSON.parse(read("package.json")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const dependencyNames = Object.keys({
      ...pkg.dependencies,
      ...pkg.devDependencies,
    });
    expect(
      dependencyNames.filter((name) =>
        /^(?:@mui|@chakra|antd|bootstrap|react-bootstrap|styled-components|@emotion|framer-motion|gsap|@radix-ui|lucide-react|react-icons|@fortawesome|@fontsource|daisyui)/.test(
          name,
        ),
      ),
    ).toEqual([]);
  });

  it("uses aluno as the neutral term with no feminine student forms", () => {
    expect(allCopy).toMatch(/\baluno\b/i);
    const feminineStudent = /\b(?:aluna|alunas|dela|delas)\b/i;
    const offenders = STUDENT_FILES.filter((file) =>
      feminineStudent.test(file.copy),
    ).map((file) => file.path);
    expect(offenders).toEqual([]);
  });

  it("keeps shared additions additive and the admin public surface unchanged", () => {
    const preExistingIcons = [
      "agenda",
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
    ];
    for (const name of preExistingIcons) {
      expect(ICON_NAMES, `icone existente removido: ${name}`).toContain(name);
    }
    const additions = ICON_NAMES.filter(
      (name) => !preExistingIcons.includes(name),
    );
    expect([...additions].sort()).toEqual(["home", "perfil"]);
    expect(ICON_NAMES).toHaveLength(preExistingIcons.length + 2);

    const iconSource = read("src/modules/ui/components/icon.tsx");
    expect(iconSource).toContain('stroke="currentColor"');
    expect(iconSource).toContain('viewBox="0 0 24 24"');
    expect(iconSource).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);

    const studentReference =
      /student-area|\/aluno\b|Student(?:Page|Shell|AvatarMenu|Home|Calendar)|\(aluno\)/;
    for (const directory of [
      "src/app/(admin)",
      "src/app/(site)",
    ]) {
      const offenders = walk(directory)
        .filter((path) => studentReference.test(withoutComments(read(path))))
        .map((path) => relative(".", path));
      expect(offenders).toEqual([]);
    }

    const sharedUi = [
      "icon.tsx",
      "kit.tsx",
      "admin-primitives.tsx",
      "vacancy-ducks.tsx",
      "action-feedback.tsx",
      "confirm-dialog.tsx",
      "dialog-focus.ts",
    ];
    for (const name of sharedUi) {
      const path = `src/modules/ui/components/${name}`;
      expect(
        studentReference.test(withoutComments(read(path))),
        `superficie compartilhada tocada: ${path}`,
      ).toBe(false);
    }

    expect(read("src/app/(admin)/layout.tsx")).toContain("AdminNavigation");
    expect(read("src/app/(site)/page.tsx")).toContain("/assets/pato.png");
    expect(
      read("src/app/(site)/experimental/experimental-form.tsx"),
    ).toContain("/assets/pato.png");
  });
});

describe("student area copy", () => {
  it("uses per-type labels while preserving credit wording and internal routes", () => {
    const scannedUiPaths = new Set(
      STUDENT_UI_FILES.map((path) =>
        relative(".", path).replace(/\\/g, "/"),
      ),
    );
    for (const path of STUDENT_SCREEN_FILES) {
      expect(
        scannedUiPaths.has(path),
        `fonte do aluno fora da guarda: ${path}`,
      ).toBe(true);
    }

    const calendarDomain = read("src/modules/student-area/domain/calendar.ts");
    const calendarService = read(
      "src/modules/student-area/services/calendar.ts",
    );
    expect(calendarDomain).toContain("export function studentOwnTypeLabel(");
    expect(calendarService).toContain("studentOwnTypeLabel(");
    for (const label of [
      "Fixa",
      "Reposição",
      "Experimental",
      "Avulsa",
      "Wellhub",
      "TotalPass",
    ]) {
      expect(calendarDomain, `rotulo ausente: ${label}`).toContain(
        `"${label}"`,
      );
    }
    expect(calendarDomain).not.toContain("Aula extra");
    expect(calendarDomain).toContain('bookingType === "FIXED"');
    for (const typeName of [
      '"FIXED"',
      '"MAKEUP"',
      '"EXPERIMENTAL"',
      '"SINGLE"',
    ]) {
      expect(calendarDomain).toContain(typeName);
    }

    // A copia visivel da pagina unica, painel, cards, resumo e acoes nao
    // pode reintroduzir "Aula extra"; os toasts e mensagens preservadas de
    // dominio/servidor ficam fora da superficie visual e sao cobrados aqui.
    expect(studentUiCopy).not.toMatch(/\bAula extra\b/i);
    const presentation = read(
      "src/modules/student-area/domain/presentation.ts",
    );
    expect(presentation).toContain(
      "Aula extra agendada para ${formatLongDate(option.date)}, às ${hourLabel(option.startTime)} - ${option.classTypeName}.",
    );
    expect(presentation).toContain(
      "Aula extra cancelada. Seu crédito voltou para Disponível e continua válido até o vencimento original.",
    );
    expect(presentation).toContain(
      "Aula extra cancelada. Como a aula acontece em menos de 24 horas, seu crédito foi cancelado e não poderá ser usado.",
    );
    expect(presentation).toContain('"Aula extra cancelada."');
    expect(read("src/modules/student-area/domain/makeup.ts")).toContain(
      "Você não tem crédito de reposição disponível para agendar uma aula extra.",
    );

    expect(copyLines).toContain("Agendar");
    expect(allCopy).toContain(
      "Você usará 1 crédito para agendar esta aula. Deseja confirmar?",
    );
    expect(copyLines).toContain("Confirmar agendamento");
    expect(copyLines).toContain("Voltar");
    expect(allCopy).toContain("Aula extra agendada para");
    expect(allCopy).toContain("crédito de reposição");
    expect(allCopy).toMatch(/créditos? de reposição/);
    const creditsSummary = read(
      "src/app/(aluno)/aluno/student-credits-summary.tsx",
    );
    expect(creditsSummary).toContain('data-testid="credits-summary"');
    expect(creditsSummary).toContain('aria-label="Créditos disponíveis"');
    expect(creditsSummary).toContain('"crédito disponível"');
    expect(creditsSummary).toContain('"créditos disponíveis"');
    expect(creditsSummary).toContain(
      "Faltas avisadas com 24 horas ou mais geram crédito de reposição.",
    );
    expect(creditsSummary).toContain(
      "Não foi possível carregar seus créditos agora.",
    );
    expect(
      read("src/app/(aluno)/aluno/calendario/student-calendar-view.tsx"),
    ).toContain("<StudentCreditsSummary");
    expect(allCopy).not.toContain("Nenhuma aula disponível para agendar");
    expect(copyLines).toContain("Cancelar reposição");
    expect(allCopy).toContain(
      "Com 24 horas ou mais de antecedência, a reposição é cancelada e o crédito volta para Disponível com o vencimento original. Abaixo de 24 horas, a aula fica como falta e o crédito é cancelado.",
    );

    for (const file of STUDENT_FILES) {
      // Os nomes internos de tipo continuam em maiuscula no codigo; so a
      // copia visivel precisa estar livre da terminologia antiga.
      const visible = file.copy.replace(
        /\b(?:FIXED|MAKEUP|EXPERIMENTAL|SINGLE)\b/g,
        "",
      );
      const withoutAllowedRoute = visible.replace(/\/aluno\/repor\b/g, "");
      expect(withoutAllowedRoute, `repor visivel em ${file.path}`).not.toMatch(
        /\brepor\b/i,
      );
      for (const forbidden of [
        /Agendar reposição/i,
        /Reposições? marcadas/i,
        /Agendar reposição neste dia/i,
      ]) {
        expect(visible, `copia antiga ${forbidden} em ${file.path}`).not.toMatch(
          forbidden,
        );
      }
      for (const line of visible.split("\n").map((text) => text.trim())) {
        if (!line) continue;
        const withoutAllowedTerms = line
          .replace(/créditos? de reposição/gi, "")
          .replace(/\bReposição\b/g, "")
          .replaceAll("Cancelar reposição", "")
          .replaceAll(
            "Com 24 horas ou mais de antecedência, a reposição é cancelada e o crédito volta para Disponível com o vencimento original. Abaixo de 24 horas, a aula fica como falta e o crédito é cancelado.",
            "",
          );
        expect(
          withoutAllowedTerms,
          `reposicao fora do credito ou do rotulo em ${file.path}: ${line}`,
        ).not.toMatch(/reposi(?:ção|ções)/i);
      }
    }

    for (const route of ["creditos", "repor"]) {
      const path = `src/app/(aluno)/aluno/${route}/page.tsx`;
      expect(existsSync(path), `redirect ausente: ${path}`).toBe(true);
      expect(read(path), `redirect alterado: ${path}`).toContain(
        'redirect("/aluno")',
      );
    }
    const calendarRedirectPath = "src/app/(aluno)/aluno/calendario/page.tsx";
    expect(existsSync(calendarRedirectPath)).toBe(true);
    const calendarRedirect = read(calendarRedirectPath);
    expect(calendarRedirect).toContain("redirect(");
    expect(calendarRedirect).toContain("/aluno?");
    expect(existsSync("src/app/(aluno)/aluno/page.tsx")).toBe(true);
    expect(existsSync("src/app/(aluno)/aluno/perfil/page.tsx")).toBe(true);
    for (const dead of [
      "src/app/(aluno)/aluno/student-home-view.tsx",
      "src/app/(aluno)/aluno/creditos/student-credits-view.tsx",
      "src/app/(aluno)/aluno/repor/makeup-booking.tsx",
      "src/modules/student-area/services/home.ts",
    ]) {
      expect(existsSync(dead), `tela morta presente: ${dead}`).toBe(false);
    }

    const actions = read("src/modules/student-area/actions.ts");
    for (const name of [
      "notifyFixedAbsenceAction",
      "bookMakeupAction",
      "cancelMakeupAction",
    ]) {
      expect(actions).toContain(`export async function ${name}(`);
    }
    expect(read("src/app/(aluno)/aluno/notice-action.tsx")).toContain(
      "notifyFixedAbsenceAction",
    );
    expect(read("src/app/(aluno)/aluno/makeup-booking-action.tsx")).toContain(
      "bookMakeupAction",
    );
    expect(read("src/app/(aluno)/aluno/cancel-makeup-action.tsx")).toContain(
      "cancelMakeupAction",
    );
    const detail = read(
      "src/app/(aluno)/aluno/calendario/student-occurrence-detail.tsx",
    );
    expect(detail).toContain("occurrence.ownTypeLabel");
    expect(detail).toContain("<NoticeAction");
    expect(detail).toContain("<CancelMakeupAction");
    expect(detail).toContain("<MakeupBookingAction");

    const card = read(
      "src/app/(aluno)/aluno/calendario/student-calendar-card.tsx",
    );
    expect(card).toContain("occurrence.ownTypeLabel");
    for (const forbidden of [
      "NoticeAction",
      "CancelMakeupAction",
      "MakeupBookingAction",
      "DayActions",
      "<button",
      "<form",
      "<dialog",
      "Avisar que não vou",
      "Cancelar reposição",
      "Agendar aula",
      "bg-[var(--pessego)]",
    ]) {
      expect(card, `controle ou acao no card: ${forbidden}`).not.toContain(
        forbidden,
      );
    }
  });

  it("keeps only calendar and profile destinations in the student shell", () => {
    const shell = read("src/app/(aluno)/aluno/student-shell.tsx");

    expect(shell).toContain('label: "Meu calendário"');
    expect(shell).toContain('href: "/aluno"');
    expect(shell).toContain('label: "Meu perfil"');
    expect(shell).toContain('href: "/aluno/perfil"');
    expect(shell).toContain("grid-cols-2");
    expect(shell).not.toContain('label: "Home"');
    expect(shell).not.toContain('label: "Meus créditos"');
  });
});

describe("student area quality", () => {
  it("maps every ALUV criterion to a check in tasks.md", () => {
    const spec = read(SPEC_PATH).replace(/\r\n/g, "\n");
    const tasks = read(TASKS_PATH).replace(/\r\n/g, "\n");

    const criteria = [
      ...new Set(
        [...spec.matchAll(/ALUV-(\d{2})/g)].map(
          (match) => `ALUV-${match[1]}`,
        ),
      ),
    ].sort();
    const expectedCriteria = Array.from(
      { length: 76 },
      (_, index) => `ALUV-${String(index + 1).padStart(2, "0")}`,
    );
    expect(criteria).toEqual(expectedCriteria);

    const checks = [
      ...tasks.matchAll(
        /^\*\*C(\d+)\*\*[^\n]*\((ALUV-\d{2})\)[^\n]*\nProof:\s*([^\n]+)/gm,
      ),
    ].map((match) => ({
      number: Number(match[1]),
      criterion: match[2],
      proof: match[3].trim(),
    }));
    expect(checks).toHaveLength(76);
    expect(
      [...checks.map((check) => check.number)].sort((a, b) => a - b),
    ).toEqual(Array.from({ length: 76 }, (_, index) => index + 1));
    expect(
      checks.map((check) => check.criterion).sort(),
    ).toEqual(expectedCriteria);
    expect(new Set(checks.map((check) => check.criterion)).size).toBe(76);
    for (const check of checks) {
      expect(check.proof, `C${check.number} sem prova`).not.toBe("");
      expect(check.proof, `C${check.number} sem prova`).not.toMatch(
        /^(?:none|pending|todo|-)$/i,
      );
    }
  });
});
