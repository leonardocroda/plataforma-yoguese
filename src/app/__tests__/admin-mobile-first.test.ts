import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function walk(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return walk(path);
    return /\.(ts|tsx|css)$/.test(entry.name) ? [path] : [];
  });
}

function visibleText(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^\s*\/\/.*$/gm, " ")
    .replace(/className\s*=\s*(?:"[^"]*"|'[^']*'|\{`[^`]*`\})/g, " ")
    .match(/>([^<>{}"=;()]+)</g)
    ?.join("\n") ?? "";
}

const adminFiles = walk("src/app/(admin)");
const uiFiles = walk("src/modules/ui/components");
const sources = [...adminFiles, ...uiFiles].map((path) => ({
  path,
  source: readFileSync(path, "utf8"),
}));
const css = readFileSync("src/app/globals.css", "utf8");
const rootLayout = readFileSync("src/app/layout.tsx", "utf8");
const gradePage = readFileSync("src/app/(admin)/grade/page.tsx", "utf8");
const agendaOverview = readFileSync("src/app/(admin)/grade/agenda-overview.tsx", "utf8");
const occurrenceDetail = readFileSync("src/app/(admin)/grade/occurrence-detail.tsx", "utf8");

describe("admin failure states", () => {
  it("keeps the agenda error and retry distinct from the empty list", () => {
    expect(gradePage).toContain("catch(() => null)");
    expect(gradePage).toContain('kind="error"');
    expect(gradePage).toContain("Não foi possível carregar a agenda");
    expect(gradePage).toContain("retryHref={currentHref}");
    expect(agendaOverview).toContain('kind="empty"');
    expect(agendaOverview).toContain("Nenhuma aula neste dia");
    expect(agendaOverview).not.toContain("Não foi possível carregar a agenda");
  });
});

describe("admin brand", () => {
  it("keeps the mascot out and the ducks in", () => {
    const offenders = sources
      .filter(({ source }) => /mascote|pato[- ]yoga|mascot/i.test(source))
      .map(({ path }) => path);
    expect(offenders).toEqual([]);
    expect(agendaOverview).toContain("VacancyDucks");
    expect(occurrenceDetail).toContain("VacancyDucks");
    for (const { path, source } of sources) {
      expect(source, path).not.toMatch(/\d+\s*\/\s*8\b/);
      expect(source, path).not.toMatch(/role="progressbar"/);
    }
  });
});

describe("admin quality", () => {
  it("keeps visible copy free of raw enums, emoji and raw palette values", () => {
    const rawEnum = /\b(AGENDADA|BLOQUEADA|CANCELADA|DISPONIVEL|UTILIZADO|CONCESSAO_MANUAL|CANCELAMENTO_AULA_FIXA|AGUARDANDO_MATRICULA|EXPERIMENTAL|INATIVO)\b/;
    for (const { path, source } of sources) {
      const text = visibleText(source);
      expect(text, path).not.toMatch(rawEnum);
      expect(text, path).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(source.replace(/\/\*[\s\S]*?\*\//g, " "), path).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }
  });

  it("keeps Outfit and reduced-motion support global", () => {
    expect(rootLayout).toContain('from "next/font/google"');
    expect(rootLayout).toContain("Outfit");
    expect(css).toContain('--f: "Outfit"');
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(/transition\s*:\s*none/);
    expect(css).toMatch(/scroll-behavior\s*:\s*auto/);
  });
});
