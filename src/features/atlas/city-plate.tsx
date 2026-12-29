import type { ComponentProps, CSSProperties } from "react";
import { DOSSIERS } from "@/data/dossiers";
import type { CityEntry } from "@/domain/atlas";
import { formatCoordinates, formatPlace } from "@/domain/city";
import { formatDateRange } from "@/domain/dates";
import { findStop, type Trip } from "@/domain/trip";
import type { Visit } from "@/domain/visit";
import { CityLinks } from "./city-links";
import { DossierSections } from "./dossier-sections";
import { RouteMark } from "./route-mark";

type Props = { entry: CityEntry; trips: Trip[]; change: ComponentProps<typeof CityLinks>["change"] };

/** The selected city: what has been recorded about it, and what the app itself has to say. */
export function CityPlate({ entry, trips, change }: Props) {
  const { city, visits, wished, stops } = entry;
  const dossier = DOSSIERS.get(city.id);
  const place = formatPlace(city);
  const longestWord = Math.max(...city.name.split(/[\s-]/).map((word) => word.length));
  const planned = stops.filter(({ trip }) => trip.status === "planned");

  return (
    <article className="@container">
      <div className="relative isolate -mx-5 -mt-5 overflow-clip px-5 pt-5 pb-7 lg:-mx-6 lg:-mt-6 lg:px-6 lg:pt-6 lg:pb-11">
        {/* A piece of the sky behind the globe, with the same clouds. */}
        <svg
          viewBox="600 250 900 305"
          preserveAspectRatio="xMidYMax slice"
          className="mask-b-from-73% absolute inset-0 -z-10 size-full bg-linear-to-b from-sky to-bright-sky"
          aria-hidden="true"
        >
          <use href="#near-clouds" />
        </svg>
        {/* As large as the space allows, but small enough to keep the longest word of the name on one line. */}
        <h2
          style={{ "--longest": longestWord } as CSSProperties}
          className="-ml-[0.04em] wrap-anywhere text-balance pr-9 font-extrabold text-[clamp(1.25rem,min(12.5cqi,16dvh,(150cqi-4rem)/var(--longest)),4rem)] leading-[1.05] tracking-[-0.02em]"
        >
          {city.name}
        </h2>
      </div>
      <p className="mt-2 flex flex-wrap gap-x-6 text-[0.9375rem] text-muted tabular-nums lg:mt-3">
        {place && <span>{place}</span>}
        <span>{formatCoordinates(city)}</span>
        {wished && <span>On the wishlist</span>}
      </p>

      {planned.map(({ trip, stop, position }) => (
        <div key={stop.id} className="mt-3 flex items-baseline gap-2 text-[0.9375rem] text-muted">
          <RouteMark isPlanned />
          <p className="text-balance">
            {trip.name}, stop {position} of {trip.stops.length}
            {trip.start ? `, planned for ${formatDateRange(trip.start, trip.end)}` : ", planned"}
          </p>
        </div>
      ))}

      <CityLinks city={city} michelin={dossier?.michelin} change={change} />

      {visits.length > 0 && (
        <ol className="mt-5 max-w-3xl lg:mt-6">
          {visits.map((visit) => (
            <VisitEntry key={visit.id} visit={visit} trips={trips} />
          ))}
        </ol>
      )}

      {dossier && <DossierSections city={city} dossier={dossier} />}
    </article>
  );
}

function VisitEntry({ visit, trips }: { visit: Visit; trips: Trip[] }) {
  const stop = findStop(visit, trips);
  return (
    <li className="grid @xl:grid-cols-[15rem_minmax(0,1fr)] gap-x-8 gap-y-2 border-line border-t-2 py-4 lg:py-5">
      <div className="text-muted text-sm leading-relaxed">
        <p>{visit.start ? formatDateRange(visit.start, visit.end) : "Date not recorded"}</p>
        {visit.rating !== null && <p>Rated {visit.rating} out of 5</p>}
        {stop && (
          <div className="flex items-baseline gap-2">
            <RouteMark isPlanned={stop.trip.status === "planned"} />
            <p>
              {stop.trip.name}, stop {stop.position} of {stop.trip.stops.length}
            </p>
          </div>
        )}
      </div>
      {visit.note && (
        <p className="wrap-anywhere whitespace-pre-line text-pretty text-[0.9375rem] leading-relaxed lg:text-base">
          {visit.note}
        </p>
      )}
    </li>
  );
}
