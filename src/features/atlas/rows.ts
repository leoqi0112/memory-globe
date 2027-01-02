import type { KeyboardEvent } from "react";

/** A row of a list that opens something: a city, a trip or a year. */
export const ROW = "row grid min-h-12 w-full items-center gap-x-3 px-2.5 py-2 text-left";
/** The list around them. */
export const ROWS = "grid gap-0.5 px-1.5 pb-1";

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
