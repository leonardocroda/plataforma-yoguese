export type BlockPartition<T> = { upcoming: T[]; history: T[] };

type HolidayLike = { id: string; date: string; name: string };
type ClosureLike = { id: string; startDate: string; endDate: string; reason: string };

function partition<T>(
  items: T[],
  isUpcoming: (item: T) => boolean,
  startDate: (item: T) => string,
): BlockPartition<T> {
  const upcoming = items.filter(isUpcoming);
  const history = items.filter((item) => !isUpcoming(item));
  const byStart = (a: T, b: T) => startDate(a).localeCompare(startDate(b));
  return {
    upcoming: [...upcoming].sort(byStart),
    history: [...history].sort(byStart),
  };
}

/** As datas ja vem no formato do studio (yyyy-mm-dd); hoje pertence ao grupo
 * atual/futuro, assim como um recesso que termina hoje. */
export function partitionBlocks<T extends HolidayLike, C extends ClosureLike>(input: {
  holidays: T[];
  closures: C[];
}, today: string): {
  holidays: BlockPartition<T>;
  closures: BlockPartition<C>;
} {
  return {
    holidays: partition(input.holidays, (item) => item.date >= today, (item) => item.date),
    closures: partition(input.closures, (item) => item.endDate >= today, (item) => item.startDate),
  };
}
