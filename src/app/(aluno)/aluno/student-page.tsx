import type { ReactNode } from "react";

import { StudentActionFeedbackProvider } from "./student-action-feedback";

/**
 * Moldura vertical comum das telas do aluno: o shell continua sendo o unico
 * dono de largura, padding horizontal e `main`; aqui entram apenas o ritmo
 * vertical compartilhado e o provider de feedback da pagina.
 */
export function StudentPage({ children }: { children: ReactNode }) {
  return (
    <StudentActionFeedbackProvider>
      <div data-student-page="true" className="flex min-w-0 flex-col gap-7">
        {children}
      </div>
    </StudentActionFeedbackProvider>
  );
}
