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
  return (
    <div className="flex items-baseline gap-2.5">
      <RouteMark isPlanned={trip.status === "planned"} />
      <p className="wrap-anywhere text-balance">
        <button
          type="button"
          onClick={() => selectTrip(trip.id)}
          className="cursor-pointer text-left underline decoration-1 decoration-line underline-offset-4 transition-colors hover:text-paper hover:decoration-paper focus-visible:outline-2 focus-visible:outline-paper focus-visible:outline-offset-2"
        >
          {trip.name}
        </button>
        , stop {position} of {trip.stops.length}
        {isDated &&
          (trip.status === "planned" ? (dates ? `, planned for ${dates}` : ", planned") : dates && `, ${dates}`)}
      </p>
    </div>
  );
}
