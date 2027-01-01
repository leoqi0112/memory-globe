import { askForStory, hasNotes } from "@/ai/historian";
import type { CityEntry } from "@/domain/atlas";
import type { CityId } from "@/domain/ids";
import type { Trip } from "@/domain/trip";
import { useAtlas } from "../atlas/atlas-store";
import { Icon } from "../atlas/icon";
import { LABEL } from "../atlas/note-field";
import { ROW } from "../atlas/rows";
import { ASSISTANTS } from "./assistant-card";
import { type Job, useJobs } from "./jobs";

/** What the assistants could do next: plan the trip that comes first, and tell of the last one that has notes. */
export function AssistantHints({ trips, entries }: { trips: Trip[]; entries: CityEntry[] }) {
  const { jobs, begin } = useJobs();
  const selectTrip = useAtlas((state) => state.selectTrip);
  const isKnown = (id: CityId) => entries.some(({ city }) => city.id === id);
  const free = trips.filter(({ id, stops }) => stops.some(({ cityId }) => isKnown(cityId)) && !jobs[id]);
  const toPlan = free.find(({ status, plan }) => status === "planned" && !plan);
  const toTell = free.find(
    (trip) => trip.status === "completed" && !trip.story && hasNotes(askForStory(trip, entries)),
  );
  const hints: { kind: Job["kind"]; trip: Trip; text: string }[] = [
    ...(toPlan ? [{ kind: "plan" as const, trip: toPlan, text: `Plan the days of ${toPlan.name}` }] : []),
    ...(toTell ? [{ kind: "story" as const, trip: toTell, text: `Write the story of ${toTell.name}` }] : []),
  ];
  if (hints.length === 0) return null;

  return (
    <section aria-labelledby="hints" className="px-3 pt-3 pb-1">
      <h2 id="hints" className={`${LABEL} px-1`}>
        What next?
      </h2>
      <ul className="mt-2 grid gap-2">
        {hints.map(({ kind, trip, text }) => (
          <li key={kind}>
            <button
              type="button"
              onClick={() => {
                selectTrip(trip.id);
                begin(trip);
              }}
              className={`${ROW} grid-cols-[auto_1fr]`}
            >
              <span
                className={`row-span-2 grid size-9 place-items-center rounded-[0.625rem] text-ink ${ASSISTANTS[kind].colour}`}
              >
                <Icon name={ASSISTANTS[kind].icon} className="size-5.5" />
              </span>
              <span className="wrap-anywhere text-pretty font-extrabold text-[0.9375rem] leading-snug">{text}</span>
              <span className="text-[0.8125rem] text-faint leading-snug">{ASSISTANTS[kind].name}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
