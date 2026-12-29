import type { ReactNode, Ref } from "react";
import { type Atlas, entryOf } from "@/domain/atlas";
import type { City } from "@/domain/city";
import { CityRow, moveBetweenRows } from "./city-row";
import type { Search } from "./use-search";

type Props = {
  ref: Ref<HTMLDivElement>;
  search: Search;
  atlas: Atlas;
  onSelect: (city: City) => void;
  /** Called when someone moves up from the first row. */
  onLeave: () => void;
};

export function SearchResults({ ref, search, atlas, onSelect, onLeave }: Props) {
  const { typed, list } = search;
  const { inAtlas, others } = search.found;
  const count = inAtlas.length + others.length;
  const isSettled = typed.trim() !== "" && list !== "waiting";

  const rows = (cities: City[]) => (
    <ul>
      {cities.map((city) => (
        <li key={city.id}>
          <CityRow entry={entryOf(city, atlas)} onClick={() => onSelect(city)} />
        </li>
      ))}
    </ul>
  );

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only moves the focus between the buttons inside
    <div
      ref={ref}
      onKeyDown={(event) => moveBetweenRows(event, onLeave)}
      // Keeps the focus in the field, because an empty field that loses it ends the search.
      onMouseDown={(event) => event.preventDefault()}
    >
      <div role="status">
        {isSettled && count > 0 && <p className="sr-only">{`${count} ${count === 1 ? "city" : "cities"} found`}</p>}
        {isSettled && count === 0 && list === "ready" && (
          <Note>Nothing found. Another spelling may help, or a larger city nearby.</Note>
        )}
      </div>
      {typed.trim() === "" && <Note>Type the name of a city or a country.</Note>}
      {inAtlas.length > 0 && rows(inAtlas)}
      {others.length > 0 && (
        <>
          <h2 className="px-3 pt-4 pb-1 font-bold text-[0.8125rem] text-muted">Not in your atlas yet</h2>
          {rows(others)}
        </>
      )}
      {typed.trim() !== "" && list === "waiting" && <Note>Looking through more places</Note>}
      {list === "failed" && (
        <Note>
          The list of further places could not be loaded.{" "}
          <button
            type="button"
            onClick={search.load}
            className="cursor-pointer font-bold text-ink underline underline-offset-3 focus-visible:outline-2 focus-visible:outline-ink"
          >
            Try again
          </button>
        </Note>
      )}
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="px-3 py-3 text-[0.9375rem] text-muted leading-relaxed">{children}</p>;
}
