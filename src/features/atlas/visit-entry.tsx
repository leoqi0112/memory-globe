import { type KeyboardEvent, useId, useRef, useState } from "react";
import { formatDateRange, readStay, toFields } from "@/domain/dates";
import { findStop, type Trip } from "@/domain/trip";
import type { Visit } from "@/domain/visit";
import { RouteMark } from "./route-mark";
import { TextButton } from "./text-button";
import { type Dates, VisitFields } from "./visit-fields";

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
  const fields = useRef<HTMLDivElement>(null);
  /** Dates that someone has begun to fill in and that make no sense yet. */
  const [unfinished, setUnfinished] = useState<Dates | null>(null);
  const [isTold, setTold] = useState(false);
  const dates = unfinished ?? { from: toFields(visit.start), until: toFields(visit.end) };
  const stay = readStay(dates.from, dates.until);
  const problem = unfinished && "problem" in stay ? stay : null;

  function fillIn(next: Dates) {
    const nextStay = readStay(next.from, next.until);
    const isUnfinished = "problem" in nextStay;
    setUnfinished(isUnfinished ? next : null);
    if (isUnfinished) return;
    setTold(false);
    onChange({ ...visit, ...nextStay });
  }

  function finish() {
    setTold(problem !== null);
    if (problem) fields.current?.querySelector<HTMLElement>(`[data-dates=${problem.at}] input`)?.focus();
    else onClose();
  }

  function onKeyDown(event: KeyboardEvent) {
    // While someone composes a word, as in Japanese, the key belongs to that.
    if (event.key !== "Escape" || !isOpen || event.nativeEvent.isComposing) return;
    // Only out of the fields, not out of the city.
    event.stopPropagation();
    setUnfinished(null);
    setTold(false);
    onClose();
  }

  const stop = findStop(visit, trips);
  return (
    <li
      data-visit={visit.id}
      onKeyDown={onKeyDown}
      className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-2 border-line border-t py-4 @xl:data-[open=false]:grid-cols-[15rem_minmax(0,1fr)_auto] lg:py-5"
      data-open={isOpen}
    >
      <div className="text-muted text-sm leading-relaxed">
        <p id={id}>{visit.start ? formatDateRange(visit.start, visit.end) : "Date not recorded"}</p>
        {!isOpen && visit.rating !== null && <p>Rated {visit.rating} out of 5</p>}
        {stop && (
          <div className="flex items-baseline gap-2.5">
            <RouteMark isPlanned={stop.trip.status === "planned"} />
            <p>
              {stop.trip.name}, stop {stop.position} of {stop.trip.stops.length}
            </p>
          </div>
        )}
      </div>
      {onOpen && (
        // One and the same button for both, so that it keeps the focus.
        <TextButton
          aria-describedby={id}
          onClick={isOpen ? finish : onOpen}
          // Larger than it looks, for a fingertip.
          className="-mx-3 -my-3 @xl:order-last self-start px-3 lg:-my-2"
        >
          {isOpen ? "Done" : "Edit"}
        </TextButton>
      )}
      {isOpen ? (
        <VisitFields
          ref={fields}
          visit={visit}
          dates={dates}
          problem={isTold ? problem : null}
          onDates={fillIn}
          onLeaveDates={() => setTold(true)}
          onChange={onChange}
          onDelete={onDelete}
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
