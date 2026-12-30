import type { KeyboardEvent } from "react";

/** A row of a list that opens something: a city, a trip or a year. */
export const ROW =
  "grid w-full cursor-pointer items-baseline gap-x-3 px-5 py-2.5 text-left transition-colors hover:bg-raised focus-visible:outline-2 focus-visible:outline-paper focus-visible:-outline-offset-2 aria-pressed:bg-raised aria-pressed:shadow-[inset_2px_0_0_var(--color-paper)] aria-[current]:bg-raised aria-[current]:shadow-[inset_2px_0_0_var(--color-paper)] lg:px-3 forced-colors:aria-pressed:outline-2 forced-colors:aria-pressed:-outline-offset-2 forced-colors:aria-[current]:outline-2 forced-colors:aria-[current]:-outline-offset-2";

/** The row of a city or a trip, so that the focus can go back to it. */
export const rowId = (id: string) => `row-${id}`;

/** Lets the arrow keys, Home and End move from row to row. Going up from the first one calls `onLeave`. */
export function moveBetweenRows(event: KeyboardEvent<HTMLElement>, onLeave?: () => void) {
  const rows = [...event.currentTarget.querySelectorAll("button")];
  const at = rows.indexOf(document.activeElement as HTMLButtonElement);
  const steps: Record<string, number> = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1 };
  const next = steps[event.key];
  if (at === -1 || next === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  if (next < 0) onLeave?.();
  rows[next]?.focus();
}
