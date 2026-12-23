import {
  getStudentHome,
  type StudentHome,
} from "../../../modules/student-area/services/home";
import { requireStudentPageActor } from "../../../modules/student-area/services/session";
import { StatePanel } from "../../../modules/ui/components/admin-primitives";
import { StudentHomeView } from "./student-home-view";

// Home do aluno (ALU-33 a ALU-41, ALU-45, ALU-48, ALU-55): le os dados do
// aluno da sessao e delega a composicao visual. Toda data e hora chegam
// prontas do servico, no fuso do estudio; falha de leitura vira estado de
// erro com tentativa, nunca uma tela quebrada.

export const dynamic = "force-dynamic";

export default async function StudentHomePage() {
  const { db } = await import("../../../db");
  const actor = await requireStudentPageActor(db);
  if (!actor) return null;

  let home: StudentHome;
  try {
    home = await getStudentHome(db, actor.studentId);
  } catch {
    return (
      <StatePanel
        kind="error"
        title="Não foi possível carregar sua Home"
        retryHref="/aluno"
      />
    );
  }

  return (
    <StudentHomeView
      home={{
        ...home,
        studentName: home.studentName || actor.name,
      }}
    />
  );
}
