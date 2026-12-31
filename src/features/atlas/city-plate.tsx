import type { ComponentProps, CSSProperties } from "react";
import { DOSSIERS } from "@/data/dossiers";
import type { CityEntry } from "@/domain/atlas";
import { formatCoordinates, formatPlace } from "@/domain/city";
import type { Trip } from "@/domain/trip";
import { Band } from "./band";
import { CityLinks } from "./city-links";
import { DossierSections } from "./dossier-sections";
import { Journal } from "./journal";
import { longestWordIn } from "./letters";
import { Portrait } from "./portrait";
import { TripLine } from "./trip-line";

type Props = {
  entry: CityEntry;
  trips: Trip[];
  change: ComponentProps<typeof CityLinks>["change"];
  /** How many points it would bring to go there. */
  worth: number;
};

/** The selected city: what has been recorded about it, and what the app itself has to say. */
export function CityPlate({ entry, trips, change, worth }: Props) {
  const { city, stops, visits, wished, planned: isPlanned } = entry;
  const dossier = DOSSIERS.get(city.id);
  const place = formatPlace(city);
  const planned = stops.filter(({ trip }) => trip.status === "planned");

  return (
    // In a narrow window, the picture moves aside for a very long name.
    <article
      style={{ "--longest": longestWordIn(city.name) } as CSSProperties}
      className="@container [--aside:clamp(0rem,var(--longest)*1.125rem+11.25rem-100cqi,2.5rem)]"
    >
      <Band
        colour={visits.length > 0 ? "visited" : wished ? "wished" : isPlanned ? "planned" : "none"}
        picture={<Portrait key={city.id} city={city} />}
      >
        {/* As large as the space allows, but small enough to keep the longest word of the name on one line. */}
        <h2 className="display wrap-anywhere text-balance text-[clamp(0.875rem,min(12cqi,16dvh,(100cqi-11.25rem+var(--aside))/var(--longest)),3.25rem)] leading-[1.05]">
          {city.name}
        </h2>
        <p className="mt-1.5 flex flex-wrap gap-x-4 font-bold text-sm tabular-nums">
          {place && <span>{place}</span>}
          <span>{formatCoordinates(city)}</span>
        </p>
      </Band>

      <div className="grid gap-4 p-4 lg:p-5">
        {planned.map(({ trip, stop, position }) => (
          <TripLine key={stop.id} trip={trip} position={position} isDated />
        ))}
        <Journal key={city.id} entry={entry} trips={trips} worth={worth} />
        <CityLinks city={city} michelin={dossier?.michelin} change={change} />
        {dossier && <DossierSections city={city} dossier={dossier} />}
      </div>
    </article>
  );
}
