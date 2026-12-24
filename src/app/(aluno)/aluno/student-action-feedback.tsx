"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";

import {
  ActionFeedback,
  type ActionFeedbackState,
} from "../../../modules/ui/components/action-feedback";

type ReportStudentActionFeedback = (state: ActionFeedbackState) => void;

const StudentActionFeedbackContext =
  createContext<ReportStudentActionFeedback | null>(null);

/**
 * Provider de feedback da pagina do aluno: guarda o estado fora das acoes que
 * podem sumir no `router.refresh()` e renderiza uma unica regiao de feedback
 * compartilhada. A chave por relatorio garante que uma nova mutacao reabra o
 * feedback mesmo que a mensagem seja igual a anterior dispensada.
 */
export function StudentActionFeedbackProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [feedback, setFeedback] = useState<{
    state: ActionFeedbackState;
    revision: number;
  }>({ state: { ok: false }, revision: 0 });

  const report = useCallback<ReportStudentActionFeedback>((state) => {
    setFeedback((previous) => ({
      state,
      revision: previous.revision + 1,
    }));
  }, []);

  return (
    <StudentActionFeedbackContext.Provider value={report}>
      {children}
      <ActionFeedback key={feedback.revision} state={feedback.state} />
    </StudentActionFeedbackContext.Provider>
  );
}

/** Relator da pagina, ou null fora de um provider (fallback local da acao). */
export function useStudentActionFeedback(): ReportStudentActionFeedback | null {
  return useContext(StudentActionFeedbackContext);
}
