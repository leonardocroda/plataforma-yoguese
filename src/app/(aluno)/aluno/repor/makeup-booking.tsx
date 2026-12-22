"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { bookMakeupAction } from "../../../../modules/student-area/actions";
import {
  formatLongDate,
  formatWeekdayTime,
  makeupBookedMessage,
} from "../../../../modules/student-area/domain/presentation";
import type { MakeupOption } from "../../../../modules/student-area/services/makeups";
import {
  ActionFeedback,
  type ActionFeedbackState,
} from "../../../../modules/ui/components/action-feedback";
import { ConfirmDialog } from "../../../../modules/ui/components/confirm-dialog";

// Fluxo de agendamento de reposicao do aluno (ALU-56, ALU-58, ALU-60,
// ALU-66, ALU-69): lista as opcoes elegiveis agrupadas por data com data,
// hora, modalidade e vagas escritas por extenso; cada opcao confirma o uso de
// 1 credito antes de chamar a action; sem opcoes mostra o motivo e nenhum
// controle de confirmacao.

const INITIAL_STATE: ActionFeedbackState = { ok: false };
const CONSEQUENCE =
  "Você usará 1 crédito de reposição para agendar esta aula. Deseja confirmar?";

export function spotsLabel(availableSpots: number, capacity: number): string {
  return availableSpots === 1
    ? `1 vaga livre de ${capacity}`
    : `${availableSpots} vagas livres de ${capacity}`;
}

type MakeupGroup = {
  date: string;
  options: MakeupOption[];
};

export function groupMakeupOptionsByDate(
  options: readonly MakeupOption[],
): MakeupGroup[] {
  const groups: MakeupGroup[] = [];
  for (const option of options) {
    const last = groups[groups.length - 1];
    if (last && last.date === option.date) {
      last.options.push(option);
    } else {
      groups.push({ date: option.date, options: [option] });
    }
  }
  return groups;
}

export type MakeupBookingViewProps = {
  options: MakeupOption[];
  emptyReason: string | null;
  state?: ActionFeedbackState;
  pending?: boolean;
  formAction?: (formData: FormData) => void;
};

/** Parte visual pura do fluxo, sem hooks, para testes de markup. */
export function MakeupBookingView({
  options,
  emptyReason,
  state = INITIAL_STATE,
  pending = false,
  formAction,
}: MakeupBookingViewProps) {
  const action = formAction ?? (() => undefined);

  if (options.length === 0) {
    return (
      <section data-state="empty">
        <ActionFeedback state={state} />
        <div className="rounded-[var(--r-lg)] border-2 border-dashed border-[var(--grafite)] p-5 sm:p-6">
          <h2 className="text-[22px] font-extrabold tracking-[-0.03em]">
            Nenhuma aula disponível para repor
          </h2>
          <p className="mt-2 text-[15px] text-[color:var(--grafite)]">
            {emptyReason ?? "Você não tem aulas elegíveis para repor agora."}
          </p>
        </div>
      </section>
    );
  }

  const groups = groupMakeupOptionsByDate(options);

  return (
    <div>
      <ActionFeedback state={state} />
      <div className="flex flex-col gap-6">
        {groups.map((group) => (
          <section key={group.date} aria-labelledby={`makeup-date-${group.date}`}>
            <h2
              id={`makeup-date-${group.date}`}
              className="border-b-2 border-[var(--preto)] pb-2 text-[22px] font-extrabold tracking-[-0.02em]"
            >
              {formatLongDate(group.date)}
            </h2>
            <ul className="divide-y divide-[var(--linha)]">
              {group.options.map((option) => {
                const formId = `makeup-${option.classSlotId}-${option.date}`;
                return (
                  <li
                    key={`${option.classSlotId}-${option.date}`}
                    className="flex flex-wrap items-center justify-between gap-4 py-4"
                  >
                    <div className="min-w-0">
                      <p className="text-[19px] font-extrabold tracking-[-0.02em]">
                        {formatWeekdayTime(option.date, option.startTime)}
                      </p>
                      <p className="mt-1 text-[15px] text-[color:var(--cinza)]">
                        {option.classTypeName}
                      </p>
                      <p className="mt-1 text-[14.5px] text-[color:var(--grafite)]">
                        {spotsLabel(option.availableSpots, option.capacity)}
                      </p>
                    </div>

                    <form id={formId} action={action}>
                      <input
                        type="hidden"
                        name="classSlotId"
                        value={option.classSlotId}
                      />
                      <input
                        type="hidden"
                        name="date"
                        value={option.date}
                      />
                      <input
                        type="hidden"
                        name="creditId"
                        value={option.creditId}
                      />
                    </form>

                    <ConfirmDialog
                      formId={formId}
                      trigger="Agendar reposição"
                      title="Agendar reposição"
                      consequence={CONSEQUENCE}
                      confirmLabel="Confirmar reposição"
                      cancelLabel="Voltar"
                      confirmDisabled={pending}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/** Fluxo cliente: chama a action da sessao, mostra a confirmacao e atualiza. */
export function MakeupBookingFlow({
  options,
  emptyReason,
}: {
  options: MakeupOption[];
  emptyReason: string | null;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<
    ActionFeedbackState,
    FormData
  >(async (_previous, formData) => {
    const result = await bookMakeupAction({
      classSlotId: String(formData.get("classSlotId") ?? ""),
      date: String(formData.get("date") ?? ""),
      creditId: String(formData.get("creditId") ?? ""),
    });
    if (!result.ok) {
      return { ok: false, message: result.error, field: result.field };
    }
    return {
      ok: true,
      message: result.value.message || makeupBookedMessage(result.value),
    };
  }, INITIAL_STATE);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  return (
    <MakeupBookingView
      options={options}
      emptyReason={emptyReason}
      state={state}
      pending={pending}
      formAction={formAction}
    />
  );
}
