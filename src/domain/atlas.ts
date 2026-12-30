import { z } from "zod";
import { type AddedCity, type City, formatPlace } from "./city";
import { yearOf } from "./dates";
import { CityId } from "./ids";
import type { Stop, Trip } from "./trip";
import type { Visit } from "./visit";

export const Wish = z.object({
  cityId: CityId,
  addedAt: z.iso.datetime(),
  origin: z.enum(["sample", "user"]),
});
export type Wish = z.infer<typeof Wish>;

/** Everything a person keeps in their atlas. The curated cities are part of the app, so they are not in here. */
export type Atlas = {
  cities: AddedCity[];
  visits: Visit[];
  trips: Trip[];
  wishes: Wish[];
};

export type CityEntry = {
  city: City;
  /** Most recent first, undated last. A city counts as visited when this is not empty. */
  visits: Visit[];
  wished: boolean;
  /** The year the latest visit ended. Null when there are no visits, or none with a date. */
  latestYear: number | null;
  stops: { trip: Trip; stop: Stop; position: number }[];
  /** Whether a trip that is still to come stops here, and the year in which the first of them starts, if any has a date. */
  planned: boolean;
  plannedYear: number | null;
};

const byName = new Intl.Collator("en", { sensitivity: "base", numeric: true });

/** Every known city in alphabetical order. */
export function allCities(curated: City[], added: City[]): City[] {
  const cities = new Map<CityId, City>();
  for (const city of [...added, ...curated]) cities.set(city.id, city);
  return [...cities.values()].sort(
    (a, b) => byName.compare(a.name, b.name) || byName.compare(formatPlace(a) ?? "", formatPlace(b) ?? ""),
  );
}

/** The atlas index: every known city, joined with what the person has recorded about it. */
export function buildIndex(curated: City[], atlas: Atlas): CityEntry[] {
  const visits = groupBy(atlas.visits, (visit) => visit.cityId);
  const wished = new Set(atlas.wishes.map((wish) => wish.cityId));
  const stops = groupBy(
    atlas.trips.flatMap((trip) => trip.stops.map((stop, index) => ({ trip, stop, position: index + 1 }))),
    ({ stop }) => stop.cityId,
  );

  return allCities(curated, atlas.cities).map((city) => {
    const cityVisits = (visits.get(city.id) ?? []).toSorted(latestFirst);
    const latest = cityVisits[0];
    const cityStops = stops.get(city.id) ?? [];
    const plans = cityStops.map(({ trip }) => trip).filter(({ status }) => status === "planned");
    const [firstStart] = plans.flatMap(({ start }) => start ?? []).toSorted();
    return {
      city,
      visits: cityVisits,
      wished: wished.has(city.id),
      latestYear: latest?.start ? yearOf(latest.end ?? latest.start) : null,
      stops: cityStops,
      planned: plans.length > 0,
      plannedYear: firstStart ? yearOf(firstStart) : null,
    };
  });
}

/** One city as the index would show it, whether or not it is in the atlas. */
export function entryOf(city: City, atlas: Atlas): CityEntry {
  return buildIndex([city], { ...atlas, cities: [] })[0] as CityEntry;
}

/** Whether nothing refers to a city, so that it can go. */
export function isUnused({ visits, wished, stops }: CityEntry): boolean {
  return visits.length === 0 && !wished && stops.length === 0;
}

export type Filter = "visited" | "wishlist" | "planned";

export function passes({ visits, wished, planned }: CityEntry, filter: Filter | null): boolean {
  if (filter === "visited") return visits.length > 0;
  if (filter === "wishlist") return wished;
  return filter === "planned" ? planned : true;
}

/** The trips that belong to what is shown: those made to the cities visited, those to come to the planned ones. */
export function tripsShown(filter: Filter | null): Trip["status"][] {
  if (filter === "visited") return ["completed"];
  if (filter === "wishlist") return [];
  return filter === "planned" ? ["planned"] : ["completed", "planned"];
}

/** What Map.groupBy does. Safari has that only since version 17.4, and many older phones cannot be updated so far. */
function groupBy<Key, Item>(items: Item[], keyOf: (item: Item) => Key): Map<Key, Item[]> {
  const groups = new Map<Key, Item[]>();
  for (const item of items) {
    const group = groups.get(keyOf(item));
    if (group) group.push(item);
    else groups.set(keyOf(item), [item]);
  }
  return groups;
}

function latestFirst(a: Visit, b: Visit): number {
  if (a.start === b.start) return b.createdAt.localeCompare(a.createdAt);
  if (a.start === null) return 1;
  if (b.start === null) return -1;
  return a.start < b.start ? 1 : -1;
}

/** Visits and wishes whose city is not in the index. They have nowhere to appear, so the screen has to mention them. */
export function countWithoutCity(atlas: Atlas, index: CityEntry[]): number {
  const known = new Set(index.map(({ city }) => city.id));
  return [...atlas.visits, ...atlas.wishes].filter(({ cityId }) => !known.has(cityId)).length;
}

/** How much of the atlas is invented, so that nobody takes the samples for someone's real travels. */
export function shareOfSamples({ visits, trips, wishes }: Atlas): "none" | "some" | "all" {
  const records = [...visits, ...trips, ...wishes];
  const samples = records.filter((record) => record.origin === "sample").length;
  if (samples === 0) return "none";
  return samples === records.length ? "all" : "some";
}
