import { type KeyboardEvent, useId } from "react";
import { formatDateRange } from "@/domain/dates";
import { findStop, type Trip } from "@/domain/trip";
import { isBlank, type Visit } from "@/domain/visit";
import { Button } from "./button";
import { Stars } from "./stars";
import { useStay } from "./stay-fields";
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
      className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-3 rounded-2xl bg-raised p-3.5 shadow-[0_3px_0_#14151a] @xl:data-[open=false]:grid-cols-[15rem_minmax(0,1fr)_auto]"
      data-open={isOpen}
    >
      <div id={id} className="grid content-start gap-1 text-muted text-sm leading-snug">
        {visit.start && <p className="font-extrabold text-paper">{formatDateRange(visit.start, visit.end)}</p>}
        {/* If the trip has dates, it says as much as is known. */}
        {!visit.start && !(isOnTrip && stop.trip.start) && <p>Date not recorded</p>}
        {!isOpen && visit.rating !== null && (
          <p>
            <Stars count={visit.rating} of={5} className="size-4.5" />
            <span className="sr-only">Rated {visit.rating} out of 5</span>
          </p>
        )}
        {stop && <TripLine {...stop} isDated={!visit.start} />}
      </div>
      {onOpen && (
        // One and the same button for both, so that it keeps the focus.
        <Button
          data-part="edit"
          icon={isOpen ? "check" : "pencil"}
          isMain={isOpen}
          aria-describedby={id}
          onClick={() => (isOpen ? stay.check() && onClose() : onOpen())}
          className={`@xl:order-last self-start [--depth:2px] ${isOpen ? "" : "[--face:var(--color-line)]"}`}
        >
          {isOpen ? "Done" : "Edit"}
        </Button>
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
          <p className="wrap-anywhere col-span-2 @xl:col-span-1 max-w-2xl whitespace-pre-line text-pretty leading-relaxed">
            {visit.note}
          </p>
        )
      )}
    </li>
  );
}
