"use client";

import type { CalendarView } from "../../../../modules/bookings/domain/calendar";

/**
 * Seletor de data do calendario do aluno (ALUV-12, ALUV-13, ALUV-15,
 * ALUV-46, ALUV-47, ALUV-52): replica o padrao administrativo em GET para
 * `/aluno/calendario`, mantendo a vista atual no campo oculto. O valor e
 * controlado pela data resolvida no servidor, entao nunca fica defasado
 * depois de uma navegacao, e a selecao submete o formulario uma unica vez.
 */
export function StudentCalendarDatePicker({
  view,
  date,
  label,
}: {
  view: CalendarView;
  date: string;
  label: string;
}) {
  return (
    <form
      method="get"
      action="/aluno/calendario"
      data-student-calendar-date-picker="true"
    >
      <input type="hidden" name="view" value={view} />
      <label className="relative inline-flex min-h-11 min-w-[128px] cursor-pointer items-center justify-center rounded-[12px] px-2 text-center text-[14px] font-bold focus-within:shadow-[var(--foco)] sm:min-w-[154px]">
        <span>{label}</span>
        <input
          aria-label="Data"
          type="date"
          name="data"
          value={date}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </label>
    </form>
  );
}
