import { type KeyboardEvent, useId } from "react";
import { formatDateRange } from "@/domain/dates";
import { findStop, type Trip } from "@/domain/trip";
import { isBlank, type Visit } from "@/domain/visit";
import { useStay } from "./stay-fields";
import { TextButton } from "./text-button";
import { TripLine } from "./trip-line";
import { VisitFields } from "./visit-fields";

type Props = {
  visit: Visit;
  trips: Trip[];
  /** Whether its fields are open, so that it can be changed. */
  isOpen: boolean;
  /** Null when nothing can be changed. */
  onOpen: (() => void) | null;
  onClose: () => void;
  onChange: (visit: Visit) => void;
  onDelete: () => void;
};

/** One visit, to read or to change. Whatever is complete is passed on at once, so there is nothing to save by hand. */
export function VisitEntry({ visit, trips, isOpen, onOpen, onClose, onChange, onDelete }: Props) {
  const id = useId();
  const stay = useStay(visit, (dates) => onChange({ ...visit, ...dates }));
  const stop = findStop(visit, trips);
  const isOnTrip = stop?.trip.status === "completed";

  function onKeyDown(event: KeyboardEvent) {
    // While someone composes a word, as in Japanese, the key belongs to that.
    if (event.key !== "Escape" || !isOpen || event.nativeEvent.isComposing) return;
    // Only out of the fields, not out of the city.
    event.stopPropagation();
    stay.forget();
    onClose();
  }

  return (
    <li
      data-visit={visit.id}
      onKeyDown={onKeyDown}
      className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-2 border-line border-t py-4 @xl:data-[open=false]:grid-cols-[15rem_minmax(0,1fr)_auto] lg:py-5"
      data-open={isOpen}
    >
      <div id={id} className="text-muted text-sm leading-relaxed">
        {visit.start && <p>{formatDateRange(visit.start, visit.end)}</p>}
        {/* If the trip has dates, it says as much as is known. */}
        {!visit.start && !(isOnTrip && stop.trip.start) && <p>Date not recorded</p>}
        {!isOpen && visit.rating !== null && <p>Rated {visit.rating} out of 5</p>}
        {stop && <TripLine {...stop} isDated={!visit.start} />}
      </div>
      {onOpen && (
        // One and the same button for both, so that it keeps the focus.
        <TextButton
          data-part="edit"
          aria-describedby={id}
          onClick={() => (isOpen ? stay.check() && onClose() : onOpen())}
          // Larger than it looks, for a fingertip.
          className="-mx-3 -my-3 @xl:order-last self-start px-3 lg:-my-2"
        >
          {isOpen ? "Done" : "Edit"}
        </TextButton>
      )}
      {isOpen ? (
        // Whoever has made the trip was there, whether or not they have more to say about it.
        <VisitFields
          visit={visit}
          stay={stay}
          onChange={onChange}
          onDelete={isOnTrip && isBlank(visit) ? null : onDelete}
        />
      ) : (
        visit.note && (
          <p className="wrap-anywhere col-span-2 @xl:col-span-1 max-w-2xl whitespace-pre-line text-pretty font-serif text-lg leading-normal lg:text-xl">
            {visit.note}
          </p>
        )
      )}
    </li>
  );
}
