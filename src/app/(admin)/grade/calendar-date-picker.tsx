"use client";

export function CalendarDatePicker({
  view,
  date,
  label,
}: {
  view: "dia" | "semana" | "mes";
  date: string;
  label: string;
}) {
  return (
    <form method="get" action="/grade">
      <input type="hidden" name="view" value={view} />
      <label className="relative inline-flex min-h-11 min-w-[128px] cursor-pointer items-center justify-center px-2 text-center font-bold sm:min-w-[154px]">
        <span>{label}</span>
        <input
          aria-label="Data"
          type="date"
          name="data"
          defaultValue={date}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </label>
    </form>
  );
}
