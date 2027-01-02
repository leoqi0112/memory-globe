import type { CityEntry } from "@/domain/atlas";
import { formatDateRange } from "@/domain/dates";
import type { CityId } from "@/domain/ids";
import { directionsLink } from "@/domain/links";
import { daysAt, daysBefore } from "@/domain/plan";
import type { Trip } from "@/domain/trip";
import { PlanDays } from "../assistants/plan-days";
import { useAtlas } from "./atlas-store";
import { Capsule } from "./capsule";
import { GuideLink } from "./outside-link";
import { Stars } from "./stars";
import { StopNumber } from "./stop-number";

type Props = {
  trip: Trip;
  entries: CityEntry[];
  /** Called when someone begins to read about a day in this city. */
  onRead: (city: CityId) => void;
};

/** One stop after another: what is planned for each, or how it was. */
export function TripRoute({ trip: { status, stops, start }, entries, onRead }: Props) {
  const select = useAtlas((state) => state.select);
  const isPlanned = status === "planned";
  const entryAt = (i: number) => entries.find(({ city }) => city.id === stops[i]?.cityId);
  return (
    <ol aria-label="Stops" className="grid">
      {stops.map((stop, i) => {
        const [before, entry] = [entryAt(i - 1), entryAt(i)];
        const visit = entry?.visits.find(({ stopId }) => stopId === stop.id);
        return (
          <li key={stop.id} className="group/stop flex gap-x-2.5">
            {/* The number, and the way to the next one. */}
            <span className="flex flex-col items-center">
              <span className="grid h-15 place-items-center">
                <StopNumber number={i + 1} />
              </span>
              <span
                className={`-my-3.5 w-0 flex-1 border-route/70 border-l group-last/stop:hidden ${isPlanned ? "border-dashed" : ""}`}
              />
            </span>
            {entry ? (
              <div className="grid min-w-0 flex-1 justify-items-start gap-2.5 pb-4">
                <button
                  type="button"
                  onClick={() => select(entry.city)}
                  className="row -mr-2 flex w-[calc(100%+0.5rem)] min-w-0 items-center gap-x-3 pr-2 text-left"
                >
                  <Capsule city={entry.city} className="size-14.5" />
                  <span className="min-w-0 flex-1">
                    <span className="wrap-anywhere block font-medium text-[0.9375rem] leading-snug">
                      {entry.city.name}
                    </span>
                    <span className="block text-[0.8125rem] text-muted tabular-nums leading-snug">
                      {visit?.start ? formatDateRange(visit.start, visit.end) : isPlanned && daysAt(stops, i)}
                    </span>
                  </span>
                </button>
                {!isPlanned && visit?.rating && (
                  <p>
                    <Stars count={visit.rating} of={5} />
                    <span className="sr-only">Rated {visit.rating} out of 5</span>
                  </p>
                )}
                {!isPlanned && visit?.note.trim() && (
                  <p className="wrap-anywhere whitespace-pre-line text-pretty text-[0.9375rem] text-muted leading-relaxed">
                    {visit.note}
                  </p>
                )}
                {isPlanned && before && before !== entry && (
                  <GuideLink icon="map" href={directionsLink(before.city, entry.city)}>
                    Directions from {before.city.name}
                    <span className="sr-only"> to {entry.city.name}</span>
                  </GuideLink>
                )}
                {isPlanned && stop.days.length > 0 && (
                  <PlanDays
                    {...{ city: entry.city, days: stop.days, before: daysBefore(stops, i), start }}
                    onRead={() => onRead(entry.city.id)}
                  />
                )}
              </div>
            ) : (
              <p className="py-4.5 text-[0.9375rem] text-faint leading-snug">Unknown place</p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
