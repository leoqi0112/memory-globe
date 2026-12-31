import type { Filter } from "@/domain/atlas";
import { MarkButton } from "./mark-button";

const FILTERS = [
  { filter: "visited", mark: "visited", label: "Visited" },
  { filter: "wishlist", mark: "wished", label: "Wishlist" },
  { filter: "planned", mark: "planned", label: "Planned" },
] as const;

type Props = { filter: Filter | null; onFilter: (filter: Filter | null) => void };

/** Narrows the list and the globe down to one kind of city. The tokens explain those in the list and on the globe. */
export function FilterBar({ filter: chosen, onFilter }: Props) {
  return (
    <fieldset className="flex min-w-0 shrink-0 flex-wrap gap-2 @max-[22.5rem]:gap-1.5 px-3 pt-3">
      <legend className="sr-only">Show only</legend>
      {FILTERS.map(({ filter, mark, label }) => (
        <MarkButton
          key={filter}
          mark={mark}
          isPressed={filter === chosen}
          size="size-6 @max-[22.5rem]:size-5"
          onClick={() => onFilter(filter === chosen ? null : filter)}
          className="h-10 gap-1.5 @max-[22.5rem]:gap-1 px-2 @max-[22.5rem]:px-0.5 @max-[22.5rem]:text-[0.8125rem] lg:h-9"
        >
          {label}
        </MarkButton>
      ))}
    </fieldset>
  );
}
