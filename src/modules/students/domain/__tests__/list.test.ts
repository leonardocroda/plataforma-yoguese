import { describe, expect, it } from "vitest";

import {
  filterAndSortStudents,
  parseStudentListQuery,
  type StudentListRecord,
} from "../list";

const ACTIVE_PLAN = "11111111-1111-1111-1111-111111111111";
const OTHER_PLAN = "22222222-2222-2222-2222-222222222222";

function student(
  name: string,
  status: StudentListRecord["status"],
  overrides: Partial<StudentListRecord> = {},
): StudentListRecord {
  return {
    name,
    status,
    phone: "11999990000",
    email: `${name.toLowerCase().replaceAll(" ", ".")}@teste.com`,
    planId: null,
    ...overrides,
  };
}

describe("student list", () => {
  it("filters by name or phone and sorts pending first", () => {
    const people = [
      student("Zuleica Ativa", "ATIVO", { planId: ACTIVE_PLAN }),
      student("Bruno Pendente", "AGUARDANDO_MATRICULA"),
      student("Carla Experimental", "EXPERIMENTAL"),
      student("Ana Inativa", "INATIVO"),
      student("Ana Ativa", "ATIVO", {
        phone: "+55 (11) 98765-4321",
        email: "ana.ativa@yoguese.com",
        planId: ACTIVE_PLAN,
      }),
      student("Beatriz Ativa", "ATIVO", { planId: OTHER_PLAN }),
      student("Alberto Pendente", "AGUARDANDO_MATRICULA"),
      student("Bárbara Inativa", "INATIVO"),
    ];

    expect(
      filterAndSortStudents(people, { search: "  aNa aTiVa  " }).map(
        (person) => person.name,
      ),
    ).toEqual(["Ana Ativa"]);
    expect(
      filterAndSortStudents(people, { search: "(11) 98765-4321" }).map(
        (person) => person.name,
      ),
    ).toEqual(["Ana Ativa"]);
    expect(
      filterAndSortStudents(people, { search: "ANA.ATIVA@yoguese.com" }).map(
        (person) => person.name,
      ),
    ).toEqual(["Ana Ativa"]);
    expect(
      filterAndSortStudents(people, { search: "yoguese.com" }),
    ).toEqual([]);

    expect(
      filterAndSortStudents(people, {
        status: "ATIVO",
        planId: ACTIVE_PLAN,
      }).map((person) => person.name),
    ).toEqual(["Ana Ativa", "Zuleica Ativa"]);

    expect(
      filterAndSortStudents(people, {}).map((person) => person.name),
    ).toEqual([
      "Ana Ativa",
      "Beatriz Ativa",
      "Zuleica Ativa",
      "Alberto Pendente",
      "Bruno Pendente",
      "Carla Experimental",
      "Ana Inativa",
      "Bárbara Inativa",
    ]);
  });

  it("orders AVULSO after ATIVO and before AGUARDANDO_MATRICULA", () => {
    const people = [
      student("Experimental", "EXPERIMENTAL"),
      student("Pendente", "AGUARDANDO_MATRICULA"),
      student("Avulsa", "AVULSO"),
      student("Inativa", "INATIVO"),
      student("Ativa", "ATIVO"),
    ];

    expect(
      filterAndSortStudents(people).map((person) => person.status),
    ).toEqual([
      "ATIVO",
      "AVULSO",
      "AGUARDANDO_MATRICULA",
      "EXPERIMENTAL",
      "INATIVO",
    ]);
  });

  it("filters students by AVULSO", () => {
    const query = parseStudentListQuery({ status: "AVULSO" });
    const people = [
      student("Ativa", "ATIVO"),
      student("Avulsa", "AVULSO"),
      student("Pendente", "AGUARDANDO_MATRICULA"),
    ];

    expect(query).toEqual({ status: "AVULSO" });
    expect(
      filterAndSortStudents(people, query).map((person) => person.name),
    ).toEqual(["Avulsa"]);
  });

  it("parses canonical and legacy URL params with an active-plan allowlist", () => {
    expect(
      parseStudentListQuery(
        {
          search: "  Marina  ",
          status: "ATIVO",
          plano: ACTIVE_PLAN,
        },
        [ACTIVE_PLAN],
      ),
    ).toEqual({ search: "Marina", status: "ATIVO", planId: ACTIVE_PLAN });

    expect(
      parseStudentListQuery({ busca: " (11) 99999-0000 " }, [ACTIVE_PLAN]),
    ).toEqual({ search: "(11) 99999-0000" });
  });

  it("falls back safely for malformed status, plan and repeated params", () => {
    expect(
      parseStudentListQuery(
        {
          search: ["Ana", "Outra"],
          status: "REMOVIDA",
          plano: OTHER_PLAN,
        },
        [ACTIVE_PLAN],
      ),
    ).toEqual({ search: "Ana" });
    expect(
      parseStudentListQuery(
        { status: ["ATIVO"], plano: [ACTIVE_PLAN] },
        [ACTIVE_PLAN],
      ),
    ).toEqual({});
  });
});
