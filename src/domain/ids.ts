import { z } from "zod";

const id = <Id extends string>(pattern: RegExp, message: string) =>
  z.custom<Id>((value) => typeof value === "string" && pattern.test(value), message);

/** A Wikidata id such as "Q1490", or "user-…" for a place added by hand. */
export const CityId = id<`Q${number}` | `user-${string}`>(/^(Q[1-9]\d*|user-[\w-]+)$/, "Not a city id");
export type CityId = z.infer<typeof CityId>;

export const VisitId = id<`visit-${string}`>(/^visit-[\w-]+$/, "Not a visit id");
export type VisitId = z.infer<typeof VisitId>;

export const TripId = id<`trip-${string}`>(/^trip-[\w-]+$/, "Not a trip id");
export type TripId = z.infer<typeof TripId>;

export const StopId = id<`stop-${string}`>(/^stop-[\w-]+$/, "Not a stop id");
export type StopId = z.infer<typeof StopId>;

export function newId<Prefix extends "user" | "visit" | "trip" | "stop">(prefix: Prefix): `${Prefix}-${string}` {
  return `${prefix}-${crypto.randomUUID()}`;
}
