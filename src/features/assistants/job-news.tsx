import { useEffect } from "react";
import type { TripId } from "@/domain/ids";
import type { Trip } from "@/domain/trip";
import { Icon } from "../atlas/icon";
import { ASSISTANTS } from "./assistant-card";
import { type Job, useJobs } from "./jobs";

/** How long it stays, in milliseconds. The list of trips goes on telling the same. */
const STAY = 12_000;

const TITLES: Record<Job["kind"], { done: string; failed: string }> = {
  plan: { done: "Your plan is ready", failed: "The plan has failed" },
  story: { done: "Your story is ready", failed: "The story has failed" },
};

type Props = { trips: Trip[]; openId: TripId | undefined; onOpen: (id: TripId) => void };

/** Tells someone who has turned to something else that an assistant is done, and leads them back to it. */
export function JobNews({ trips, openId, onOpen }: Props) {
  const { ended, jobs, hush } = useJobs();
  const isOpen = ended === openId;

  useEffect(() => {
    if (!ended) return;
    const timer = setTimeout(hush, isOpen ? 0 : STAY);
    return () => clearTimeout(timer);
  }, [ended, isOpen, hush]);

  const job = ended && jobs[ended];
  const trip = trips.find(({ id }) => id === ended);
  if (!trip || !job || isOpen || (job.step.at !== "done" && job.step.at !== "failed")) return null;
  return (
    <button
      type="button"
      onClick={() => onOpen(trip.id)}
      className="press settle pointer-events-auto flex max-w-full items-center gap-3 rounded-[1.125rem]! py-2.5 pr-4 pl-3.5 text-left [--face:var(--color-panel)]"
    >
      <Icon name={ASSISTANTS[job.kind].icon} className="size-5 text-route" />
      <span className="min-w-0">
        <span className="block font-medium text-[0.9375rem] leading-snug">{TITLES[job.kind][job.step.at]}</span>
        <span className="wrap-anywhere block text-[0.8125rem] text-muted leading-snug">{trip.name}</span>
      </span>
    </button>
  );
}
