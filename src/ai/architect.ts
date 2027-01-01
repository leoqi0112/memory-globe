import { z } from "zod";
import { City } from "@/domain/city";
import { daysIn, daysLater, PartialDate } from "@/domain/dates";
import type { CityId, StopId } from "@/domain/ids";
import { countDays, Day, INTERESTS, LONGEST_PLAN, PACES, type Plan, Text, TIMES } from "@/domain/plan";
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
import { AssistantProblem } from "./assistant";

/** What someone would like the plan to be like. */
export const PlanWishes = z.object({
  days: z.int().min(1).max(LONGEST_PLAN),
  pace: z.enum(PACES),
  /** None means a bit of everything. */
  interests: z.array(z.enum(INTERESTS)).max(INTERESTS.length),
  /** Whether the cities may be visited in another order. The first one stays the first. */
  mayReorder: z.boolean(),
});
export type PlanWishes = z.infer<typeof PlanWishes>;

/** What the Trip Architect is given. */
export const PlanRequest = PlanWishes.extend({
  stops: z.array(City).min(1).max(MOST_STOPS),
  start: PartialDate.nullable(),
  notes: z.string().max(LONGEST_NOTES),
}).refine(({ days, stops }) => days >= stops.length, "There has to be a day for every stop");
export type PlanRequest = z.infer<typeof PlanRequest>;

/** What it gives back. The descriptions are meant for Claude, which has to answer in exactly this form. */
export const PlanDraft = z.object({
  days: z
    .array(
      z.object({
        day: z.int().min(1).max(LONGEST_PLAN).describe("1 for the first day of the trip, then 2, and so on"),
        stop: z.int().min(1).max(MOST_STOPS).describe("The number of the stop where this day is spent"),
        title: z.string().describe("A few words that name the day, such as the two places that matter most on it"),
        activities: z.array(
          z.object({
            time: z.enum(TIMES),
            text: z.string().describe("What to do and why it is worth it, in one or two short sentences"),
            place: z
              .string()
              .nullable()
              .describe("The name under which a map finds it in that city, or null if it is nowhere in particular"),
          }),
        ),
      }),
    )
    .describe("Every day of the trip, in order"),
  title: z.string().describe("A short name for the trip"),
  summary: z.string().describe("Two or three sentences about how the plan is built"),
});
export type PlanDraft = z.infer<typeof PlanDraft>;

/** The plan, tidied up. It is refused when it is not what was asked for, because nobody would notice a missing day. */
export function checkedPlan(draft: PlanDraft, request: PlanRequest): PlanDraft {
  const fault = faultIn(draft, request);
  if (fault) throw new AssistantProblem("unusable", `The plan ${fault}`);
  return {
    days: draft.days.map((day) => {
      const activities = day.activities
        .map(({ place, ...activity }) => ({ ...activity, place: place?.trim() || null }))
        .toSorted((a, b) => TIMES.indexOf(a.time) - TIMES.indexOf(b.time));
      const checked = Day.safeParse({ title: day.title, activities });
      if (!checked.success) throw new AssistantProblem("unusable", `Day ${day.day} of the plan is empty or too long`);
      return { ...day, ...checked.data };
    }),
    title: draft.title.trim().slice(0, LONGEST_NAME).trim(),
    summary: Text.catch("").parse(draft.summary),
  };
}

function faultIn({ days }: PlanDraft, request: PlanRequest): string | null {
  const { stops, mayReorder } = request;
  if (days.length !== request.days || days.some(({ day }, i) => day !== i + 1))
    return `does not have the days 1 to ${request.days}, but ${days.length} days`;
  if (days.some(({ stop }) => stop < 1 || stop > stops.length)) return "leads to a stop that the trip does not have";
  // A stop with several days in a row counts once.
  const order = days.map(({ stop }) => stop).filter((stop, i, all) => stop !== all[i - 1]);
  if (order.length !== stops.length || new Set(order).size !== stops.length)
    return "leaves out a stop or comes back to one";
  if (order[0] !== 1) return "does not begin at the first stop";
  if (!mayReorder && order.some((stop, i) => stop !== i + 1)) return "changes the order of the stops";
  return null;
}

/** What to ask for at first: what the last plan was like, or as many days as the trip has. */
export function wishesFor({ stops, plan, start, end }: Trip): PlanWishes {
  const days = plan ? countDays(stops) : (daysIn({ start, end }) ?? 3 * stops.length);
  return {
    days: Math.min(Math.max(days, stops.length), LONGEST_PLAN),
    pace: plan?.pace ?? "steady",
    interests: plan?.interests ?? [],
    mayReorder: false,
  };
}

/** Asks for a plan of this trip, and says which of its stops is which. A stop in a city that nobody knows is left out. */
export function askForPlan(trip: Trip, cityOf: (id: CityId) => City | undefined, wishes: PlanWishes) {
  const known = trip.stops.flatMap(({ id, cityId }) => {
    const city = cityOf(cityId);
    return city ? [{ id, city }] : [];
  });
  const request: PlanRequest = {
    ...wishes,
    ...{ stops: known.map(({ city }) => city), start: trip.start, notes: trip.notes },
  };
  return { request, stopIds: known.map(({ id }) => id) };
}

type Planned = {
  draft: PlanDraft;
  request: PlanRequest;
  /** The stops that the plan calls 1, 2, 3 and so on. */
  stopIds: StopId[];
  made: Pick<Plan, "by" | "madeAt">;
};

/** The trip with this plan. If it had no name of its own, it gets that of the plan. */
export function withPlan(trip: Trip, { draft, request, stopIds, made }: Planned, nameOf: NameOf): Trip {
  const { pace, interests, mayReorder } = request;
  const order = draft.days.map(({ stop }) => stopIds[stop - 1]);
  const planned = trip.stops.map((stop) => ({
    ...stop,
    days: draft.days
      .filter((_, i) => order[i] === stop.id)
      .map(({ title, activities }): Day => ({ title, activities })),
  }));
  // Those that the plan knows nothing of come last.
  const placeOf = ({ id }: Stop) => (order.includes(id) ? order.indexOf(id) : order.length);
  const stops = mayReorder ? planned.toSorted((a, b) => placeOf(a) - placeOf(b)) : planned;

  const renamed = rerouted(trip, stops, nameOf);
  const next = draft.title && isUnnamed(renamed, nameOf) ? named(renamed, draft.title, nameOf) : renamed;
  // The last day is known as soon as the first one is.
  const end = trip.start && daysLater(trip.start, draft.days.length - 1);
  return { ...next, end: end || trip.end, plan: { summary: draft.summary, pace, interests, ...made } };
}

/** The trip as it was before anyone planned its days. */
export const withoutPlan = (trip: Trip): Trip => ({
  ...trip,
  plan: null,
  stops: trip.stops.map((stop) => ({ ...stop, days: [] })),
});
