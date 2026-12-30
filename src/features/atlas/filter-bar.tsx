import type { Filter } from "@/domain/atlas";
import { StatusMark } from "./status-mark";

const FILTERS: { filter: Filter; label: string }[] = [
  { filter: "visited", label: "Visited" },
  { filter: "wishlist", label: "Wishlist" },
  { filter: "planned", label: "Planned" },
];

type Props = { filter: Filter | null; onFilter: (filter: Filter | null) => void };

/** Narrows the list and the globe down to one kind of city. The marks explain those in the list and on the globe. */
export function FilterBar({ filter: chosen, onFilter }: Props) {
  return (
    <fieldset className="flex min-w-0 shrink-0 border-line border-y px-2 lg:border-t-0 lg:px-0 [@media(height<20rem)]:hidden">
      <legend className="sr-only">Show only</legend>
      {FILTERS.map(({ filter, label }) => (
        <button
          key={filter}
          type="button"
          aria-pressed={filter === chosen}
          onClick={() => onFilter(filter === chosen ? null : filter)}
          className="flex h-11 flex-auto cursor-pointer items-center justify-center @max-[22rem]:gap-1.5 gap-2.5 px-3 text-[0.8125rem] text-muted transition-colors hover:text-paper focus-visible:outline-2 focus-visible:outline-paper focus-visible:-outline-offset-2 aria-pressed:text-paper aria-pressed:shadow-[inset_0_-2px_0_var(--color-paper)] lg:justify-start forced-colors:aria-pressed:outline-2 forced-colors:aria-pressed:-outline-offset-2"
        >
          <StatusMark visited={filter === "visited"} wished={filter === "wishlist"} planned={filter === "planned"} />
          {label}
        </button>
      ))}
    </fieldset>
  );
}
