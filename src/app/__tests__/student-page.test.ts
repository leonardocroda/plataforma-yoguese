import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { StudentPage } from "../(aluno)/aluno/student-page";

// ALUV-44, ALUV-45, ALUV-46, ALUV-50: todas as telas do aluno usam o mesmo
// ritmo vertical e o mesmo escopo de feedback; o shell continua dono unico do
// container horizontal e nao existe `main` ou rolagem aninhada.

const source = readFileSync("src/app/(aluno)/aluno/student-page.tsx", "utf8");

describe("student page frame", () => {
  it("wraps children in the shared vertical rhythm and feedback provider", () => {
    const html = renderToStaticMarkup(
      createElement(StudentPage, null, createElement("h1", null, "Titulo")),
    );

    expect(html).toContain('data-student-page="true"');
    expect(html).toContain("flex min-w-0 flex-col gap-7");
    expect(html).toContain("<h1>Titulo</h1>");
    expect(html).toContain("gap-7");
  });

  it("does not introduce a second main, horizontal padding or nested scroller", () => {
    expect(source).toContain("StudentActionFeedbackProvider");
    expect(source).not.toContain("<main");
    expect(source).not.toContain("overflow-y");
    expect(source).not.toContain("overflow-auto");
    expect(source).not.toContain("max-w-");
    expect(source).not.toContain("px-");
  });
});
