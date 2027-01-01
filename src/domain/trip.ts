import { z } from "zod";
import { DATES_OUT_OF_ORDER, datesInOrder, PartialDate } from "./dates";
import { CityId, newId, StopId, TripId } from "./ids";
import { Day, LONGEST_PLAN, Plan } from "./plan";
import { Story } from "./story";
import type { Visit } from "./visit";

export const LONGEST_NAME = 120;
export const MOST_STOPS = 60;
export const LONGEST_NOTES = 20_000;

/** Stops have their own ids so that a trip can pass through the same city twice. */
export const Stop = z.object({
  id: StopId,
  cityId: CityId,
  /** What is planned for each day there. */
  days: z.array(Day).max(LONGEST_PLAN).default([]),
});
export type Stop = z.infer<typeof Stop>;

export const newStop = (cityId: CityId): Stop => ({ id: newId("stop"), cityId, days: [] });

export const Trip = z
  .object({
    id: TripId,
    name: z.string().trim().min(1).max(LONGEST_NAME),
    status: z.enum(["planned", "completed"]),
    stops: z.array(Stop).max(MOST_STOPS),
    start: PartialDate.nullable(),
    end: PartialDate.nullable(),
    notes: z.string().max(LONGEST_NOTES),
    /** Null as long as nobody has had the days planned. */
    plan: Plan.nullable().default(null),
    /** Null as long as nobody has had it written. */
    story: Story.nullable().default(null),
    origin: z.enum(["sample", "user", "ai"]),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .refine(datesInOrder, DATES_OUT_OF_ORDER)
  .refine(({ stops }) => new Set(stops.map((stop) => stop.id)).size === stops.length, {
    path: ["stops"],
    message: "Two stops share an id",
  });
export type Trip = z.infer<typeof Trip>;

/** A trip that leads nowhere yet. */
export function newTrip(): Trip {
  const now = new Date().toISOString();
  return {
    ...{ id: newId("trip"), name: nameFor([]), status: "planned", stops: [], start: null, end: null, notes: "" },
    ...{ plan: null, story: null, origin: "user", createdAt: now, updatedAt: now },
  };
}

/** What a trip through these cities is called for as long as nobody has given it a name. */
export function nameFor(cities: string[]): string {
  const [first, last] = [cities[0], cities.at(-1)];
  if (!first || !last) return "New trip";
  const name = cities.length === 1 ? first : first === last ? `Round trip from ${first}` : `${first} to ${last}`;
  return name.slice(0, LONGEST_NAME).trim();
}

/** Finds the name of a city, unless it is unknown. */
export type NameOf = (id: CityId) => string | undefined;

const ownName = (stops: Stop[], nameOf: NameOf) => nameFor(stops.flatMap(({ cityId }) => nameOf(cityId) ?? []));

/** Whether nobody has given this trip a name, so that it is called after its stops. */
export function isUnnamed({ name, stops }: Trip, nameOf: NameOf): boolean {
  return name === ownName(stops, nameOf);
}

/** The trip under this name. Without one, it is called after its stops. */
export function named(trip: Trip, name: string, nameOf: NameOf): Trip {
  return { ...trip, name: name.trim() || ownName(trip.stops, nameOf) };
}

/** The trip with other stops, or in another order. If it was called after its stops, it still is. */
export function rerouted(trip: Trip, stops: Stop[], nameOf: NameOf): Trip {
  const next = { ...trip, stops };
  return isUnnamed(trip, nameOf) ? named(next, "", nameOf) : next;
}

/** Whether there is nothing in it that someone could miss. */
export function isEmptyTrip({ name, stops, start, notes }: Trip): boolean {
  return stops.length === 0 && start === null && notes.trim() === "" && name === nameFor([]);
}

/** First those to come, beginning with the next, and then those that were made, beginning with the latest. */
export function inOrder(trips: Trip[]): Trip[] {
  const those = (status: Trip["status"]) => trips.filter((trip) => trip.status === status);
  // Within each of the two, trips without a date come last.
  const start = (trip: Trip, undated: string) => trip.start ?? undated;
  return [
    ...those("planned").toSorted((a, b) => start(a, "9999").localeCompare(start(b, "9999"))),
    ...those("completed").toSorted((a, b) => start(b, "").localeCompare(start(a, ""))),
  ];
}

/**
 * The trip stop a visit belongs to, or null.
 *
 * The link is loose: a visit is a memory in its own right, so deleting a trip leaves its visits untouched, and putting
 * the trip back restores the link. Always resolve it here rather than trusting `stopId` alone.
 */
export function findStop(visit: Visit, trips: Trip[]): { trip: Trip; position: number } | null {
  if (visit.stopId === null) return null;
  for (const trip of trips) {
    const index = trip.stops.findIndex((stop) => stop.id === visit.stopId && stop.cityId === visit.cityId);
    if (index !== -1) return { trip, position: index + 1 };
  }
  return null;
}
