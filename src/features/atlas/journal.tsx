import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { CityEntry } from "@/domain/atlas";
import type { Trip } from "@/domain/trip";
import { isBlank, newVisit, type Visit } from "@/domain/visit";
import { useAtlas } from "./atlas-store";
import { MarkButton } from "./mark-button";
import { TextButton } from "./text-button";
import { VisitEntry } from "./visit-entry";

/** What someone has recorded about a city: whether they were there or want to go, when that was, and their notes. */
export function Journal({ entry, trips }: { entry: CityEntry; trips: Trip[] }) {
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
    <section ref={root} aria-label="Journal" className="mt-2 lg:mt-6">
      {canChange && (
        <fieldset className="flex min-w-0 flex-wrap border-line border-t">
          <legend className="sr-only">{city.name}</legend>
          {/* The second click of a double click would undo the first. */}
          <MarkButton
            mark={{ visited: isVisited, wished: false, planned: false }}
            isPressed={isVisited}
            onClick={({ detail }) => detail < 2 && setVisited(!isVisited)}
          >
            Visited
          </MarkButton>
          <MarkButton
            mark={{ visited: false, wished, planned: false }}
            isPressed={wished}
            onClick={({ detail }) => detail < 2 && setWished(city, !wished)}
          >
            Wishlist
          </MarkButton>
        </fieldset>
      )}
      {shown.length > 0 && (
        <ol aria-label="Visits">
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
      <div role="status">
        {isHeldBack && made && (
          <p className="wrap-anywhere border-line border-t py-3 text-pretty text-[0.8125rem] text-muted leading-5">
            {city.name} is a stop on “{made.name}”, a completed trip, so it stays visited.
          </p>
        )}
        {lost > 0 && (
          <p className="flex items-center gap-4 border-line border-t py-1 text-[0.8125rem] text-muted">
            {lost === 1 ? "Visit deleted" : `${lost} visits deleted`}
            <TextButton
              data-part="undo"
              onClick={() => moveOn(() => restoreVisits(city), "[aria-pressed]")}
              className="text-paper underline underline-offset-4"
            >
              Undo
            </TextButton>
          </p>
        )}
      </div>
      {canChange && isVisited && shown.length === visits.length && (
        <div className="border-line border-t py-1">
          <TextButton data-part="add" onClick={add}>
            Add another visit
          </TextButton>
        </div>
      )}
    </section>
  );
}
