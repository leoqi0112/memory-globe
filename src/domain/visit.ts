import { z } from "zod";
import { DATES_OUT_OF_ORDER, datesInOrder, PartialDate } from "./dates";
import { CityId, StopId, VisitId } from "./ids";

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
    note: z.string().max(20_000),
    origin: z.enum(["sample", "user"]),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .refine(datesInOrder, DATES_OUT_OF_ORDER);
export type Visit = z.infer<typeof Visit>;
