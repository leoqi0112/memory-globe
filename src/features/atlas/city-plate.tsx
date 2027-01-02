import type { ComponentProps, CSSProperties } from "react";
import { DOSSIERS } from "@/data/dossiers";
import type { CityEntry } from "@/domain/atlas";
import { formatCoordinates, formatPlace } from "@/domain/city";
import type { Trip } from "@/domain/trip";
import { Capsule } from "./capsule";
import { CityLinks } from "./city-links";
import { DossierSections } from "./dossier-sections";
import { Journal } from "./journal";
import { longestWordIn } from "./letters";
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
  const { city, stops } = entry;
  const dossier = DOSSIERS.get(city.id);
  const place = formatPlace(city);
  const planned = stops.filter(({ trip }) => trip.status === "planned");

  return (
    <article style={{ "--longest": longestWordIn(city.name) } as CSSProperties} className="@container">
      {/* On a wide screen its capsule stands above the name, and elsewhere between the name and the button that closes all
          of this, where it takes up less room. With very large letters there is only room for the name. */}
      <header className="flex items-end gap-3 px-4 pt-6 [--beside:9.25rem] @max-[18rem]:pr-14 @max-[18rem]:[--beside:2.5rem] lg:flex-col-reverse lg:items-stretch lg:gap-4 lg:px-5 lg:[--beside:0rem]">
        <div className="min-w-0 flex-1 pb-1">
          {/* As large as the space allows, but small enough to keep the longest word of the name on one line. */}
          <h2 className="display wrap-anywhere text-balance text-[clamp(0.875rem,min(9cqi,16dvh,(100cqi-2.5rem-var(--beside))/var(--longest)),2.25rem)] leading-[1.1]">
            {city.name}
          </h2>
          <p className="mt-1.5 flex flex-wrap gap-x-3 text-muted text-sm tabular-nums">
            {place && <span>{place}</span>}
            <span className="whitespace-nowrap text-faint">{formatCoordinates(city)}</span>
          </p>
        </div>
        <Capsule key={city.id} city={city} className="mr-10 h-28 w-24 @max-[18rem]:hidden lg:mx-3 lg:h-52 lg:w-auto" />
      </header>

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
