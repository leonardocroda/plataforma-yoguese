import { parseStudentListQuery, type StudentListQuery } from "../../../modules/students/domain/list";
import { listSelectablePlans } from "../../../modules/plans/services/plans";
import { listStudents } from "../../../modules/students/services/students";
import { ResponsiveWorkflow } from "../../../modules/ui/components/responsive-workflow";
import {
  CreateStudentForm,
  EditStudentForm,
  StudentStatusButton,
  type PlanOption,
  type StudentFormData,
} from "./student-forms";
import { StudentList } from "./student-list";

export const dynamic = "force-dynamic";

type StudentSearchParams = {
  search?: string | string[];
  busca?: string | string[];
  status?: string | string[];
  plano?: string | string[];
  editar?: string | string[];
  nova?: string | string[];
};

function singleParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? undefined : value;
}

function studentsHref(
  query: StudentListQuery,
  workflow?: { nova?: boolean; editar?: string },
): string {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.status) params.set("status", query.status);
  if (query.planId) params.set("plano", query.planId);
  if (workflow?.nova) params.set("nova", "1");
  if (workflow?.editar) params.set("editar", workflow.editar);
  const suffix = params.toString();
  return `/alunos${suffix ? `?${suffix}` : ""}`;
}

/** Lista primeiro; somente uma ação explícita monta criação ou edição. */
export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams: Promise<StudentSearchParams>;
}) {
  // O client só é necessário em runtime: o build não exige DATABASE_URL.
  const { db } = await import("../../../db");
  const params = await searchParams;
  const activePlans = await listSelectablePlans(db);
  const query = parseStudentListQuery(
    params,
    activePlans.map((plan) => plan.id),
  );
  const students = await listStudents(db, query);

  const editId = singleParam(params.editar)?.trim();
  let editing = editId
    ? students.find((student) => student.id === editId)
    : undefined;
  // Um deep link de edição não depende dos filtros que escondem a linha.
  if (editId && !editing) {
    const allStudents = await listStudents(db);
    editing = allStudents.find((student) => student.id === editId);
  }

  const createPlans: PlanOption[] = activePlans.map((plan) => ({
    id: plan.id,
    name: plan.name,
  }));
  const editPlans: PlanOption[] = editing
    ? (await listSelectablePlans(db, editing.planId ?? undefined)).map((plan) => ({
        id: plan.id,
        name: plan.name,
      }))
    : [];
  const editingForm: StudentFormData | undefined = editing
    ? {
        id: editing.id,
        name: editing.name,
        phone: editing.phone,
        email: editing.email,
        birthDate: editing.birthDate ?? "",
        enrollmentDate: editing.enrollmentDate,
        planId: editing.planId,
        status: editing.status,
        notes: editing.notes,
      }
    : undefined;
  const showCreate = !editId && singleParam(params.nova) === "1";

  const overview = (
    <StudentList
      students={students}
      plans={createPlans}
      query={query}
      createHref={studentsHref(query, { nova: true })}
      editHref={(studentId) => studentsHref(query, { editar: studentId })}
      renderStatusAction={(student) => (
        <StudentStatusButton
          studentId={student.id}
          status={student.status}
          hasPlan={Boolean(student.planId)}
        />
      )}
    />
  );
  const closeHref = studentsHref(query);

  return (
    <div>
      {editingForm ? (
        <ResponsiveWorkflow
          title="Editar aluna"
          closeHref={closeHref}
          overview={overview}
          aside={<p className="text-[14px] text-[color:var(--cinza)]">{editingForm.name}</p>}
        >
          <EditStudentForm
            key={editingForm.id}
            student={editingForm}
            plans={editPlans}
          />
        </ResponsiveWorkflow>
      ) : showCreate ? (
        <ResponsiveWorkflow
          title="Nova aluna"
          closeHref={closeHref}
          overview={overview}
        >
          <CreateStudentForm plans={createPlans} />
        </ResponsiveWorkflow>
      ) : (
        overview
      )}
    </div>
  );
}
