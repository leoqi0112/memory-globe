import { z } from "zod";
import { DATES_OUT_OF_ORDER, datesInOrder, PartialDate } from "./dates";
import { CityId, StopId, TripId } from "./ids";
import type { Visit } from "./visit";

/** Stops have their own ids so that a trip can pass through the same city twice. */
export const Stop = z.object({ id: StopId, cityId: CityId });
export type Stop = z.infer<typeof Stop>;

export const Trip = z
  .object({
    id: TripId,
    name: z.string().trim().min(1).max(120),
    status: z.enum(["planned", "completed"]),
    stops: z.array(Stop).max(60),
    start: PartialDate.nullable(),
    end: PartialDate.nullable(),
    notes: z.string().max(20_000),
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
