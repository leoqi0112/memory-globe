import type { ComponentProps } from "react";
import type { CityEntry } from "@/domain/atlas";
import { formatPlace } from "@/domain/city";
import { Capsule } from "./capsule";
import { ROW } from "./rows";
import { StatusMark } from "./status-mark";

type Props = Omit<ComponentProps<"button">, "children" | "className" | "type"> & { entry: CityEntry };

/** A city in the list or among the results of a search. */
export function CityRow({ entry, ...button }: Props) {
  const { city, visits, wished, latestYear, planned, plannedYear } = entry;
  return (
    <button
      {...button}
      type="button"
      // In a narrow list there is no room for the mark.
      className={`${ROW} grid-cols-[auto_minmax(min(6rem,50%),1fr)_auto_auto] @max-[22.5rem]:grid-cols-[auto_minmax(min(6rem,50%),1fr)_auto]`}
    >
      <Capsule city={city} className="-my-0.5 size-13" />
      <span className="min-w-0">
        <span className="wrap-anywhere block font-medium text-[0.9375rem] leading-tight">{city.name}</span>{" "}
        <span className="mt-0.5 block text-[0.8125rem] text-faint leading-tight">{formatPlace(city)}</span>
      </span>
      <span className="grid justify-items-end whitespace-nowrap text-[0.8125rem] text-muted tabular-nums leading-snug">
        {wished && <span>Wishlist</span>}
        {planned && <span>{plannedYear === null ? "Planned" : `Planned ${plannedYear}`}</span>}
        {visits.length > 0 && <span>{latestYear === null ? "Visited" : `Visited ${latestYear}`}</span>}
      </span>
      <StatusMark
        visited={visits.length > 0}
        wished={wished}
        planned={planned}
        className="@max-[22.5rem]:hidden size-4"
      />
    </button>
  );
}
