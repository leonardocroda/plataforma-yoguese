"use client";

import {
  useActionState,
  useEffect,
  useId,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  approveExperimentalAction,
  cancelExperimentalAction,
  changeExperimentalOccurrenceAction,
  convertExperimentalAction,
  refuseExperimentalAction,
  registerNoShowAction,
  registerPaymentAction,
  registerWhatsAppContactAction,
  rescheduleExperimentalAction,
} from "../../../../modules/experimentals/actions";
import {
  formatConversionScheduleLabel,
  hasAtLeastOneChoice,
  type ConversionScheduleOption,
} from "../../../../modules/experimentals/domain/presentation";
import {
  canCancel,
  canConvert,
  canReschedule,
} from "../../../../modules/experimentals/domain/rules";
import {
  PAYMENT_STATUS_LABELS,
  type ExperimentalPaymentStatus,
  type ExperimentalStatus,
} from "../../../../modules/experimentals/domain/validators";
import { ActionFeedback } from "../../../../modules/ui/components/action-feedback";
import { ConfirmDialog } from "../../../../modules/ui/components/confirm-dialog";
import { Button, Field } from "../../../../modules/ui/components/kit";

export type { ConversionScheduleOption };

type ActionState = {
  ok: boolean;
  message: string;
  field?: string;
};

type ActionResult = {
  ok: boolean;
  error?: string;
  field?: string;
};

const INITIAL_STATE: ActionState = { ok: false, message: "" };
const FIELD_IDS: Record<string, string> = {
  occurrence: "experimental-occurrence",
  classSlotId: "experimental-occurrence",
  date: "experimental-occurrence",
  paymentStatus: "experimental-payment",
  email: "experimental-email",
  birthDate: "experimental-birth-date",
  planId: "experimental-plan",
};
const FIELD_ERRORS = new Set([...Object.keys(FIELD_IDS), "classSlotIds"]);

function useExperimentalAction(
  run: (formData: FormData) => Promise<ActionState>,
) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => run(formData),
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.ok) {
      router.refresh();
      return;
    }
    if (!state.field) return;
    if (state.field === "classSlotIds") {
      document.querySelector<HTMLInputElement>('input[name="classSlotIds"]')?.focus();
      return;
    }
    const id = FIELD_IDS[state.field];
    if (id) document.getElementById(id)?.focus();
  }, [state, router]);

  return { state, formAction, pending };
}

function feedbackWithoutFieldDuplication(state: ActionState): ActionState {
  return state.field && FIELD_ERRORS.has(state.field)
    ? { ...state, message: "" }
    : state;
}

function actionFailure(result: ActionResult): ActionState {
  return {
    ok: false,
    message: result.error ?? "Não foi possível concluir a ação. Tente de novo.",
    field: result.field,
  };
}

const sectionClass = "border-t border-[var(--linha)] pt-4";
const headingClass = "mb-2 text-[22px] font-extrabold tracking-[-0.03em]";
const dividerClass = "border-t border-[var(--linha)] pt-4 first:border-t-0 first:pt-0";

function Block({ children }: { children: ReactNode }) {
  return <div className={dividerClass}>{children}</div>;
}

export type OccurrenceChoice = {
  classSlotId: string;
  date: string;
  label: string;
};

type Confirmation = {
  title: string;
  consequence: string;
  confirmLabel: string;
  cancelLabel: string;
};

function SimpleActionForm({
  label,
  pendingLabel,
  successMessage,
  confirmation,
  run,
}: {
  label: string;
  pendingLabel: string;
  successMessage: string;
  confirmation?: Confirmation;
  run: () => Promise<ActionResult>;
}) {
  const formId = useId();
  const { state, formAction, pending } = useExperimentalAction(async () => {
    const result = await run();
    return result.ok ? { ok: true, message: successMessage } : actionFailure(result);
  });

  return (
    <form id={formId} action={formAction} aria-label={label}>
      {confirmation ? (
        <ConfirmDialog
          formId={formId}
          trigger={pending ? pendingLabel : label}
          title={confirmation.title}
          consequence={confirmation.consequence}
          confirmLabel={confirmation.confirmLabel}
          cancelLabel={confirmation.cancelLabel}
          confirmDisabled={pending}
        />
      ) : (
        <Button
          type="submit"
          variant="sec"
          small
          disabled={pending}
          aria-disabled={pending}
        >
          {pending ? pendingLabel : label}
        </Button>
      )}
      <ActionFeedback state={state} />
    </form>
  );
}

type OccurrenceSelection = { classSlotId: string; date: string };

function OccurrenceActionForm({
  label,
  pendingLabel,
  successMessage,
  occurrences,
  run,
}: {
  label: string;
  pendingLabel: string;
  successMessage: string;
  occurrences: OccurrenceChoice[];
  run: (choice: OccurrenceSelection) => Promise<ActionResult>;
}) {
  const { state, formAction, pending } = useExperimentalAction(async (formData) => {
    const value = String(formData.get("occurrence") ?? "");
    const [classSlotId, date] = value.split("|");
    if (!classSlotId || !date) {
      return {
        ok: false,
        message: "Escolha a nova data e horário.",
        field: "occurrence",
      };
    }
    const result = await run({ classSlotId, date });
    return result.ok ? { ok: true, message: successMessage } : actionFailure(result);
  });
  const error = state.field === "occurrence" || state.field === "classSlotId" || state.field === "date"
    ? state.message
    : undefined;
  const fieldId = `experimental-occurrence-${label
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <form action={formAction} aria-label={label}>
      <Field label="Nova data e horário" id={fieldId} error={error}>
        <select
          id={fieldId}
          name="occurrence"
          required
          defaultValue=""
          disabled={pending}
        >
          <option value="">Selecione a data e o horário</option>
          {occurrences.map((option) => (
            <option
              key={`${option.classSlotId}-${option.date}`}
              value={`${option.classSlotId}|${option.date}`}
            >
              {option.label}
            </option>
          ))}
        </select>
      </Field>
      <Button
        type="submit"
        variant="sec"
        small
        disabled={pending}
        aria-disabled={pending}
      >
        {pending ? pendingLabel : label}
      </Button>
      <ActionFeedback state={feedbackWithoutFieldDuplication(state)} />
    </form>
  );
}

function PaymentForm({
  experimentalId,
  current,
}: {
  experimentalId: string;
  current: ExperimentalPaymentStatus;
}) {
  const { state, formAction, pending } = useExperimentalAction(async (formData) => {
    const result = await registerPaymentAction({
      experimentalId,
      paymentStatus: String(formData.get("paymentStatus") ?? ""),
    });
    return result.ok
      ? { ok: true, message: "Pagamento registrado." }
      : actionFailure(result);
  });

  return (
    <form action={formAction} aria-label="Registrar pagamento da experimental">
      <Field
        label="Pagamento"
        id="experimental-payment"
        error={state.field === "paymentStatus" ? state.message : undefined}
      >
        <select
          id="experimental-payment"
          name="paymentStatus"
          defaultValue={current}
          disabled={pending}
        >
          {(Object.keys(PAYMENT_STATUS_LABELS) as ExperimentalPaymentStatus[]).map(
            (status) => (
              <option key={status} value={status}>
                {PAYMENT_STATUS_LABELS[status]}
              </option>
            ),
          )}
        </select>
      </Field>
      <Button
        type="submit"
        variant="sec"
        small
        disabled={pending}
        aria-disabled={pending}
      >
        {pending ? "Registrando…" : "Registrar pagamento"}
      </Button>
      <ActionFeedback state={feedbackWithoutFieldDuplication(state)} />
    </form>
  );
}

export type ConversionPlanOption = {
  id: string;
  name: string;
};

export function ConversionForm({
  experimentalId,
  plans,
  schedules,
}: {
  experimentalId: string;
  plans: ConversionPlanOption[];
  schedules: ConversionScheduleOption[];
}) {
  const formId = useId();
  const [selectedSchedules, setSelectedSchedules] = useState<string[]>([]);
  const { state, formAction, pending } = useExperimentalAction(async (formData) => {
    const classSlotIds = formData
      .getAll("classSlotIds")
      .map((value) => String(value))
      .filter((value) => value !== "");
    if (!hasAtLeastOneChoice(classSlotIds)) {
      return {
        ok: false,
        message: "Escolha ao menos um horário fixo.",
        field: "classSlotIds",
      };
    }

    const result = await convertExperimentalAction({
      experimentalId,
      email: String(formData.get("email") ?? ""),
      birthDate: String(formData.get("birthDate") ?? ""),
      planId: String(formData.get("planId") ?? ""),
      classSlotIds,
    });
    return result.ok
      ? {
          ok: true,
          message: `Aluna "${result.value.student.name}" criada com o plano e o horário fixo.`,
        }
      : actionFailure(result);
  });
  const scheduleError = state.field === "classSlotIds" ? state.message : undefined;
  const missingChoice = !hasAtLeastOneChoice(selectedSchedules);

  return (
    <form id={formId} action={formAction} aria-label="Converter experimental em aluna">
      <Field
        label="E-mail da aluna"
        id="experimental-email"
        error={state.field === "email" ? state.message : undefined}
      >
        <input
          id="experimental-email"
          name="email"
          type="email"
          required
          placeholder="maria@exemplo.com"
        />
      </Field>

      <Field
        label="Data de nascimento"
        id="experimental-birth-date"
        error={state.field === "birthDate" ? state.message : undefined}
      >
        <input id="experimental-birth-date" name="birthDate" type="date" required />
      </Field>

      <Field
        label="Plano"
        id="experimental-plan"
        error={state.field === "planId" ? state.message : undefined}
      >
        <select id="experimental-plan" name="planId" required defaultValue="">
          <option value="">Selecione o plano</option>
          {plans.map((plan) => (
            <option key={plan.id} value={plan.id}>
              {plan.name}
            </option>
          ))}
        </select>
      </Field>

      <fieldset
        className="mb-4"
        aria-required="true"
        aria-describedby="experimental-schedules-message"
        aria-invalid={scheduleError ? "true" : undefined}
      >
        <legend className="mb-1 text-[13.5px] font-medium">Horários fixos</legend>
        <p id="experimental-schedules-message" className="mb-2 text-[13px] text-[color:var(--cinza)]">
          Escolha ao menos um horário.
        </p>
        {schedules.length === 0 ? (
          <p className="text-[13.5px] text-[color:var(--cinza)]">
            Nenhuma turma ativa cadastrada.
          </p>
        ) : (
          schedules.map((schedule) => (
            <label
              key={schedule.id}
              className="flex min-h-11 items-center gap-2 text-[15px]"
            >
              <input
                type="checkbox"
                name="classSlotIds"
                value={schedule.id}
                required={missingChoice}
                checked={selectedSchedules.includes(schedule.id)}
                onChange={(event) => {
                  setSelectedSchedules((current) =>
                    event.target.checked
                      ? [...current, schedule.id]
                      : current.filter((id) => id !== schedule.id),
                  );
                }}
                className="h-5 w-5"
              />
              {formatConversionScheduleLabel(schedule)}
            </label>
          ))
        )}
        {scheduleError ? (
          <p role="alert" className="mt-2 text-[14px] font-medium text-[color:var(--erro)]">
            {scheduleError}
          </p>
        ) : null}
      </fieldset>

      <ConfirmDialog
        formId={formId}
        trigger={pending ? "Convertendo…" : "Converter em aluna"}
        title="Converter esta experimental em aluna?"
        consequence="A aluna entra com o plano e o horário fixo escolhidos. A experimental ficará convertida e esta ação não poderá ser repetida."
        confirmLabel="Sim, converter em aluna"
        cancelLabel="Manter experimental"
        confirmDisabled={pending || schedules.length === 0}
      />
      <ActionFeedback state={feedbackWithoutFieldDuplication(state)} />
    </form>
  );
}

export function ExperimentalActions({
  experimentalId,
  status,
  paymentStatus,
  cancelLosesRight,
  occurrences,
  plans = [],
  schedules = [],
  cancelAvailable = true,
  noShowAvailable = true,
  conversionAvailable = true,
}: {
  experimentalId: string;
  status: ExperimentalStatus;
  paymentStatus: ExperimentalPaymentStatus;
  cancelLosesRight: boolean;
  occurrences: OccurrenceChoice[];
  plans?: ConversionPlanOption[];
  schedules?: ConversionScheduleOption[];
  cancelAvailable?: boolean;
  noShowAvailable?: boolean;
  conversionAvailable?: boolean;
}) {
  if (status === "DUPLICADA") {
    return (
      <section data-read-only="true" className={sectionClass}>
        <h2 className={headingClass}>Tentativa duplicada</h2>
        <p className="text-[15px]">
          Esta tentativa foi bloqueada pelo telefone e é somente leitura: não
          há ação a aplicar.
        </p>
      </section>
    );
  }

  const viva = canCancel(status);

  return (
    <section aria-label="Ações da experimental" className={sectionClass}>
      <h2 className={headingClass}>Ações</h2>

      <div className="space-y-4">
        {status === "PENDENTE" ? (
          <Block>
            <SimpleActionForm
              label="Aprovar"
              pendingLabel="Aprovando…"
              successMessage="Experimental aprovada."
              run={() => approveExperimentalAction({ experimentalId })}
            />
          </Block>
        ) : null}

        {viva ? (
          <Block>
            <SimpleActionForm
              label="Recusar"
              pendingLabel="Recusando…"
              successMessage="Solicitação recusada."
              confirmation={{
                title: "Recusar esta solicitação?",
                consequence: "O telefone volta a ficar livre para uma nova solicitação.",
                confirmLabel: "Sim, recusar solicitação",
                cancelLabel: "Manter solicitação",
              }}
              run={() => refuseExperimentalAction({ experimentalId })}
            />
          </Block>
        ) : null}

        {viva ? (
          <Block>
            <OccurrenceActionForm
              label="Trocar data e horário"
              pendingLabel="Trocando…"
              successMessage="Data e horário atualizados."
              occurrences={occurrences}
              run={(choice) =>
                changeExperimentalOccurrenceAction({
                  experimentalId,
                  classSlotId: choice.classSlotId,
                  date: choice.date,
                })
              }
            />
          </Block>
        ) : null}

        {canReschedule(status) ? (
          <Block>
            <OccurrenceActionForm
              label="Reagendar"
              pendingLabel="Reagendando…"
              successMessage="Experimental reagendada."
              occurrences={occurrences}
              run={(choice) =>
                rescheduleExperimentalAction({
                  experimentalId,
                  classSlotId: choice.classSlotId,
                  date: choice.date,
                })
              }
            />
          </Block>
        ) : null}

        {viva && cancelAvailable ? (
          <Block>
            <SimpleActionForm
              label="Cancelar"
              pendingLabel="Cancelando…"
              successMessage="Cancelamento registrado."
              confirmation={{
                title: "Cancelar esta solicitação?",
                consequence: cancelLosesRight
                  ? "A vaga será liberada e o direito ao reagendamento acaba."
                  : "A vaga será liberada e o direito ao reagendamento será mantido.",
                confirmLabel: "Sim, cancelar solicitação",
                cancelLabel: "Manter solicitação",
              }}
              run={() => cancelExperimentalAction({ experimentalId })}
            />
          </Block>
        ) : null}

        {viva && noShowAvailable ? (
          <Block>
            <SimpleActionForm
              label="Registrar falta"
              pendingLabel="Registrando…"
              successMessage="Falta registrada."
              confirmation={{
                title: "Registrar falta nesta experimental?",
                consequence: "A vaga é liberada e o direito ao reagendamento acaba.",
                confirmLabel: "Sim, registrar falta",
                cancelLabel: "Manter experimental",
              }}
              run={() => registerNoShowAction({ experimentalId })}
            />
          </Block>
        ) : null}

        <Block>
          <PaymentForm experimentalId={experimentalId} current={paymentStatus} />
        </Block>

        <Block>
          <SimpleActionForm
            label="Registrar contato via WhatsApp"
            pendingLabel="Registrando…"
            successMessage="Contato via WhatsApp registrado."
            run={() => registerWhatsAppContactAction({ experimentalId })}
          />
        </Block>

        {canConvert(status) && conversionAvailable ? (
          <Block>
            <h3 className="mb-2 text-[17px] font-extrabold">Converter em aluna</h3>
            <ConversionForm
              experimentalId={experimentalId}
              plans={plans}
              schedules={schedules}
            />
          </Block>
        ) : null}
      </div>
    </section>
  );
}
