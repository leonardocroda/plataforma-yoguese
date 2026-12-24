import { describe, expect, it } from "vitest";
import {
  emptyMakeupReason,
  MAKEUP_EMPTY_MESSAGES,
  makeupBookedMessage,
  mapStudentMakeupError,
  selectEarliestValidCredit,
  STUDENT_MAKEUP_ERROR_MESSAGES,
  type MakeupCreditCandidate,
} from "../makeup";

// Regras puras da reposicao do aluno (ALU-57, ALU-59, ALU-60, ALU-66,
// ALU-67, ALU-69).

function credit(
  overrides: Partial<MakeupCreditCandidate> &
    Pick<MakeupCreditCandidate, "id" | "expiresAt">,
): MakeupCreditCandidate {
  return {
    studentId: "student-1",
    status: "DISPONIVEL",
    ...overrides,
  };
}

const NOW = new Date("2026-12-01T12:00:00Z"); // 09h no estudio
const OCCURRENCE = {
  studentId: "student-1",
  date: "2026-12-10",
  startTime: "19:00:00",
};

describe("student makeup domain", () => {
  it("selects the available valid credit that expires first", () => {
    // Dois creditos validos: escolhe o que vence primeiro
    const later = credit({
      id: "later",
      expiresAt: new Date("2026-12-20T23:59:59.999-03:00"),
    });
    const earlier = credit({
      id: "earlier",
      expiresAt: new Date("2026-12-12T23:59:59.999-03:00"),
    });
    expect(
      selectEarliestValidCredit([later, earlier], OCCURRENCE, NOW)?.id,
    ).toBe("earlier");

    // Ordem de entrada invertida continua escolhendo o mais antigo
    expect(
      selectEarliestValidCredit([earlier, later], OCCURRENCE, NOW)?.id,
    ).toBe("earlier");

    // Credito de outro aluno, reservado, utilizado, cancelado e vencido ficam
    // de fora mesmo que vençam antes
    const invalid = [
      credit({
        id: "other-student",
        studentId: "student-2",
        expiresAt: new Date("2026-12-05T23:59:59.999-03:00"),
      }),
      credit({
        id: "reserved",
        status: "RESERVADO",
        expiresAt: new Date("2026-12-06T23:59:59.999-03:00"),
      }),
      credit({
        id: "used",
        status: "UTILIZADO",
        expiresAt: new Date("2026-12-07T23:59:59.999-03:00"),
      }),
      credit({
        id: "cancelled",
        status: "CANCELADO",
        expiresAt: new Date("2026-12-08T23:59:59.999-03:00"),
      }),
      credit({
        id: "expired",
        expiresAt: new Date("2026-11-30T23:59:59.999-03:00"),
      }),
    ];
    expect(
      selectEarliestValidCredit([...invalid, later, earlier], OCCURRENCE, NOW)
        ?.id,
    ).toBe("earlier");

    // Credito que vence antes do inicio da aula nao vale para a ocorrencia,
    // mesmo ainda nao vencido agora
    const expiresBeforeClass = credit({
      id: "expires-before-class",
      expiresAt: new Date("2026-12-10T18:59:59.999-03:00"),
    });
    expect(
      selectEarliestValidCredit([expiresBeforeClass, later], OCCURRENCE, NOW)
        ?.id,
    ).toBe("later");

    // Inicio exatamente no vencimento ainda vale (<= expiresAt)
    const expiresAtClassStart = credit({
      id: "at-start",
      expiresAt: new Date("2026-12-10T19:00:00.000-03:00"),
    });
    expect(
      selectEarliestValidCredit([expiresAtClassStart, later], OCCURRENCE, NOW)
        ?.id,
    ).toBe("at-start");

    // Empate no vencimento usa o id como desempate estavel
    const tieB = credit({
      id: "b",
      expiresAt: new Date("2026-12-12T23:59:59.999-03:00"),
    });
    const tieA = credit({
      id: "a",
      expiresAt: new Date("2026-12-12T23:59:59.999-03:00"),
    });
    expect(
      selectEarliestValidCredit([tieB, tieA], OCCURRENCE, NOW)?.id,
    ).toBe("a");

    // Sem nenhum credito valido devolve null
    expect(selectEarliestValidCredit(invalid, OCCURRENCE, NOW)).toBeNull();
    expect(selectEarliestValidCredit([], OCCURRENCE, NOW)).toBeNull();
  });

  it("builds the booking confirmation with date time and modality", () => {
    const message = makeupBookedMessage({
      date: "2026-12-16",
      startTime: "19:00:00",
      classTypeName: "Yoga intenso",
    });
    expect(message).toBe(
      "Aula extra agendada para Quarta, 16 de dezembro, às 19h - Yoga intenso.",
    );
  });

  it("maps raw makeup errors to clear student messages", () => {
    expect(mapStudentMakeupError("limite de 2 reposicoes por semana atingido"))
      .toBe(STUDENT_MAKEUP_ERROR_MESSAGES.weeklyLimit);
    expect(mapStudentMakeupError("aluno ja tem aula ativa nesta data")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.activeClassOnDate,
    );
    expect(mapStudentMakeupError("sem vaga disponivel nesta ocorrencia")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.fullOccurrence,
    );
    expect(mapStudentMakeupError("ocorrencia bloqueada por feriado/recesso"))
      .toBe(STUDENT_MAKEUP_ERROR_MESSAGES.occurrenceCancelled);
    expect(mapStudentMakeupError("ocorrencia cancelada")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.occurrenceCancelled,
    );
    expect(
      mapStudentMakeupError("ocorrencia no passado nao aceita aviso"),
    ).toBe(STUDENT_MAKEUP_ERROR_MESSAGES.fallback);
    expect(
      mapStudentMakeupError(
        "aula ja comecou: o aviso nao pode ser registrado",
      ),
    ).toBe(STUDENT_MAKEUP_ERROR_MESSAGES.occurrenceStarted);
    expect(
      mapStudentMakeupError("data passada nao permite materializacao para agendamento"),
    ).toBe(STUDENT_MAKEUP_ERROR_MESSAGES.unavailableOccurrence);
    expect(
      mapStudentMakeupError("aluno ja possui reserva ativa nesta ocorrencia"),
    ).toBe(STUDENT_MAKEUP_ERROR_MESSAGES.duplicateBooking);
    expect(
      mapStudentMakeupError("aluno ja e horario fixo nesta ocorrencia"),
    ).toBe(STUDENT_MAKEUP_ERROR_MESSAGES.fixedClassConflict);

    // Creditos
    expect(mapStudentMakeupError("aluno nao tem credito disponivel")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.noCredit,
    );
    expect(mapStudentMakeupError("reposicao exige credito disponivel")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.noCredit,
    );
    expect(mapStudentMakeupError("credito indisponivel para uso")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.noCredit,
    );
    expect(mapStudentMakeupError("credito vencido")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.noCredit,
    );
    expect(
      mapStudentMakeupError(
        "aula de reposicao comeca depois do vencimento do credito",
      ),
    ).toBe(STUDENT_MAKEUP_ERROR_MESSAGES.noCredit);
    expect(mapStudentMakeupError("credito pertence a outro aluno")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.creditNotFound,
    );
    expect(mapStudentMakeupError("credito nao encontrado")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.creditNotFound,
    );

    // Cancelamento
    expect(mapStudentMakeupError("reserva nao encontrada")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.bookingNotFound,
    );
    expect(mapStudentMakeupError("reserva pertence a outro aluno")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.bookingNotFound,
    );
    expect(mapStudentMakeupError("reserva nao esta ativa")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.bookingNotActive,
    );
    expect(
      mapStudentMakeupError("reserva nao e reposicao, experimental ou avulsa"),
    ).toBe(STUDENT_MAKEUP_ERROR_MESSAGES.notMakeup);

    // Mensagem desconhecida ou vazia nunca vaza o texto cru
    expect(mapStudentMakeupError("erro interno do banco xyz")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.fallback,
    );
    expect(mapStudentMakeupError(null)).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.fallback,
    );
    expect(mapStudentMakeupError(undefined)).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.fallback,
    );

    // As mensagens do aluno sao frases claras, sem termos internos nem a
    // terminologia antiga; so o nome do credito de reposicao permanece.
    const all = [
      ...Object.values(STUDENT_MAKEUP_ERROR_MESSAGES),
      ...Object.values(MAKEUP_EMPTY_MESSAGES),
    ];
    for (const text of all) {
      expect(text).toMatch(/[áàâãéêíóôõúç]/i);
      expect(text).not.toMatch(/aluna|slot|booking|sess(ã|a)o/i);
      const withoutCreditName = text.replace(
        /crédito de reposição/gi,
        "",
      );
      expect(withoutCreditName, text).not.toMatch(/reposi|repor/i);
      expect(text, text).not.toMatch(/experimental|avulsa/i);
    }
    expect(all.filter((text) => /aula extra|aulas extras/i.test(text)).length)
      .toBeGreaterThanOrEqual(9);
  });

  it("keeps mapping raw internal error phrases to the neutral student copy", () => {
    expect(mapStudentMakeupError("aluno ja e horario fixo nesta ocorrencia")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.fixedClassConflict,
    );
    expect(mapStudentMakeupError("reserva nao e reposicao, experimental ou avulsa")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.notMakeup,
    );
    expect(mapStudentMakeupError("turma inativa")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.unavailableOccurrence,
    );
    expect(mapStudentMakeupError("credito ja utilizado")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.noCredit,
    );
    expect(mapStudentMakeupError("reserva pertence a outro aluno")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.bookingNotFound,
    );
    expect(mapStudentMakeupError("erro cru desconhecido")).toBe(
      STUDENT_MAKEUP_ERROR_MESSAGES.fallback,
    );
  });

  it("returns the empty makeups reason for each blocking flag", () => {
    const clear = {
      hasValidCredit: true,
      weeklyLimitReached: false,
      hasActiveClassOnDate: false,
      hasAvailableOccurrence: true,
      hasOpenSpot: true,
      occurrenceStarted: false,
    };

    expect(emptyMakeupReason(clear)).toBeNull();

    const cases: Array<[Partial<typeof clear>, string]> = [
      [{ hasValidCredit: false }, MAKEUP_EMPTY_MESSAGES.noCredit],
      [{ weeklyLimitReached: true }, MAKEUP_EMPTY_MESSAGES.weeklyLimit],
      [
        { hasActiveClassOnDate: true },
        MAKEUP_EMPTY_MESSAGES.activeClassOnDate,
      ],
      [{ occurrenceStarted: true }, MAKEUP_EMPTY_MESSAGES.occurrenceStarted],
      [
        { hasAvailableOccurrence: false },
        MAKEUP_EMPTY_MESSAGES.occurrenceUnavailable,
      ],
      [{ hasOpenSpot: false }, MAKEUP_EMPTY_MESSAGES.fullOccurrence],
    ];

    for (const [override, expected] of cases) {
      expect(emptyMakeupReason({ ...clear, ...override })).toBe(expected);
    }

    // Prioridade: sem credito vence os demais bloqueios
    expect(
      emptyMakeupReason({
        ...clear,
        hasValidCredit: false,
        weeklyLimitReached: true,
        hasOpenSpot: false,
      }),
    ).toBe(MAKEUP_EMPTY_MESSAGES.noCredit);
  });
});
