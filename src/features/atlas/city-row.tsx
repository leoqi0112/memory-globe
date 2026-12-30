import type { ComponentProps } from "react";
import type { CityEntry } from "@/domain/atlas";
import { formatPlace } from "@/domain/city";
import { ROW } from "./rows";
import { StatusMark } from "./status-mark";

type Props = Omit<ComponentProps<"button">, "children" | "className" | "type"> & { entry: CityEntry };

/** A city in the list or among the results of a search. */
export function CityRow({ entry, ...button }: Props) {
  const { city, visits, wished, latestYear, planned, plannedYear } = entry;
  return (
    <button {...button} type="button" className={`${ROW} grid-cols-[auto_minmax(min(7rem,50%),1fr)_auto]`}>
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
