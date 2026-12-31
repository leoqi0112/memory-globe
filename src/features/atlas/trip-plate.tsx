import type { KeyboardEvent } from "react";
import type { CityEntry } from "@/domain/atlas";
import { formatDateRange } from "@/domain/dates";
import { directionsLink } from "@/domain/links";
import type { NameOf, Trip } from "@/domain/trip";
import { useAtlas } from "./atlas-store";
import { Band } from "./band";
import { Button } from "./button";
import { GuideLink } from "./outside-link";
import { useStay } from "./stay-fields";
import { StopNumber } from "./stop-number";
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
      <Band colour={isPlanned ? "planned" : "visited"} icon="plane">
        <h2 className="display wrap-anywhere pr-14 text-balance text-[clamp(1.375rem,min(8.5cqi,11dvh),2.5rem)] leading-[1.1]">
          {trip.name}
        </h2>
        <p className="mt-1.5 font-bold text-sm">
          {isPlanned ? `Planned${dates ? ` for ${dates}` : ""}` : `Completed${dates ? `, ${dates}` : ""}`}
        </p>
      </Band>
      <div className="grid gap-4 p-4 lg:p-5">
        {(storage === "saved" || storage === "temporary") && (
          // One and the same button for both, so that it keeps the focus.
          <Button
            icon={isEditing ? "check" : "pencil"}
            isMain={isEditing}
            onClick={() => (isEditing ? stay.check() && editTrip(false) : editTrip(true))}
            className="justify-self-start"
          >
            {isEditing ? "Done" : "Edit"}
          </Button>
        )}
        {isEditing ? (
          <TripFields trip={trip} stay={stay} nameOf={nameOf} onFind={onFind} onDelete={onDelete} />
        ) : (
          <Story trip={trip} entries={entries} />
        )}
      </div>
    </article>
  );
}

function Story({ trip: { status, stops, notes }, entries }: { trip: Trip; entries: CityEntry[] }) {
  const select = useAtlas((state) => state.select);
  const entryAt = (i: number) => entries.find(({ city }) => city.id === stops[i]?.cityId);
  return (
    <>
      <ol aria-label="Stops" className="grid">
        {stops.map((stop, i) => {
          const [before, entry] = [entryAt(i - 1), entryAt(i)];
          const visit = entry?.visits.find(({ stopId }) => stopId === stop.id);
          return (
            <li key={stop.id} className="group/stop flex gap-x-3">
              {/* The number, and the way to the next one. */}
              <span className="flex flex-col items-center pt-2.5">
                <StopNumber number={i + 1} isPlanned={status === "planned"} />
                <span
                  className={`-mb-2 w-0 flex-1 border-l-3 group-last/stop:hidden ${status === "planned" ? "border-planned border-dashed" : "border-visited"}`}
                />
              </span>
              {entry ? (
                <div className="grid min-w-0 flex-1 justify-items-start pb-3">
                  <button
                    type="button"
                    onClick={() => select(entry.city)}
                    className="group flex w-full min-w-0 cursor-pointer flex-wrap items-baseline justify-between gap-x-4 rounded-lg py-2.5 text-left"
                  >
                    <span className="display wrap-anywhere text-[1.0625rem] leading-snug underline decoration-2 decoration-line underline-offset-4 transition-colors group-hover:decoration-paper">
                      {entry.city.name}
                    </span>
                    {visit?.start && (
                      <span className="text-[0.8125rem] text-muted tabular-nums leading-snug">
                        {formatDateRange(visit.start, visit.end)}
                      </span>
                    )}
                  </button>
                  {status === "planned" && before && before !== entry && (
                    <GuideLink icon="map" href={directionsLink(before.city, entry.city)}>
                      Directions from {before.city.name}
                      <span className="sr-only"> to {entry.city.name}</span>
                    </GuideLink>
                  )}
                </div>
              ) : (
                <p className="display py-2.5 text-[1.0625rem] text-faint leading-snug">Unknown place</p>
              )}
            </li>
          );
        })}
      </ol>
      {notes.trim() && (
        <p className="wrap-anywhere whitespace-pre-line text-pretty rounded-2xl bg-raised p-3.5 leading-relaxed shadow-[0_3px_0_#14151a]">
          {notes}
        </p>
      )}
    </>
  );
}
