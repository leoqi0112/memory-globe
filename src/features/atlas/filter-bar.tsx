import type { Filter } from "@/domain/atlas";
import { MarkButton } from "./mark-button";

const FILTERS = [
  { filter: "visited", mark: "visited", label: "Visited" },
  { filter: "wishlist", mark: "wished", label: "Wishlist" },
  { filter: "planned", mark: "planned", label: "Planned" },
] as const;

type Props = { filter: Filter | null; onFilter: (filter: Filter | null) => void };

/** Narrows the list and the globe down to one kind of city. The marks explain those in the list and on the globe. */
export function FilterBar({ filter: chosen, onFilter }: Props) {
  return (
    <fieldset className="flex min-w-0 shrink-0 flex-wrap gap-1.5 @max-[19rem]:px-3 px-4 pt-3">
      <legend className="sr-only">Show only</legend>
      {FILTERS.map(({ filter, mark, label }) => (
        <MarkButton
          key={filter}
          mark={mark}
          isPressed={filter === chosen}
          onClick={() => onFilter(filter === chosen ? null : filter)}
          className="h-10 justify-center gap-1.5 rounded-full! @max-[19rem]:px-1.5 px-3 @max-[22.5rem]:px-2 text-[0.8125rem] lg:h-8"
        >
          {label}
        </MarkButton>
      ))}
    </fieldset>
  );
}
