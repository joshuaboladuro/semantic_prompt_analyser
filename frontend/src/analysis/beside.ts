import type { GroupColumn } from "./breakdown";
import type { LoadedFile } from "./loadFile";

/** What came beside the messages, with one entry for each of them in the same order. */
export interface Beside {
  days: (string | null)[] | null;
  columns: GroupColumn[];
}

export const NOTHING_BESIDE: Beside = { days: null, columns: [] };

export function besideMessages({ dates, groups }: LoadedFile): Beside {
  return { days: dates?.days ?? null, columns: groups };
}

/** What came beside the first messages, for when the rest were not read. */
export function besideFirst(count: number, { days, columns }: Beside): Beside {
  return {
    days: days?.slice(0, count) ?? null,
    columns: columns.map(({ column, values }) => ({ column, values: values.slice(0, count) })),
  };
}
