import type { Filter } from "@/domain/atlas";
import { MarkButton } from "./mark-button";

const FILTERS: { filter: Filter; label: string }[] = [
  { filter: "visited", label: "Visited" },
  { filter: "wishlist", label: "Wishlist" },
  { filter: "planned", label: "Planned" },
];

type Props = { filter: Filter | null; onFilter: (filter: Filter | null) => void };

/** Narrows the list and the globe down to one kind of city. The marks explain those in the list and on the globe. */
export function FilterBar({ filter: chosen, onFilter }: Props) {
  return (
    <fieldset className="flex min-w-0 shrink-0 flex-wrap border-line border-y px-2 lg:border-t-0 lg:px-0 [@media(height<20rem)]:hidden">
      <legend className="sr-only">Show only</legend>
      {FILTERS.map(({ filter, label }) => (
        <MarkButton
          key={filter}
          mark={{ visited: filter === "visited", wished: filter === "wishlist", planned: filter === "planned" }}
          isPressed={filter === chosen}
          onClick={() => onFilter(filter === chosen ? null : filter)}
        >
          {label}
        </MarkButton>
      ))}
    </fieldset>
  );
}
