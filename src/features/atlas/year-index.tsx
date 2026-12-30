import { useEffect, useRef, useState } from "react";
import type { City } from "@/domain/city";
import type { Year } from "@/domain/timeline";
import { RouteMark } from "./route-mark";
import { moveBetweenRows, ROW } from "./rows";
import { TextButton } from "./text-button";
import type { Replay } from "./use-replay";

type Props = {
  years: Year[];
  /** The cities of which nobody knows when someone was there. */
  undated: City[];
  replay: Replay;
  /** Takes away whatever lies in front of the years. */
  onStart: () => void;
  /** Called when someone moves up from the first row. */
  onLeave: () => void;
};

const inWords = new Intl.ListFormat("en-GB");

/** The years in which someone travelled. The globe can show one of them, or go through them all. */
export function YearIndex({ years, undated, replay, onStart, onLeave }: Props) {
  const list = useRef<HTMLUListElement>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const current = replay.scene?.year ?? null;
  // The Tab key stops at only one of them.
  const stop = [focused, current].find((year) => years.some((candidate) => candidate.year === year)) ?? years[0]?.year;

  useEffect(() => {
    if (current) list.current?.querySelector("[aria-pressed=true]")?.scrollIntoView({ block: "nearest" });
  }, [current]);

  function onReplay() {
    if (replay.state === "running") return replay.pause();
    onStart();
    if (replay.state === "paused") replay.carryOn();
    else replay.playAll(years);
  }

  function onYear(year: Year) {
    onStart();
    if (year.year === current) replay.stop();
    else replay.playOne(year);
  }

  return (
    <>
      {years.length > 0 && (
        <div className="border-line border-b px-5 lg:px-3">
          {/* One and the same button for all three, so that it keeps the focus. */}
          <TextButton onClick={onReplay} className="text-paper lg:min-h-11">
            {replay.state === "running" ? "Pause" : replay.state === "paused" ? "Continue" : "Replay all years"}
          </TextButton>
        </div>
      )}
      <ul ref={list} onKeyDown={(event) => moveBetweenRows(event, onLeave)}>
        {years.map((year) => {
          const trips = year.events.flatMap(({ trip }) => trip ?? []);
          return (
            <li key={year.year} className="border-line border-b">
              <button
                type="button"
                tabIndex={year.year === stop ? 0 : -1}
                aria-pressed={year.year === current}
                onFocus={() => setFocused(year.year)}
                onClick={() => onYear(year)}
                className={`${ROW} grid-cols-[3.75rem_minmax(0,1fr)]`}
              >
                <span className="font-serif text-[1.625rem] tabular-nums leading-tight">{year.year}</span>
                <span className="wrap-anywhere grid gap-y-0.5">
                  {trips.map(({ id, name }) => (
                    <span key={id} className="flex items-baseline gap-x-2.5">
                      <RouteMark isPlanned={false} />
                      <span className="font-serif text-[1.1875rem] leading-snug">{name}</span>
                    </span>
                  ))}
                  <span className="text-pretty text-[0.8125rem] text-muted leading-5">
                    {year.cities.map(({ name }) => name).join(", ")}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="wrap-anywhere px-5 py-3 text-pretty text-[0.8125rem] text-faint leading-5 lg:px-3">
        {years.length === 0 && "The timeline begins with the first visit or completed trip that has a date. "}
        {undated.length > 0 &&
          `${inWords.format(undated.map(({ name }) => name))} ${undated.length === 1 ? "is" : "are"} missing here, because no date is recorded.`}
      </p>
    </>
  );
}
