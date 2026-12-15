import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  StudentList,
  type StudentListItem,
} from "../../../app/(admin)/alunos/student-list";
import { filterAndSortStudents } from "../../students/domain/list";

const students: StudentListItem[] = [
  {
    id: "student-1",
    name: "Ana Walk",
    phone: "(11) 99876-1234",
    email: "ana@exemplo.com",
    status: "ATIVO",
    planId: "plan-1",
    planName: "Mensal 2x",
  },
];

const defaultProps = {
  students,
  plans: [{ id: "plan-1", name: "Mensal 2x" }],
  query: {},
  createHref: "/alunos?nova=1",
  editHref: (id: string) => `/alunos?editar=${id}`,
};

describe("StudentList", () => {
  it("shows name, status and plan and keeps the list before the form", () => {
    const html = renderToStaticMarkup(
      createElement(
        StudentList,
        { ...defaultProps },
        createElement("form", { "aria-label": "Editar cadastro da aluna" }),
      ),
    );

    expect(html).toContain("Ana Walk");
    expect(html).toContain("Ativa");
    expect(html).toContain("Mensal 2x");
    expect(html).toContain("(11) 99876-1234");
    expect(html).toContain("Nova aluna");
    expect(html).toContain('href="/alunos?nova=1"');
    expect(html).toContain('href="/alunos?editar=student-1"');
    expect(html).toContain('href="/alunos/student-1"');
    expect(html.indexOf("Ana Walk")).toBeLessThan(
      html.indexOf('aria-label="Editar cadastro da aluna"'),
    );

    const bare = renderToStaticMarkup(createElement(StudentList, defaultProps));
    expect(bare).not.toContain('aria-label="Cadastrar nova aluna"');
    expect(bare).not.toContain('aria-label="Editar cadastro da aluna"');
    expect(bare).toContain("min-w-0");
    expect(bare).toContain("flex-wrap");
    expect(bare).toContain("min-h-11");
  });

  it("shows the Avulsa label and filter option", () => {
    const html = renderToStaticMarkup(
      createElement(StudentList, {
        ...defaultProps,
        students: [
          {
            id: "student-avulso",
            name: "Beatriz Avulsa",
            phone: "(11) 99999-0000",
            email: "beatriz@exemplo.com",
            status: "AVULSO",
            planId: null,
            planName: null,
          },
        ],
      }),
    );

    expect(html).toContain('<span class="chip cl">Avulsa</span>');
    expect(html).toContain('<option value="AVULSO">Avulsas</option>');
  });

  it("distinguishes an empty register from a search without results", () => {
    const empty = renderToStaticMarkup(
      createElement(StudentList, { ...defaultProps, students: [] }),
    );
    expect(empty).toContain("Nenhuma aluna cadastrada ainda");
    expect(empty).toContain("Cadastre a primeira aluna");
    expect(empty).not.toContain("Nenhuma aluna encontrada");

    const noResult = renderToStaticMarkup(
      createElement(StudentList, {
        ...defaultProps,
        students: [],
        query: { search: "nome inexistente" },
      }),
    );
    expect(noResult).toContain("Nenhuma aluna encontrada");
    expect(noResult).toContain("Limpar filtros");
    expect(noResult).not.toContain("Nenhuma aluna cadastrada ainda");
  });

  it("filters by name or phone and sorts pending first", () => {
    const html = renderToStaticMarkup(
      createElement(StudentList, {
        ...defaultProps,
        query: { search: "Ana", status: "ATIVO", planId: "plan-1" },
      }),
    );

    expect(html).toContain('method="get"');
    expect(html).toContain('name="search"');
    expect(html).toContain('value="Ana"');
    expect(html).toContain('name="status"');
    expect(html).toContain('name="plano"');
    expect(html).toContain('value="ATIVO"');
    expect(html).toContain('value="AGUARDANDO_MATRICULA"');
    expect(html).toContain('value="EXPERIMENTAL"');
    expect(html).toContain('value="INATIVO"');
    expect(html).toContain("Ativas");
    expect(html).toContain("Aguardando matrícula");
    expect(html).toContain("Experimentais");
    expect(html).toContain("Inativas");
    expect(html).toContain('value="plan-1"');
    expect(html).toContain("Mensal 2x");
    expect(html).toContain("3 filtros ativos");
    expect(html).toContain("Para buscar por e-mail, informe um endereço com @.");
    expect(html).not.toContain("plan-2");

    const records = [
      { name: "Inativa", phone: "", email: "", status: "INATIVO" as const, planId: "plan-1" },
      { name: "Zena", phone: "", email: "", status: "ATIVO" as const, planId: "plan-1" },
      { name: "Outro plano", phone: "", email: "", status: "ATIVO" as const, planId: "plan-2" },
      { name: "Ana", phone: "", email: "", status: "ATIVO" as const, planId: "plan-1" },
    ];
    expect(
      filterAndSortStudents(records, { status: "ATIVO", planId: "plan-1" }).map((item) => item.name),
    ).toEqual(["Ana", "Zena"]);
    expect(filterAndSortStudents(records).map((item) => item.name)[0]).toBe("Ana");
  });
});
