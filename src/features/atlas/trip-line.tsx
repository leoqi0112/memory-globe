import { formatDateRange } from "@/domain/dates";
import type { Trip } from "@/domain/trip";
import { useAtlas } from "./atlas-store";
import { RouteMark } from "./route-mark";

type Props = {
  trip: Trip;
  position: number;
  /** Whether to say when the trip is or was, as far as that is known. */
  isDated: boolean;
};

/** Says about a city or a visit that it belongs to a trip, and leads there. */
export function TripLine({ trip, position, isDated }: Props) {
  const selectTrip = useAtlas((state) => state.selectTrip);
  const dates = trip.start && formatDateRange(trip.start, trip.end);
  const when = isDated && (trip.status === "planned" ? `Planned${dates ? ` for ${dates}` : ""}` : dates);
  return (
    <div className="flex items-center gap-2.5 text-sm leading-snug">
      <RouteMark isPlanned={trip.status === "planned"} />
      <p className="wrap-anywhere text-muted">
        Stop {position} of {trip.stops.length} on{" "}
        <button
          type="button"
          onClick={() => selectTrip(trip.id)}
          className="cursor-pointer rounded-sm text-left font-extrabold text-paper underline decoration-2 decoration-faint underline-offset-4 transition-colors hover:decoration-paper"
        >
          {trip.name}
        </button>
        {when && <span className="block">{when}</span>}
      </p>
    </div>
  );
}
