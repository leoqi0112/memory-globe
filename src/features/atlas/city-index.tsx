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
    <ul ref={list}>
      {entries.map(({ city, visits, wished, latestYear, planned, plannedYear }) => (
        <li key={city.id}>
          <button
            type="button"
            id={rowId(city.id)}
            aria-current={city.id === selectedId ? "true" : undefined}
            onClick={() => onSelect(city.id)}
            className="grid w-full cursor-pointer grid-cols-[auto_minmax(min(7rem,50%),1fr)_auto] items-baseline gap-x-2 rounded-2xl px-3 py-2.75 text-left transition-colors hover:bg-raised focus-visible:outline-2 focus-visible:outline-ink focus-visible:-outline-offset-2 aria-[current]:bg-picked forced-colors:aria-[current]:outline-2 forced-colors:aria-[current]:-outline-offset-2"
          >
            <StatusMark visited={visits.length > 0} wished={wished} planned={planned} />
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
              <span className="wrap-anywhere font-extrabold text-base leading-snug">{city.name}</span>
              <span className="text-[0.8125rem] text-muted leading-4">{formatPlace(city)}</span>
            </span>
            <span className="flex flex-wrap justify-end gap-x-2 text-right text-[0.8125rem] text-muted tabular-nums leading-4">
              {wished && <span>Wishlist</span>}
              {planned && <span>{plannedYear === null ? "Planned" : `Planned ${plannedYear}`}</span>}
              {visits.length > 0 && <span>{latestYear === null ? "Visited" : `Visited ${latestYear}`}</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
