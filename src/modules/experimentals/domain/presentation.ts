const WEEKDAYS = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
] as const;

/** Horario fixo oferecido na conversao, no formato retornado pela turma. */
export type ConversionScheduleOption = {
  id: string;
  weekday: number;
  startTime: string;
  classTypeName: string;
};

/** Dia, hora e modalidade em uma unica descricao legivel da escolha. */
export function formatConversionScheduleLabel(
  schedule: ConversionScheduleOption,
): string {
  const [hour, minute] = schedule.startTime.slice(0, 5).split(":");
  const time = minute === "00" ? `${Number(hour)}h` : `${Number(hour)}h${minute}`;
  return `${WEEKDAYS[schedule.weekday - 1]} às ${time} · ${schedule.classTypeName}`;
}

/** Um id preenchido representa uma escolha; valores vazios nao contam. */
export function hasAtLeastOneChoice(choices: readonly string[]): boolean {
  return choices.some((choice) => choice.trim() !== "");
}
