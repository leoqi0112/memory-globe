import type { CityEntry } from "@/domain/atlas";
import { formatDateRange } from "@/domain/dates";
import type { CityId } from "@/domain/ids";
import { directionsLink } from "@/domain/links";
import { daysAt, daysBefore } from "@/domain/plan";
import type { Trip } from "@/domain/trip";
import { PlanDays } from "../assistants/plan-days";
import { useAtlas } from "./atlas-store";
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
          <li key={stop.id} className="group/stop flex gap-x-3">
            {/* The number, and the way to the next one. */}
            <span className="flex flex-col items-center pt-2.5">
              <StopNumber number={i + 1} isPlanned={isPlanned} />
              <span
                className={`-mb-2 w-0 flex-1 border-l-3 group-last/stop:hidden ${isPlanned ? "border-planned border-dashed" : "border-visited"}`}
              />
            </span>
            {entry ? (
              <div className="grid min-w-0 flex-1 justify-items-start gap-2 pb-3">
                <button
                  type="button"
                  onClick={() => select(entry.city)}
                  className="group flex w-full min-w-0 cursor-pointer flex-wrap items-baseline justify-between gap-x-4 rounded-lg pt-2.5 pb-0.5 text-left"
                >
                  <span className="display wrap-anywhere text-[1.0625rem] leading-snug underline decoration-2 decoration-line underline-offset-4 transition-colors group-hover:decoration-paper">
                    {entry.city.name}
                  </span>
                  <span className="text-[0.8125rem] text-muted tabular-nums leading-snug">
                    {visit?.start ? formatDateRange(visit.start, visit.end) : isPlanned && daysAt(stops, i)}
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
              <p className="display py-2.5 text-[1.0625rem] text-faint leading-snug">Unknown place</p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
