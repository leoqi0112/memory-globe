import { z } from "zod";
import { DATES_OUT_OF_ORDER, datesInOrder, PartialDate } from "./dates";
import { CityId, newId, StopId, VisitId } from "./ids";

export const LONGEST_NOTE = 20_000;

export const Visit = z
  .object({
    id: VisitId,
    cityId: CityId,
    /** The trip stop this visit belongs to, if any. */
    stopId: StopId.nullable(),
    /** Null when someone knows they were there but not when. */
    start: PartialDate.nullable(),
    end: PartialDate.nullable(),
    rating: z.int().min(1).max(5).nullable(),
    note: z.string().max(LONGEST_NOTE),
    origin: z.enum(["sample", "user"]),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .refine(datesInOrder, DATES_OUT_OF_ORDER);
export type Visit = z.infer<typeof Visit>;

/** A visit of which nothing is known yet, except that it was made. */
export function newVisit(cityId: CityId): Visit {
  const now = new Date().toISOString();
  return {
    ...{ id: newId("visit"), cityId, stopId: null, start: null, end: null, rating: null, note: "" },
    ...{ origin: "user", createdAt: now, updatedAt: now },
  };
}

export function isBlank({ start, rating, note }: Visit): boolean {
  return start === null && rating === null && note.trim() === "";
}
