import { useEffect, useRef, useState } from "react";
import type { City } from "@/domain/city";
import type { Year } from "@/domain/timeline";
import { Button } from "./button";
import { Capsules } from "./capsule";
import { RouteMark } from "./route-mark";
import { moveBetweenRows, ROW, ROWS } from "./rows";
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
        <div className="grid px-4 pb-3">
          {/* One and the same button for all three, so that it keeps the focus. */}
          <Button icon={replay.state === "running" ? "pause" : "play"} onClick={onReplay} className="lg:min-h-10">
            {replay.state === "running" ? "Pause" : replay.state === "paused" ? "Continue" : "Replay all years"}
          </Button>
        </div>
      )}
      <ul ref={list} onKeyDown={(event) => moveBetweenRows(event, onLeave)} className={ROWS}>
        {years.map((year) => {
          const trips = year.events.flatMap(({ trip }) => trip ?? []);
          return (
            <li key={year.year}>
              <button
                type="button"
                tabIndex={year.year === stop ? 0 : -1}
                aria-pressed={year.year === current}
                onFocus={() => setFocused(year.year)}
                onClick={() => onYear(year)}
                className={`${ROW} grid-cols-[3.5rem_minmax(0,1fr)] items-start`}
              >
                <span className="display text-xl tabular-nums leading-6">{year.year}</span>
                <span className="wrap-anywhere grid gap-y-1">
                  {trips.map(({ id, name }) => (
                    <span key={id} className="flex items-center gap-x-2.5">
                      <span className="flex-1 font-medium text-[0.9375rem] leading-6">{name}</span>
                      <RouteMark isPlanned={false} />
                    </span>
                  ))}
                  <span className="text-pretty text-[0.8125rem] text-faint leading-5">
                    {year.cities.map(({ name }) => name).join(", ")}
                  </span>
                  <Capsules cities={year.cities} most={5} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="wrap-anywhere px-4 py-2 text-pretty text-[0.8125rem] text-faint leading-snug">
        {years.length === 0 && "The timeline begins with the first visit or completed trip that has a date. "}
        {undated.length > 0 &&
          `${inWords.format(undated.map(({ name }) => name))} ${undated.length === 1 ? "is" : "are"} missing here, because no date is recorded.`}
      </p>
    </>
  );
}
