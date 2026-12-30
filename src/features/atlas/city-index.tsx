import { useEffect, useRef, useState } from "react";
import type { CityEntry } from "@/domain/atlas";
import type { City } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import { CityRow, moveBetweenRows } from "./city-row";

type Props = {
  entries: CityEntry[];
  selectedId: CityId | null;
  onSelect: (city: City) => void;
  /** Called when someone moves up from the first row. */
  onLeave: () => void;
};

export const rowId = (id: CityId) => `row-${id}`;

export function CityIndex({ entries, selectedId, onSelect, onLeave }: Props) {
  const list = useRef<HTMLUListElement>(null);
  const [focusedId, setFocusedId] = useState<CityId | null>(null);
  // However many cities there are, the Tab key stops at only one of them.
  const isListed = (id: CityId | null) => entries.some(({ city }) => city.id === id);
  const stop = [selectedId, focusedId].find(isListed) ?? entries[0]?.city.id;

  // A city can also be chosen on the globe, while its row is out of sight.
  useEffect(() => {
    if (selectedId) list.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  return (
    <ul ref={list} onKeyDown={(event) => moveBetweenRows(event, onLeave)}>
      {entries.map((entry) => (
        <li key={entry.city.id} className="border-line border-b">
          <CityRow
            entry={entry}
            id={rowId(entry.city.id)}
            tabIndex={entry.city.id === stop ? 0 : -1}
            aria-current={entry.city.id === selectedId ? "true" : undefined}
            onFocus={() => setFocusedId(entry.city.id)}
            onClick={() => onSelect(entry.city)}
          />
        </li>
      ))}
    </ul>
  );
}
