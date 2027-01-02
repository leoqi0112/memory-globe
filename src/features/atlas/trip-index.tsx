import { useEffect, useRef, useState } from "react";
import type { CityEntry } from "@/domain/atlas";
import { yearOf } from "@/domain/dates";
import type { TripId } from "@/domain/ids";
import { inOrder, type NameOf, type Trip } from "@/domain/trip";
import { AssistantHints } from "../assistants/assistant-hints";
import { type Job, useJobs } from "../assistants/jobs";
import { useAtlas } from "./atlas-store";
import { Button } from "./button";
import { Capsules } from "./capsule";
import { RouteMark } from "./route-mark";
import { moveBetweenRows, ROW, ROWS, rowId } from "./rows";

type Props = {
  trips: Trip[];
  entries: CityEntry[];
  nameOf: NameOf;
  selectedId: TripId | null;
  /** Called when someone moves up from the first row. */
  onLeave: () => void;
};

/** The trips: those to come, then those that were made. */
export function TripIndex({ trips, entries, nameOf, selectedId, onLeave }: Props) {
  const { storage, deletedTrip, selectTrip, startTrip, restoreTrip } = useAtlas();
  const jobs = useJobs((state) => state.jobs);
  const canChange = storage === "saved" || storage === "temporary";
  const list = useRef<HTMLUListElement>(null);
  const [focusedId, setFocusedId] = useState<TripId | null>(null);
  const sorted = inOrder(trips);
  // The Tab key stops at only one of them.
  const isListed = (id: TripId | null) => trips.some((trip) => trip.id === id);
  const stop = [selectedId, focusedId].find(isListed) ?? sorted[0]?.id;

  // A trip can also be chosen on the globe, while its row is out of sight.
  useEffect(() => {
    if (selectedId) list.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  return (
    <>
      {canChange && (
        <div className="grid px-4 pb-3">
          <Button icon="plus" onClick={startTrip} className="lg:min-h-10">
            New trip
          </Button>
        </div>
      )}
      {/* Always present, because screen readers announce a change to a region but not the arrival of a new one. */}
      <div role="status">
        {deletedTrip && (
          <p className="flex items-center gap-4 px-4 pb-3 text-[0.8125rem] text-muted">
            <span className="wrap-anywhere">“{deletedTrip.name}” deleted</span>
            <Button
              // In place of its row, so that the focus finds it.
              id={rowId(deletedTrip.id)}
              icon="undo"
              onClick={restoreTrip}
            >
              Undo
            </Button>
          </p>
        )}
      </div>
      <ul ref={list} onKeyDown={(event) => moveBetweenRows(event, onLeave)} className={ROWS}>
        {sorted.map((trip) => (
          <li key={trip.id}>
            <button
              type="button"
              id={rowId(trip.id)}
              tabIndex={trip.id === stop ? 0 : -1}
              aria-current={trip.id === selectedId ? "true" : undefined}
              onFocus={() => setFocusedId(trip.id)}
              onClick={() => selectTrip(trip.id)}
              className={`${ROW} grid-cols-[minmax(min(7rem,50%),1fr)_auto] gap-y-1`}
            >
              <span className="wrap-anywhere min-w-0 font-medium text-[0.9375rem] leading-tight">{trip.name}</span>
              <span className="flex items-center gap-2 text-right text-[0.8125rem] text-muted tabular-nums leading-tight">
                <span>
                  {newsOf(jobs[trip.id]) ?? (
                    <>
                      {trip.status === "planned" ? "Planned" : "Completed"}
                      {trip.start && ` ${yearOf(trip.end ?? trip.start)}`}
                    </>
                  )}
                </span>
                <RouteMark isPlanned={trip.status === "planned"} />
              </span>
              <span className="wrap-anywhere col-span-2 text-pretty text-[0.8125rem] text-faint leading-snug">
                {trip.stops.map(({ cityId }) => nameOf(cityId) ?? "Unknown place").join(", ") || "No stops yet"}
              </span>
              <span className="col-span-2 empty:hidden">
                <Capsules cities={citiesOf(trip, entries)} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {trips.length === 0 && (
        <p className="px-4 py-2 text-[0.9375rem] text-muted leading-relaxed">
          No trips yet. A trip joins cities in the order in which you go there.
        </p>
      )}
      {canChange && <AssistantHints trips={sorted} entries={entries} />}
    </>
  );
}

/** The places it leads to, each of them once. */
const citiesOf = ({ stops }: Trip, entries: CityEntry[]) =>
  [...new Set(stops.map(({ cityId }) => cityId))].flatMap(
    (id) => entries.find(({ city }) => city.id === id)?.city ?? [],
  );

/** How far an assistant is with a trip. That matters more than its year while someone waits for it. */
function newsOf(job: Job | undefined) {
  if (!job || job.step.at === "asking") return null;
  const isPlan = job.kind === "plan";
  if (job.step.at === "working") return isPlan ? "Planning…" : "Writing…";
  const isReady = job.step.at === "done";
  return (
    <strong className={`font-medium ${isReady ? "text-route" : "text-notice"}`}>
      {isPlan ? "Plan" : "Story"} {isReady ? "ready" : "failed"}
    </strong>
  );
}
