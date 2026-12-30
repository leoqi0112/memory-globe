import type { City } from "@/domain/city";
import type { Year } from "@/domain/timeline";
import type { Trip } from "@/domain/trip";
import type { Aim } from "../globe/create-globe";
import { timeToDraw } from "../globe/planes";
import { routesOf } from "../globe/routes";
import { middleOf, SIGHT } from "../globe/sphere";

/** What the globe shows at one moment of a replay, and for how long, in milliseconds. */
export type Scene = { year: number; aim: Aim; time: number };

/** How long it takes to get there and to look around. If a plane draws the line of a trip meanwhile, that comes on top. */
const LOOK = 3600;

/** A year in as few scenes as it takes: what lies on the same side of the globe is seen together. */
export function scenesOf({ year, events }: Year): Scene[] {
  const groups: { cities: City[]; trips: Trip[] }[] = [];
  for (const { cities, trip } of events) {
    const last = groups.at(-1);
    const together = [...(last?.cities ?? []), ...cities];
    if (last && (together.length === 0 || middleOf(together).reach <= SIGHT))
      groups[groups.length - 1] = { cities: together, trips: [...last.trips, ...(trip ? [trip] : [])] };
    else groups.push({ cities, trips: trip ? [trip] : [] });
  }
  return groups.map(({ cities, trips }) => ({
    year,
    aim: cities.length > 0 ? { cities, trips: trips.map(({ id }) => id), isFar: true } : null,
    time: LOOK + Math.max(0, ...routesOf(trips, cities).map(timeToDraw)),
  }));
}
