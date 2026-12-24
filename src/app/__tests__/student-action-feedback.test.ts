import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  StudentActionFeedbackProvider,
  useStudentActionFeedback,
} from "../(aluno)/aluno/student-action-feedback";

// ALUV-34, ALUV-43, ALUV-51, ALUV-65, ALUV-71, ALUV-72: o feedback da pagina
// sobrevive ao refresh que desmonta o card/ação que originou a mutação e
// continua tendo fallback local quando a ação e renderizada isoladamente.

const source = readFileSync(
  "src/app/(aluno)/aluno/student-action-feedback.tsx",
  "utf8",
);

function Probe() {
  const report = useStudentActionFeedback();
  return createElement("span", {
    "data-feedback-report": report === null ? "fallback" : "provider",
  });
}

describe("student action feedback", () => {
  it("returns null outside a provider so standalone actions keep local feedback", () => {
    const html = renderToStaticMarkup(createElement(Probe));
    expect(html).toContain('data-feedback-report="fallback"');
  });

  it("renders children and exactly one shared ActionFeedback inside a provider", () => {
    const html = renderToStaticMarkup(
      createElement(
        StudentActionFeedbackProvider,
        null,
        createElement(Probe),
        createElement("p", null, "Tela do aluno"),
      ),
    );

    expect(html).toContain('data-feedback-report="provider"');
    expect(html).toContain("Tela do aluno");
    expect(source.match(/<ActionFeedback\b/g)).toHaveLength(1);
    expect(source).toContain("<ActionFeedback key={feedback.revision} state={feedback.state} />");
  });

  it("keeps reported success and error state at page scope after the trigger unmounts", () => {
    expect(source).toContain("useState<{");
    expect(source).toContain("const report = useCallback<ReportStudentActionFeedback>");
    expect(source).toContain("state,");
    expect(source).toContain("revision: previous.revision + 1");
    expect(source).toContain("{children}");
    // A regiao de feedback e irma dos children, nao filha do card/ação.
    expect(source.indexOf("{children}")).toBeLessThan(
      source.indexOf("<ActionFeedback"),
    );
    expect(source).toContain("value={report}");
  });
});
