import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => undefined }),
}));

import {
  EditStudentForm,
  StudentStatusButton,
  type StudentFormData,
} from "../(admin)/alunos/student-forms";

const avulso: StudentFormData = {
  id: "student-avulso",
  name: "Beatriz Avulsa",
  phone: "11999990000",
  email: "beatriz@exemplo.com",
  birthDate: "",
  enrollmentDate: "2026-12-14",
  planId: null,
  status: "AVULSO",
  notes: "Veio pelo Wellhub",
};

describe("StudentStatusButton", () => {
  it("hides the status action for an AVULSO", () => {
    const html = renderToStaticMarkup(
      createElement(StudentStatusButton, {
        studentId: avulso.id,
        status: "AVULSO",
        hasPlan: true,
      }),
    );

    expect(html).toBe("");
  });
});

describe("StudentForms", () => {
  it("offers Avulsa and renders only its simplified registration fields", () => {
    const html = renderToStaticMarkup(
      createElement(EditStudentForm, { student: avulso, plans: [] }),
    );

    expect(html).toContain('value="AVULSO"');
    expect(html).toContain(">Avulsa</option>");
    for (const field of ["name", "phone", "email", "status", "notes"]) {
      expect(html).toContain(`name="${field}"`);
    }
    for (const field of ["birthDate", "enrollmentDate", "planId"]) {
      expect(html).not.toContain(`name="${field}"`);
    }
    expect(html).not.toContain("Data de nascimento");
    expect(html).not.toContain("Data de matrícula");
    expect(html).not.toContain("Plano (obrigatório");

    const complete = renderToStaticMarkup(
      createElement(EditStudentForm, {
        student: {
          ...avulso,
          status: "EXPERIMENTAL",
          birthDate: "1990-05-10",
        },
        plans: [],
      }),
    );
    expect(complete).toContain('name="birthDate"');
    expect(complete).toContain('name="enrollmentDate"');
    expect(complete).toContain('name="planId"');
  });
});
