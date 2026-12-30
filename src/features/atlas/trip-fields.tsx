import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { today } from "@/domain/dates";
import {
  isUnnamed,
  LONGEST_NAME,
  LONGEST_NOTES,
  MOST_STOPS,
  type NameOf,
  named,
  rerouted,
  type Stop,
  type Trip,
} from "@/domain/trip";
import { useAtlas } from "./atlas-store";
import { FIELD, FieldsEnd, NoteField } from "./note-field";
import { RouteMark } from "./route-mark";
import { StayFields, type StayInput } from "./stay-fields";
import { StopNumber } from "./stop-number";
import { TextButton } from "./text-button";

type Props = { trip: Trip; stay: StayInput; nameOf: NameOf; onFind: () => void; onDelete: () => void };

/** A trip that someone is putting together. Whatever is complete is saved at once. */
export function TripFields({ trip, stay, nameOf, onFind, onDelete }: Props) {
  const saveTrip = useAtlas((state) => state.saveTrip);
  // The atlas keeps no empty name and no spaces around one, but whoever is typing needs both for a moment.
  const [name, setName] = useState(() => (isUnnamed(trip, nameOf) ? "" : trip.name));
  const automatic = named(trip, "", nameOf).name;
  const isMade = trip.status === "completed";
  const isToCome = isMade && trip.start !== null && trip.start > today();

  return (
    <div className="mt-2 grid grid-cols-1 gap-y-5">
      <Stops trip={trip} nameOf={nameOf} onFind={onFind} />
      <label className="flex flex-col">
        <span className="text-[0.8125rem] text-muted">Name</span>
        <input
          type="text"
          value={name}
          placeholder={automatic}
          maxLength={LONGEST_NAME}
          autoComplete="off"
          onChange={({ target }) => {
            setName(target.value);
            saveTrip(named(trip, target.value, nameOf));
          }}
          className={`${FIELD} h-11 w-full font-serif text-lg! lg:h-10 lg:text-xl!`}
        />
      </label>
      <div>
        <Status trip={trip} />
        <p className="mt-2 min-h-5 text-[0.8125rem] text-faint leading-5">
          {isMade && "The cities on it count as visited."}
        </p>
      </div>
      <StayFields stay={stay} remark={isToCome && "This date is still to come."} />
      <NoteField
        label="Notes"
        placeholder={isMade ? "What do you want to remember?" : "What do you want to keep in mind?"}
        value={trip.notes}
        longest={LONGEST_NOTES}
        onChange={(notes) => saveTrip({ ...trip, notes })}
      />
      <FieldsEnd note={trip.notes} longest={LONGEST_NOTES}>
        <TextButton onClick={onDelete}>Delete trip</TextButton>
      </FieldsEnd>
    </div>
  );
}

const STATUSES: { status: Trip["status"]; label: string }[] = [
  { status: "planned", label: "Planned" },
  { status: "completed", label: "Completed" },
];

function Status({ trip }: { trip: Trip }) {
  const saveTrip = useAtlas((state) => state.saveTrip);
  const group = useId();
  return (
    <fieldset className="flex min-w-0 flex-wrap border-line border-b">
      <legend className="sr-only">Status</legend>
      {STATUSES.map(({ status, label }) => (
        <label
          key={status}
          className="relative flex h-11 flex-auto cursor-pointer items-center gap-2.5 px-3 text-[0.8125rem] text-muted transition-colors hover:text-paper has-checked:text-paper has-checked:shadow-[inset_0_-2px_0_var(--color-paper)] has-focus-visible:outline-2 has-focus-visible:outline-paper has-focus-visible:-outline-offset-2 forced-colors:has-checked:outline-2 forced-colors:has-checked:-outline-offset-2"
        >
          <input
            type="radio"
            name={group}
            checked={trip.status === status}
            onChange={() => saveTrip({ ...trip, status })}
            className="sr-only"
          />
          <RouteMark isPlanned={status === "planned"} />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

function Stops({ trip, nameOf, onFind }: { trip: Trip; nameOf: NameOf; onFind: () => void }) {
  const saveTrip = useAtlas((state) => state.saveTrip);
  const root = useRef<HTMLElement>(null);
  /** What has just been done, for people who cannot see it. */
  const [news, setNews] = useState("");
  const { stops } = trip;
  const nameAt = ({ cityId }: Stop) => nameOf(cityId) ?? "Unknown place";

  /** Moving a row can take the focus away from the button inside, and removing one certainly does. */
  function change(next: Stop[], what: string, to: string) {
    flushSync(() => {
      saveTrip(rerouted(trip, next, nameOf));
      setNews(what);
    });
    root.current?.querySelector<HTMLElement>(to)?.focus();
  }

  function move(stop: Stop, by: 1 | -1) {
    const to = stops.indexOf(stop) + by;
    if (to < 0 || to >= stops.length) return;
    const next = stops.filter(({ id }) => id !== stop.id).toSpliced(to, 0, stop);
    const button = `[data-stop="${stop.id}"] [data-part=${by < 0 ? "up" : "down"}]`;
    change(next, `${nameAt(stop)} is now stop ${to + 1} of ${stops.length}.`, button);
  }

  function remove(stop: Stop) {
    const next = stops.filter(({ id }) => id !== stop.id);
    const neighbour = next[stops.indexOf(stop)] ?? next.at(-1);
    const to = neighbour ? `[data-stop="${neighbour.id}"] [data-part=remove]` : "[data-part=find]";
    change(next, `${nameAt(stop)} removed.`, to);
  }

  const last = stops.at(-1);
  return (
    <section ref={root} aria-label="Stops">
      {/* At the top, where it can be seen on a phone while someone chooses one city after another on the globe. */}
      <p
        role="status"
        className="wrap-anywhere border-line border-t py-3 text-pretty text-[0.8125rem] text-muted leading-6"
      >
        {stops.length < MOST_STOPS ? (
          <>
            {last ? `After ${nameAt(last)}, choose the next city` : "Choose the first city"} on the globe
            <span className="max-lg:hidden"> or in the list</span>, or{" "}
            <button
              type="button"
              data-part="find"
              onClick={onFind}
              className="cursor-pointer text-paper underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-paper"
            >
              find it by name
            </button>
            .
          </>
        ) : (
          `A trip can have ${MOST_STOPS} stops, and this one is full.`
        )}
      </p>
      <ol>
        {stops.map((stop, i) => (
          <li key={stop.id} data-stop={stop.id} className="flex items-center gap-x-3 border-line border-t">
            <StopNumber number={i + 1} />
            <span className="wrap-anywhere min-w-0 flex-1 py-2 font-serif text-[1.1875rem] leading-snug">
              {nameAt(stop)}
            </span>
            <span className="-mr-3 flex">
              <IconButton
                part="up"
                label={`Move ${nameAt(stop)} up`}
                shape="m3 10 5-5 5 5"
                isOff={i === 0}
                onClick={() => move(stop, -1)}
              />
              <IconButton
                part="down"
                label={`Move ${nameAt(stop)} down`}
                shape="m3 6 5 5 5-5"
                isOff={i === stops.length - 1}
                onClick={() => move(stop, 1)}
              />
              <IconButton
                part="remove"
                label={`Remove ${nameAt(stop)}`}
                shape="m3.5 3.5 9 9m0-9-9 9"
                onClick={() => remove(stop)}
              />
            </span>
          </li>
        ))}
      </ol>
      <p role="status" className="sr-only">
        {news}
      </p>
    </section>
  );
}

type IconButtonProps = { part: string; label: string; shape: string; isOff?: boolean; onClick: () => void };

/** When there is nothing for it to do, it can still be reached, or it would lose the focus on its last step. */
function IconButton({ part, label, shape, isOff = false, onClick }: IconButtonProps) {
  return (
    <button
      type="button"
      data-part={part}
      aria-label={label}
      aria-disabled={isOff}
      onClick={onClick}
      className="grid size-11 cursor-pointer place-items-center text-muted transition-colors hover:text-paper focus-visible:outline-2 focus-visible:outline-paper focus-visible:-outline-offset-4 aria-disabled:cursor-default aria-disabled:text-line lg:size-9"
    >
      <svg viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current" strokeWidth="1.25" aria-hidden="true">
        <path d={shape} />
      </svg>
    </button>
  );
}
