import type { KeyboardEvent } from "react";
import type { CityEntry } from "@/domain/atlas";
import { formatDateRange } from "@/domain/dates";
import { directionsLink } from "@/domain/links";
import type { NameOf, Trip } from "@/domain/trip";
import { useAtlas } from "./atlas-store";
import { GuideLink } from "./outside-link";
import { RouteMark } from "./route-mark";
import { useStay } from "./stay-fields";
import { StopNumber } from "./stop-number";
import { TextButton } from "./text-button";
import { TripFields } from "./trip-fields";

type Props = {
  trip: Trip;
  isEditing: boolean;
  entries: CityEntry[];
  nameOf: NameOf;
  /** Opens the search for the next city. */
  onFind: () => void;
  onDelete: () => void;
};

/** The selected trip: where it leads and when, to read or to change. */
export function TripPlate({ trip, isEditing, entries, nameOf, onFind, onDelete }: Props) {
  const { storage, editTrip, saveTrip } = useAtlas();
  // Nobody knows how long a trip lasts before it is over, so its dates may lie in the future.
  const stay = useStay(trip, (dates) => saveTrip({ ...trip, ...dates }), "9999");
  const isPlanned = trip.status === "planned";
  const dates = trip.start && formatDateRange(trip.start, trip.end);

  function onKeyDown(event: KeyboardEvent) {
    // While someone composes a word, as in Japanese, the key belongs to that.
    if (event.key !== "Escape" || !isEditing || event.nativeEvent.isComposing) return;
    // Only out of the fields, not out of the trip.
    event.stopPropagation();
    stay.forget();
    editTrip(false);
  }

  return (
    <article onKeyDown={onKeyDown} className="@container">
      <h2 className="-ml-[0.03em] wrap-anywhere relative pr-8 text-balance font-light font-serif text-[clamp(1.5rem,min(11cqi,11dvh),3.25rem)] leading-none tracking-[-0.025em]">
        {trip.name}
      </h2>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 text-[0.9375rem] text-muted">
        <div className="flex items-baseline gap-2.5">
          <RouteMark isPlanned={isPlanned} />
          <p>{isPlanned ? `Planned${dates ? ` for ${dates}` : ""}` : `Completed${dates ? `, ${dates}` : ""}`}</p>
        </div>
        {(storage === "saved" || storage === "temporary") && (
          // One and the same button for both, so that it keeps the focus.
          <TextButton onClick={() => (isEditing ? stay.check() && editTrip(false) : editTrip(true))}>
            {isEditing ? "Done" : "Edit"}
          </TextButton>
        )}
      </div>
      {isEditing ? (
        <TripFields trip={trip} stay={stay} nameOf={nameOf} onFind={onFind} onDelete={onDelete} />
      ) : (
        <Story trip={trip} entries={entries} />
      )}
    </article>
  );
}

function Story({ trip: { status, stops, notes }, entries }: { trip: Trip; entries: CityEntry[] }) {
  const select = useAtlas((state) => state.select);
  const entryAt = (i: number) => entries.find(({ city }) => city.id === stops[i]?.cityId);
  return (
    <>
      <ol aria-label="Stops" className="mt-3 lg:mt-5">
        {stops.map((stop, i) => {
          const [before, entry] = [entryAt(i - 1), entryAt(i)];
          const visit = entry?.visits.find(({ stopId }) => stopId === stop.id);
          return (
            <li key={stop.id} className="flex items-baseline gap-x-3 border-line border-t">
              <StopNumber number={i + 1} />
              {entry ? (
                <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4">
                  <button
                    type="button"
                    onClick={() => select(entry.city)}
                    className="group flex min-w-0 flex-auto cursor-pointer flex-wrap items-baseline justify-between gap-x-4 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-paper"
                  >
                    <span className="wrap-anywhere font-serif text-[1.1875rem] leading-snug underline decoration-1 decoration-line underline-offset-4 transition-colors group-hover:decoration-paper">
                      {entry.city.name}
                    </span>
                    {visit?.start && (
                      <span className="text-[0.8125rem] text-muted tabular-nums leading-5">
                        {formatDateRange(visit.start, visit.end)}
                      </span>
                    )}
                  </button>
                  {status === "planned" && before && before !== entry && (
                    <GuideLink href={directionsLink(before.city, entry.city)}>
                      <span className="wrap-anywhere">
                        Directions from {before.city.name}
                        <span className="sr-only"> to {entry.city.name}</span>
                      </span>
                    </GuideLink>
                  )}
                </div>
              ) : (
                <p className="py-2.5 font-serif text-[1.1875rem] text-faint leading-snug">Unknown place</p>
              )}
            </li>
          );
        })}
      </ol>
      {notes.trim() && (
        <p className="wrap-anywhere whitespace-pre-line text-pretty border-line border-t py-4 font-serif text-lg leading-normal lg:py-5 lg:text-xl">
          {notes}
        </p>
      )}
    </>
  );
}
