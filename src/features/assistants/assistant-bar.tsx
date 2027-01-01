import type { ComponentProps } from "react";
import { askForStory, hasNotes } from "@/ai/historian";
import type { CityEntry } from "@/domain/atlas";
import type { NameOf, Trip } from "@/domain/trip";
import { Button } from "../atlas/button";
import { ASSISTANTS } from "./assistant-card";
import { type Job, useJobs } from "./jobs";

type Props = { trip: Trip; job: Job; entries: CityEntry[]; nameOf: NameOf };

/** What can be done next. A phone that is held sideways has room for no more than one short row. */
export function AssistantBar({ trip, job, entries, nameOf }: Props) {
  const { author, start, keep, reconsider, drop } = useJobs();
  const { kind, step } = job;
  const begin = () => void start(trip, entries, nameOf);
  const cancel = <Key onPress={() => drop(trip.id)}>{step.at === "done" ? "Discard" : "Cancel"}</Key>;
  const change = kind === "plan" && <Key onPress={() => reconsider(trip.id)}>Adjust</Key>;

  return (
    <div className="flex flex-wrap gap-2 *:flex-auto sideways:flex-nowrap sideways:gap-1.5 sideways:*:px-2 sideways:[&_svg]:hidden">
      {step.at === "asking" && (
        <>
          {canBegin(job, trip, entries) && (
            <Key icon={ASSISTANTS[kind].icon} isMain aria-disabled={author === null} onPress={begin}>
              {kind === "story"
                ? "Write the story"
                : `Plan ${job.wishes.days} ${job.wishes.days === 1 ? "day" : "days"}`}
            </Key>
          )}
          {cancel}
        </>
      )}
      {step.at === "working" && <Key onPress={step.stop}>Cancel</Key>}
      {step.at === "failed" && (
        <>
          <Key icon="repeat" isMain onPress={begin}>
            Try again
          </Key>
          {change}
          {cancel}
        </>
      )}
      {step.at === "done" && (
        <>
          <Key icon="check" isMain onPress={() => keep(trip)}>
            Keep the {kind}
          </Key>
          {change}
          {cancel}
        </>
      )}
    </div>
  );
}

/** A story needs something to tell of. */
export const canBegin = (job: Job, trip: Trip, entries: CityEntry[]) =>
  job.kind === "plan" || hasNotes(askForStory(trip, entries));

type KeyProps = Omit<ComponentProps<typeof Button>, "onClick"> & { onPress: () => void };

/** The next step can put another key in its place, which the second click of a double click must not press as well. */
const Key = ({ onPress, ...button }: KeyProps) => (
  <Button {...button} onClick={({ detail }) => detail < 2 && onPress()} />
);
