import { useEffect, useRef, useState } from "react";
import { yearOf } from "@/domain/dates";
import type { TripId } from "@/domain/ids";
import { inOrder, type NameOf, type Trip } from "@/domain/trip";
import { useAtlas } from "./atlas-store";
import { RouteMark } from "./route-mark";
import { moveBetweenRows, ROW, rowId } from "./rows";
import { TextButton } from "./text-button";

type Props = {
  trips: Trip[];
  nameOf: NameOf;
  selectedId: TripId | null;
  /** Called when someone moves up from the first row. */
  onLeave: () => void;
};

/** The trips: those to come, then those that were made. */
export function TripIndex({ trips, nameOf, selectedId, onLeave }: Props) {
  const { storage, deletedTrip, selectTrip, startTrip, restoreTrip } = useAtlas();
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
      {(storage === "saved" || storage === "temporary") && (
        <div className="border-line border-b px-5 lg:px-3">
          <TextButton onClick={startTrip} className="text-paper lg:min-h-11">
            New trip
          </TextButton>
        </div>
      )}
      {/* Always present, because screen readers announce a change to a region but not the arrival of a new one. */}
      <div role="status">
        {deletedTrip && (
          <p className="flex items-center gap-4 border-line border-b px-5 py-1 text-[0.8125rem] text-muted lg:px-3">
            <span className="wrap-anywhere">“{deletedTrip.name}” deleted</span>
            <TextButton
              // In place of its row, so that the focus finds it.
              id={rowId(deletedTrip.id)}
              onClick={restoreTrip}
              className="text-paper underline underline-offset-4"
            >
              Undo
            </TextButton>
          </p>
        )}
      </div>
      <ul ref={list} onKeyDown={(event) => moveBetweenRows(event, onLeave)}>
        {sorted.map((trip) => (
          <li key={trip.id} className="border-line border-b">
            <button
              type="button"
              id={rowId(trip.id)}
              tabIndex={trip.id === stop ? 0 : -1}
              aria-current={trip.id === selectedId ? "true" : undefined}
              onFocus={() => setFocusedId(trip.id)}
              onClick={() => selectTrip(trip.id)}
              className={`${ROW} grid-cols-[auto_minmax(min(7rem,50%),1fr)_auto]`}
            >
              <RouteMark isPlanned={trip.status === "planned"} />
              <span className="wrap-anywhere min-w-0 font-serif text-[1.1875rem] leading-snug">{trip.name}</span>
              <span className="text-right text-[0.8125rem] text-muted tabular-nums leading-4">
                {trip.status === "planned" ? "Planned" : "Completed"}
                {trip.start && ` ${yearOf(trip.end ?? trip.start)}`}
              </span>
              <span className="wrap-anywhere col-span-2 col-start-2 text-pretty text-[0.8125rem] text-faint leading-5">
                {trip.stops.map(({ cityId }) => nameOf(cityId) ?? "Unknown place").join(", ") || "No stops yet"}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {trips.length === 0 && (
        <p className="px-5 py-3 text-[0.9375rem] text-muted leading-relaxed lg:px-3">
          No trips yet. A trip joins cities in the order in which you go there.
        </p>
      )}
    </>
  );
}
