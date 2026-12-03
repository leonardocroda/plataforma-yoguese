"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import {
  blockClassSlotDateAction,
  unblockClassSlotDateAction,
} from "../../../modules/classes/actions";
import { cancelOccurrenceByStudioAction } from "../../../modules/credits/actions";
import { ActionFeedback } from "../../../modules/ui/components/action-feedback";
import { ConfirmDialog } from "../../../modules/ui/components/confirm-dialog";
import type { GradeOccurrence } from "./agenda-overview";

type ActionState = { ok: boolean; message: string };
const INITIAL_STATE: ActionState = { ok: false, message: "" };

function OccurrenceBlockAction({
  classSlotId,
  date,
  classBlocked,
}: {
  classSlotId: string;
  date: string;
  classBlocked: boolean;
}) {
  const router = useRouter();
  const formId = `occurrence-block-${classSlotId}-${date}`;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async () => {
      const result = classBlocked
        ? await unblockClassSlotDateAction({ classSlotId, date })
        : await blockClassSlotDateAction({ classSlotId, date });
      if (!result.ok) return { ok: false, message: result.error };
      return {
        ok: true,
        message: classBlocked
          ? "Bloqueio da turma nesta data removido."
          : "Turma bloqueada nesta data.",
      };
    },
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  return (
    <div>
      <h4 className="text-[16px] font-extrabold">Alteração da agenda</h4>
      <p className="mt-1 text-[14px] text-[color:var(--cinza)]">
        {classBlocked
          ? "Desbloqueie para colocar esta aula de volta na agenda."
          : "Bloqueie somente esta data, sem alterar os demais horários da turma."}
      </p>
      <form id={formId} action={formAction} className="mt-3">
        <ConfirmDialog
          formId={formId}
          trigger={classBlocked ? "Desbloquear aula nesta data" : "Bloquear aula nesta data"}
          title={classBlocked ? "Desbloquear aula nesta data?" : "Bloquear aula nesta data?"}
          consequence={
            classBlocked
              ? "A aula voltará para a agenda nesta data. As reservas canceladas pelo bloqueio não serão restauradas."
              : "A aula ficará bloqueada nesta data. As reservas ativas serão canceladas e os créditos de reposição serão devolvidos."
          }
          confirmLabel={classBlocked ? "Sim, desbloquear a aula" : "Sim, bloquear a aula"}
          cancelLabel={classBlocked ? "Manter bloqueio" : "Manter aula disponível"}
          confirmDisabled={pending}
        />
        <ActionFeedback state={state} />
      </form>
    </div>
  );
}

function CancelOccurrenceAction({ classSessionId }: { classSessionId: string }) {
  const router = useRouter();
  const formId = `occurrence-cancel-${classSessionId}`;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async () => {
      const result = await cancelOccurrenceByStudioAction({ classSessionId });
      if (!result.ok) return { ok: false, message: result.error };
      const { cancelledBookings, grantedCredits, returnedCredits } = result.value;
      return {
        ok: true,
        message: `Aula cancelada. Reservas canceladas: ${cancelledBookings}. Créditos devolvidos: ${returnedCredits}. Créditos gerados: ${grantedCredits}.`,
      };
    },
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  return (
    <form id={formId} action={formAction} className="mt-3">
      <ConfirmDialog
        formId={formId}
        trigger="Cancelar aula"
        title="Cancelar esta aula?"
        consequence="As reservas ativas serão canceladas, os créditos de reposição serão devolvidos e as alunas fixas receberão créditos do estúdio. Esta ação não pode ser desfeita."
        confirmLabel="Sim, cancelar a aula"
        cancelLabel="Manter aula"
        confirmDisabled={pending}
      />
      <ActionFeedback state={state} />
    </form>
  );
}

export function OccurrenceActions({ occurrence }: { occurrence: GradeOccurrence }) {
  const cancelled = occurrence.sessionStatus === "CANCELADA";
  return (
    <section aria-label="Ações da aula" className="mt-6 border-t border-[var(--linha)] pt-5">
      <h3 className="text-[20px] font-extrabold">Ações da aula</h3>
      {cancelled ? (
        <p className="mt-2 text-[15px] text-[color:var(--cinza)]">
          Esta aula já está cancelada pelo estúdio. Não há ação de agenda disponível.
        </p>
      ) : (
        <>
          <div className="mt-4">
            <OccurrenceBlockAction
              classSlotId={occurrence.classSlotId}
              date={occurrence.date}
              classBlocked={occurrence.classBlocked}
            />
          </div>
          {occurrence.classSessionId ? (
            <div aria-label="Zona de perigo" className="mt-5 rounded-[var(--r-md)] border border-[color:var(--erro)] p-4">
              <h4 className="text-[16px] font-extrabold text-[color:var(--erro)]">Zona de perigo</h4>
              <p className="mt-1 text-[14px] text-[color:var(--cinza)]">
                O cancelamento muda a participação e os créditos desta aula.
              </p>
              <CancelOccurrenceAction classSessionId={occurrence.classSessionId} />
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
