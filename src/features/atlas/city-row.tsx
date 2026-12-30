import type { ComponentProps, KeyboardEvent } from "react";
import type { CityEntry } from "@/domain/atlas";
import { formatPlace } from "@/domain/city";
import { StatusMark } from "./status-mark";

type Props = Omit<ComponentProps<"button">, "children" | "className" | "type"> & { entry: CityEntry };

/** A city in the list or among the results of a search. */
export function CityRow({ entry, ...button }: Props) {
  const { city, visits, wished, latestYear, planned, plannedYear } = entry;
  return (
    <button
      {...button}
      type="button"
      className="grid w-full cursor-pointer grid-cols-[auto_minmax(min(7rem,50%),1fr)_auto] items-baseline gap-x-3 px-5 py-2.5 text-left transition-colors hover:bg-raised focus-visible:outline-2 focus-visible:outline-paper focus-visible:-outline-offset-2 aria-[current]:bg-raised aria-[current]:shadow-[inset_2px_0_0_var(--color-paper)] lg:px-3 forced-colors:aria-[current]:outline-2 forced-colors:aria-[current]:-outline-offset-2"
    >
      <StatusMark visited={visits.length > 0} wished={wished} planned={planned} />
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-2.5">
        <span className="wrap-anywhere font-serif text-[1.1875rem] leading-snug">{city.name}</span>
        <span className="text-[0.8125rem] text-faint leading-4">{formatPlace(city)}</span>
      </span>
      <span className="flex flex-wrap justify-end gap-x-3 text-right text-[0.8125rem] text-muted tabular-nums leading-4">
        {wished && <span>Wishlist</span>}
        {planned && <span>{plannedYear === null ? "Planned" : `Planned ${plannedYear}`}</span>}
        {visits.length > 0 && <span>{latestYear === null ? "Visited" : `Visited ${latestYear}`}</span>}
      </span>
    </button>
  );
}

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
