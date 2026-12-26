import {
  formatLongDate,
  formatWeekdayTime,
} from "../../../../modules/student-area/domain/presentation";
import type { MakeupOption } from "../../../../modules/student-area/services/makeups";
import { StatePanel } from "../../../../modules/ui/components/admin-primitives";
import { MakeupBookingAction } from "../makeup-booking-action";

// Lista de aulas elegiveis para agendar uma aula extra (ALUV-41, ALUV-42,
// ALUV-43, ALUV-45, ALUV-46, ALUV-68, ALUV-70, ALUV-76): opcoes agrupadas por
// data com hora, modalidade e vagas escritas por extenso. Cada opcao usa o
// mesmo componente de confirmacao compartilhado, sem formulario ou estado
// duplicado nesta lista.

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
};

/** Lista pura do fluxo, sem estado de mutation, para testes de markup. */
export function MakeupBookingView({
  options,
  emptyReason,
}: MakeupBookingViewProps) {
  if (options.length === 0) {
    return (
      <StatePanel
        kind="empty"
        title="Nenhuma aula disponível para agendar"
        body={
          emptyReason ?? "Você não tem aulas elegíveis para agendar agora."
        }
      />
    );
  }

  const groups = groupMakeupOptionsByDate(options);

  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => (
        <section key={group.date} aria-labelledby={`makeup-date-${group.date}`}>
          <h2
            id={`makeup-date-${group.date}`}
            className="mb-3 text-[20px] font-extrabold tracking-[-0.02em] text-[color:var(--preto)]"
          >
            {formatLongDate(group.date)}
          </h2>
          <div className="rounded-[var(--r-lg)] border border-[var(--linha)] bg-[var(--pena)]">
            <ul className="divide-y divide-[var(--linha)]">
              {group.options.map((option) => (
                <li
                  key={`${option.classSlotId}-${option.date}`}
                  className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5"
                >
                  <div className="min-w-0">
                    <p className="text-[18px] font-extrabold tracking-[-0.02em] text-[color:var(--preto)]">
                      {formatWeekdayTime(option.date, option.startTime)}
                    </p>
                    <p className="mt-1 text-[15px] text-[color:var(--cinza)]">
                      {option.classTypeName}
                    </p>
                    <p className="mt-1 text-[14.5px] text-[color:var(--grafite)]">
                      {spotsLabel(option.availableSpots, option.capacity)}
                    </p>
                  </div>

                  <div className="flex-none">
                    <MakeupBookingAction
                      classSlotId={option.classSlotId}
                      date={option.date}
                      creditId={option.creditId}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </div>
  );
}

/**
 * Compatibilidade temporaria com a pagina atual: apenas repassa a lista. A
 * rota passa a usar `MakeupBookingView` diretamente na repaginacao.
 */
export function MakeupBookingFlow({
  options,
  emptyReason,
}: {
  options: MakeupOption[];
  emptyReason: string | null;
}) {
  return <MakeupBookingView options={options} emptyReason={emptyReason} />;
}
