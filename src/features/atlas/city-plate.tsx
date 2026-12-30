import type { ComponentProps, CSSProperties } from "react";
import { DOSSIERS } from "@/data/dossiers";
import type { CityEntry } from "@/domain/atlas";
import { formatCoordinates, formatPlace } from "@/domain/city";
import { formatDateRange } from "@/domain/dates";
import type { Trip } from "@/domain/trip";
import { CityLinks } from "./city-links";
import { DossierSections } from "./dossier-sections";
import { Journal } from "./journal";
import { RouteMark } from "./route-mark";

type Props = { entry: CityEntry; trips: Trip[]; change: ComponentProps<typeof CityLinks>["change"] };

/** The selected city: what has been recorded about it, and what the app itself has to say. */
export function CityPlate({ entry, trips, change }: Props) {
  const { city, stops } = entry;
  const dossier = DOSSIERS.get(city.id);
  const place = formatPlace(city);
  const longestWord = Math.max(...city.name.split(/[\s-]/).map((word) => word.length));
  const planned = stops.filter(({ trip }) => trip.status === "planned");

  return (
    <article className="@container">
      {/* As large as the space allows, but small enough to keep the longest word of the name on one line. */}
      <h2
        style={{ "--longest": longestWord } as CSSProperties}
        className="-ml-[0.04em] wrap-anywhere relative pr-8 text-balance font-light font-serif text-[clamp(1.5rem,min(15cqi,16dvh,(185cqi-4rem)/var(--longest)),8.25rem)] leading-[0.95] tracking-[-0.03em]"
      >
        {city.name}
      </h2>
      <p className="mt-3 flex flex-wrap gap-x-6 text-[0.9375rem] text-muted tabular-nums">
        {place && <span>{place}</span>}
        <span>{formatCoordinates(city)}</span>
      </p>

      {planned.map(({ trip, stop, position }) => (
        <div key={stop.id} className="mt-3 flex items-baseline gap-2.5 text-[0.9375rem] text-muted">
          <RouteMark isPlanned />
          <p className="text-balance">
            {trip.name}, stop {position} of {trip.stops.length}
            {trip.start ? `, planned for ${formatDateRange(trip.start, trip.end)}` : ", planned"}
          </p>
        </div>
      ))}

      <CityLinks city={city} michelin={dossier?.michelin} change={change} />

      <Journal key={city.id} entry={entry} trips={trips} />

      {dossier && <DossierSections city={city} dossier={dossier} />}
    </article>
  );
}
