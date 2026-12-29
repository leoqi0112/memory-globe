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
    <fieldset className="flex min-w-0 flex-wrap @max-[22rem]:gap-1 gap-1.5 @max-[22rem]:px-3 px-4 pt-3 pb-1.5 lg:px-5 lg:pt-1 [@media(height<20rem)]:hidden">
      <legend className="sr-only">Show only</legend>
      {FILTERS.map(({ filter, label }) => (
        <button
          key={filter}
          type="button"
          aria-pressed={filter === chosen}
          onClick={() => onFilter(filter === chosen ? null : filter)}
          className="flex h-9 flex-1 cursor-pointer items-center justify-center @max-[22rem]:gap-0.5 gap-1 rounded-full border-2 border-line bg-paper @max-[22rem]:pr-1.5 pr-2.5 @max-[22rem]:pl-1 pl-1.5 font-bold @max-[22rem]:text-xs text-[0.8125rem] transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2 aria-pressed:border-ink aria-pressed:bg-picked forced-colors:aria-pressed:outline-2"
        >
          <StatusMark visited={filter === "visited"} wished={filter === "wishlist"} planned={filter === "planned"} />
          {label}
        </button>
      ))}
    </fieldset>
  );
}
