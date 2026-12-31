import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { CityEntry } from "@/domain/atlas";
import type { Trip } from "@/domain/trip";
import { isBlank, newVisit, type Visit } from "@/domain/visit";
import { useAtlas } from "./atlas-store";
import { Button } from "./button";
import { MarkButton } from "./mark-button";
import { VisitEntry } from "./visit-entry";

/** What someone has recorded about a city: whether they were there or want to go, when that was, and their notes. */
export function Journal({ entry, trips, worth }: { entry: CityEntry; trips: Trip[]; worth: number }) {
  const { storage, deleted, setWished, saveVisit, deleteVisits, restoreVisits } = useAtlas();
  const { city, visits, wished, stops } = entry;
  const root = useRef<HTMLElement>(null);
  /** The visit whose fields are open. It keeps its place among the others, even when a new date belongs elsewhere. */
  const [open, setOpen] = useState<{ visit: Visit; at: number } | null>(null);
  /** Whether someone has tried to take back a mark that follows from a trip. */
  const [isHeldBack, setHeldBack] = useState(false);

  const canChange = storage === "saved" || storage === "temporary";
  const isVisited = visits.length > 0;
  const lost = deleted[city.id]?.length ?? 0;
  /** A completed trip that stops here. Whoever has made it was here, whatever else is recorded. */
  const made = stops.find(({ trip }) => trip.status === "completed")?.trip;
  const others = visits.filter(({ id }) => id !== open?.visit.id);
  // One that has just been added is not in the atlas before there is something in it.
  const current = open && (visits.find(({ id }) => id === open.visit.id) ?? open.visit);
  const shown = open && current ? others.toSpliced(open.at, 0, current) : visits;

  /** Makes a change that can take away the button with the focus, and then moves the focus on. */
  function moveOn(change: () => void, to: string) {
    flushSync(change);
    root.current?.querySelector<HTMLElement>(to)?.focus();
  }

  function setVisited(isOn: boolean) {
    if (!isOn && made) setHeldBack(true);
    else if (!isOn) {
      setOpen(null);
      deleteVisits(visits);
    } else if (lost > 0) restoreVisits(city);
    else {
      const visit = newVisit(city.id);
      saveVisit(city, visit);
      setOpen({ visit, at: 0 });
    }
  }

  function add() {
    const visit = newVisit(city.id);
    moveOn(() => setOpen({ visit, at: shown.length }), `[data-visit="${visit.id}"] [data-part=edit]`);
  }

  function close(visit: Visit) {
    // An empty one only means something when it is the only one, or when it belongs to a trip: that someone was there.
    const isNeeded = !isBlank(visit) || others.length === 0 || stops.some(({ stop }) => stop.id === visit.stopId);
    moveOn(
      () => {
        setOpen(null);
        if (!isNeeded) deleteVisits(visits.filter(({ id }) => id === visit.id));
      },
      isNeeded ? `[data-visit="${visit.id}"] [data-part=edit]` : "[data-part=add]",
    );
  }

  function remove(visit: Visit) {
    moveOn(
      () => {
        setOpen(null);
        deleteVisits(visits.filter(({ id }) => id === visit.id));
      },
      isBlank(visit) ? "[aria-pressed]" : "[data-part=undo]",
    );
  }

  return (
    <section ref={root} aria-label="Journal" className="flex flex-col gap-3">
      {canChange && (
        <fieldset className="flex min-w-0 flex-wrap gap-2.5">
          <legend className="sr-only">{city.name}</legend>
          {/* The second click of a double click would undo the first. */}
          <MarkButton
            mark="visited"
            isPressed={isVisited}
            size="size-7"
            onClick={({ detail }) => detail < 2 && setVisited(!isVisited)}
            className="relative h-13 gap-2 px-3 text-base"
          >
            Visited
            {!isVisited && worth > 0 && (
              // On the corner of the key, where it takes no room. When it goes, nothing else moves.
              <span className="absolute -top-2.5 right-2 rounded-full bg-go px-2 py-1 text-ink text-xs leading-none shadow-[0_2px_0_var(--color-go-edge)]">
                +{worth} XP
              </span>
            )}
          </MarkButton>
          <MarkButton
            mark="wished"
            isPressed={wished}
            size="size-7"
            onClick={({ detail }) => detail < 2 && setWished(city, !wished)}
            className="h-13 gap-2 px-3 text-base"
          >
            Wishlist
          </MarkButton>
        </fieldset>
      )}
      {shown.length > 0 && (
        <ol aria-label="Visits" className="grid gap-3">
          {shown.map((visit, at) => (
            <VisitEntry
              key={visit.id}
              visit={visit}
              trips={trips}
              isOpen={visit.id === open?.visit.id}
              onOpen={canChange ? () => setOpen({ visit, at }) : null}
              onClose={() => close(visit)}
              onChange={(next) => (isBlank(next) && !visits.includes(visit)) || saveVisit(city, next)}
              onDelete={() => remove(visit)}
            />
          ))}
        </ol>
      )}
      {/* Always present, because screen readers announce a change to a region but not the arrival of a new one. */}
      <div role="status" className="empty:-mt-3">
        {isHeldBack && made && (
          <p className="wrap-anywhere text-pretty text-[0.8125rem] text-muted leading-5">
            {city.name} is a stop on “{made.name}”, a completed trip, so it stays visited.
          </p>
        )}
        {lost > 0 && (
          <p className="flex items-center gap-4 text-[0.8125rem] text-muted">
            {lost === 1 ? "Visit deleted" : `${lost} visits deleted`}
            <Button data-part="undo" icon="undo" onClick={() => moveOn(() => restoreVisits(city), "[aria-pressed]")}>
              Undo
            </Button>
          </p>
        )}
      </div>
      {canChange && isVisited && shown.length === visits.length && (
        <Button data-part="add" icon="plus" onClick={add} className="self-start">
          Add another visit
        </Button>
      )}
    </section>
  );
}
