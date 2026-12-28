import { useEffect, useRef } from "react";
import type { CityEntry } from "@/domain/atlas";
import { formatPlace } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import { StatusMark } from "./status-mark";

type Props = {
  entries: CityEntry[];
  selectedId: CityId | null;
  onSelect: (id: CityId) => void;
};

export const rowId = (id: CityId) => `row-${id}`;

export function CityIndex({ entries, selectedId, onSelect }: Props) {
  const list = useRef<HTMLUListElement>(null);

  // A city can also be chosen on the globe, while its row is out of sight.
  useEffect(() => {
    if (selectedId) list.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  return (
    <ul ref={list} className="border-line border-t">
      {entries.map(({ city, visits, wished, latestYear }) => (
        <li key={city.id} className="border-line border-b">
          <button
            type="button"
            id={rowId(city.id)}
            aria-current={city.id === selectedId ? "true" : undefined}
            onClick={() => onSelect(city.id)}
            className="grid w-full cursor-pointer grid-cols-[auto_minmax(min(7rem,50%),1fr)_auto] items-center gap-x-3 px-5 py-2.5 text-left transition-colors hover:bg-raised focus-visible:outline-2 focus-visible:outline-paper focus-visible:-outline-offset-2 aria-[current]:bg-raised aria-[current]:shadow-[inset_2px_0_0_var(--color-paper)] lg:px-3 forced-colors:aria-[current]:outline-2 forced-colors:aria-[current]:-outline-offset-2"
          >
            <StatusMark visited={visits.length > 0} wished={wished} />
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-2.5">
              <span className="wrap-anywhere font-serif text-[1.1875rem] leading-snug">{city.name}</span>
              <span className="text-[0.8125rem] text-faint">{formatPlace(city)}</span>
            </span>
            <span className="flex flex-wrap justify-end gap-x-3 text-right text-[0.8125rem] text-muted tabular-nums">
              {wished && <span>Wishlist</span>}
              {visits.length > 0 && <span>{latestYear === null ? "Visited" : `Visited ${latestYear}`}</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
