import Link from "next/link";

import {
  classWeekdayLabel,
  groupClassConfiguration,
  type ClassModalityGroup,
} from "../../../modules/classes/domain/list";
import {
  listAllClassTypes,
  listAllSlots,
  type ClassTypeWithStatus,
} from "../../../modules/classes/services/classes";
import {
  PageHeader,
  StatePanel,
} from "../../../modules/ui/components/admin-primitives";
import { Chip } from "../../../modules/ui/components/kit";
import { ResponsiveWorkflow } from "../../../modules/ui/components/responsive-workflow";
import { CreateModalityForm, ModalityCardForms } from "./modality-forms";
import { CreateClassForm } from "./turma-create-form";
import { ClassCardForms } from "./turma-edit-forms";

export const dynamic = "force-dynamic";

type ClassResource = "turmas" | "modalidades";
type ClassSearchParams = {
  recurso?: string | string[];
  nova?: string | string[];
  editar?: string | string[];
};

function singleParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? undefined : value;
}

function classesHref(
  resource: ClassResource,
  workflow?: { nova?: boolean; editar?: string },
): string {
  const params = new URLSearchParams();
  if (resource === "modalidades") params.set("recurso", resource);
  if (workflow?.nova) {
    params.set("recurso", resource);
    params.set("nova", "1");
  }
  if (workflow?.editar) {
    params.set("recurso", resource);
    params.set("editar", workflow.editar);
  }
  const suffix = params.toString();
  return `/turmas${suffix ? `?${suffix}` : ""}`;
}

function formatTime(time: string): string {
  return time.slice(0, 5);
}

function ClassGroups({
  groups,
  emptyTitle,
  emptyBody,
}: {
  groups: ClassModalityGroup[];
  emptyTitle: string;
  emptyBody: string;
}) {
  if (groups.length === 0) {
    return <StatePanel kind="empty" title={emptyTitle} body={emptyBody} />;
  }

  return (
    <div className="grid gap-5">
      {groups.map((group) => (
        <section
          key={group.classTypeId}
          data-class-modality={group.classTypeId}
          aria-labelledby={`class-modality-${group.classTypeId}`}
          className="rounded-[var(--r-md)] border border-[var(--linha)] bg-[var(--pena)] p-4"
        >
          <div className="mb-2 flex flex-wrap items-center gap-3">
            <h4
              id={`class-modality-${group.classTypeId}`}
              className="text-[19px] font-extrabold tracking-[-0.02em]"
            >
              {group.classTypeName}
            </h4>
            {group.classTypeStatus === "INATIVA" ? (
              <Chip variant="cl">Modalidade inativa</Chip>
            ) : null}
          </div>
          <ul className="m-0 list-none p-0">
            {group.classes.map((item) => (
              <li
                key={item.id}
                data-class-id={item.id}
                className="flex flex-col gap-3 border-t border-t-[var(--linha)] py-4 first:border-t-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="tnum text-[15px] font-semibold text-[color:var(--grafite)]">
                    {classWeekdayLabel(item.weekday)} · {formatTime(item.startTime)}–{formatTime(item.endTime)}
                  </p>
                  <p className="mt-1 text-[13.5px] text-[color:var(--cinza)]">
                    Capacidade {item.capacity} alunas
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Chip variant={item.status === "ATIVA" ? undefined : "cl"}>
                    {item.status === "ATIVA" ? "Ativa" : "Inativa"}
                  </Chip>
                  <Link
                    className="btn btn-txt peq"
                    href={classesHref("turmas", { editar: item.id })}
                  >
                    Editar
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function ModalityRows({
  items,
  emptyTitle,
  emptyBody,
}: {
  items: ClassTypeWithStatus[];
  emptyTitle: string;
  emptyBody: string;
}) {
  if (items.length === 0) {
    return <StatePanel kind="empty" title={emptyTitle} body={emptyBody} />;
  }

  return (
    <ul className="m-0 grid list-none gap-3 p-0">
      {items.map((item) => (
        <li
          key={item.id}
          data-modality-id={item.id}
          className={`flex flex-col gap-3 rounded-[var(--r-md)] border p-4 sm:flex-row sm:items-center sm:justify-between ${
            item.status === "ATIVA"
              ? "border-[var(--linha)] bg-[var(--pena)]"
              : "border-dashed border-[var(--linha)]"
          }`}
        >
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <strong className="break-words text-[18px]">{item.name}</strong>
            <Chip variant={item.status === "ATIVA" ? undefined : "cl"}>
              {item.status === "ATIVA" ? "Ativa" : "Inativa"}
            </Chip>
          </div>
          <Link
            className="btn btn-txt peq self-start"
            href={classesHref("modalidades", { editar: item.id })}
          >
            Editar
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Lista primeiro; recurso e formulário aberto ficam na URL. */
export default async function AdminClassesPage({
  searchParams,
}: {
  searchParams: Promise<ClassSearchParams>;
}) {
  const { db } = await import("../../../db");
  const params = await searchParams;
  const resource: ClassResource = singleParam(params.recurso) === "modalidades"
    ? "modalidades"
    : "turmas";
  const [classTypes, slots] = await Promise.all([
    listAllClassTypes(db),
    listAllSlots(db),
  ]);
  const configuration = groupClassConfiguration(classTypes, slots);
  const editId = singleParam(params.editar)?.trim();
  const editingClass = resource === "turmas" && editId
    ? slots.find((item) => item.id === editId)
    : undefined;
  const editingModality = resource === "modalidades" && editId
    ? classTypes.find((item) => item.id === editId)
    : undefined;
  const showCreate = !editId && singleParam(params.nova) === "1";
  const hasWorkflow = Boolean(editingClass || editingModality || showCreate);
  const closeHref = classesHref(resource);

  const overview = (
    <div data-class-config="true">
      <PageHeader
        title="Turmas e modalidades"
        description="Consulte a grade do estúdio antes de criar ou alterar um horário."
        action={!hasWorkflow ? (
          <Link
            className="btn btn-prim"
            href={classesHref(resource, { nova: true })}
          >
            {resource === "turmas" ? "Nova turma" : "Nova modalidade"}
          </Link>
        ) : undefined}
      />

      <nav aria-label="Configuração de turmas" className="mb-6 flex flex-wrap gap-3">
        {(["turmas", "modalidades"] as const).map((item) => (
          <Link
            key={item}
            href={classesHref(item)}
            aria-current={resource === item ? "page" : undefined}
            className={resource === item ? "btn btn-prim" : "btn btn-sec"}
          >
            {item === "turmas" ? "Turmas" : "Modalidades"}
          </Link>
        ))}
      </nav>

      {editId && !editingClass && !editingModality ? (
        <div className="mb-6">
          <StatePanel
            kind="empty"
            title={resource === "turmas" ? "Turma não encontrada" : "Modalidade não encontrada"}
            body="O endereço não corresponde a um registro cadastrado. Nenhum outro registro foi selecionado."
          />
        </div>
      ) : null}

      <section data-class-resource={resource} aria-labelledby="class-resource-title">
        <h2 id="class-resource-title" className="sr-only">
          {resource === "turmas" ? "Turmas" : "Modalidades"}
        </h2>
        {resource === "turmas" ? (
          <div className="grid gap-8">
            <section data-class-status="active" aria-labelledby="active-classes">
              <h3 id="active-classes" className="mb-3 text-[22px] font-extrabold">Turmas ativas</h3>
              <ClassGroups
                groups={configuration.classes.active}
                emptyTitle="Nenhuma turma ativa"
                emptyBody="Crie uma turma para incluir um novo horário na grade."
              />
            </section>
            <section data-class-status="inactive" aria-labelledby="inactive-classes">
              <h3 id="inactive-classes" className="mb-3 text-[22px] font-extrabold">Turmas inativas</h3>
              <ClassGroups
                groups={configuration.classes.inactive}
                emptyTitle="Nenhuma turma inativa"
                emptyBody="Turmas desativadas continuam aqui, com o histórico preservado."
              />
            </section>
          </div>
        ) : (
          <div className="grid gap-8">
            <section aria-labelledby="active-modalities">
              <h3 id="active-modalities" className="mb-3 text-[22px] font-extrabold">Modalidades ativas</h3>
              <ModalityRows
                items={configuration.modalities.active}
                emptyTitle="Nenhuma modalidade ativa"
                emptyBody="Crie ou reative uma modalidade para usá-la em uma turma."
              />
            </section>
            <section aria-labelledby="inactive-modalities">
              <h3 id="inactive-modalities" className="mb-3 text-[22px] font-extrabold">Modalidades inativas</h3>
              <ModalityRows
                items={configuration.modalities.inactive}
                emptyTitle="Nenhuma modalidade inativa"
                emptyBody="Modalidades desativadas continuam disponíveis para consulta e edição."
              />
            </section>
          </div>
        )}
      </section>
    </div>
  );

  return (
    <main>
      {editingClass ? (
        <ResponsiveWorkflow
          title="Editar turma"
          closeHref={closeHref}
          overview={overview}
          aside={(
            <div>
              <p className="font-semibold">{editingClass.classTypeName}</p>
              <p className="mt-2 text-[14px] text-[color:var(--cinza)]">
                Ao mudar o dia ou horário, as próximas ocorrências da grade antiga poderão ser canceladas e gerar créditos para as alunas fixas.
              </p>
            </div>
          )}
        >
          <ClassCardForms
            key={editingClass.id}
            slotId={editingClass.id}
            weekday={editingClass.weekday}
            startTime={formatTime(editingClass.startTime)}
            endTime={formatTime(editingClass.endTime)}
            capacity={editingClass.capacity}
            status={editingClass.status}
          />
        </ResponsiveWorkflow>
      ) : editingModality ? (
        <ResponsiveWorkflow
          title="Editar modalidade"
          closeHref={closeHref}
          overview={overview}
          aside={<p className="text-[14px] text-[color:var(--cinza)]">{editingModality.name}</p>}
        >
          <ModalityCardForms
            key={editingModality.id}
            classTypeId={editingModality.id}
            name={editingModality.name}
            status={editingModality.status}
          />
        </ResponsiveWorkflow>
      ) : showCreate && resource === "turmas" ? (
        <ResponsiveWorkflow title="Nova turma" closeHref={closeHref} overview={overview}>
          <CreateClassForm
            classTypes={configuration.modalities.active.map(({ id, name }) => ({ id, name }))}
          />
        </ResponsiveWorkflow>
      ) : showCreate ? (
        <ResponsiveWorkflow title="Nova modalidade" closeHref={closeHref} overview={overview}>
          <CreateModalityForm />
        </ResponsiveWorkflow>
      ) : (
        overview
      )}
    </main>
  );
}
