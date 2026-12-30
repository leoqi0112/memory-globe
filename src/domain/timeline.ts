import { type CityEntry, datesOf } from "./atlas";
import type { City } from "./city";
import { type PartialDate, type Stay, yearsOf } from "./dates";
import type { Trip } from "./trip";

/** Something that has happened: a trip with all its cities, or a visit to a single one. */
export type Event = { start: PartialDate; cities: City[]; trip: Trip | null };

/** A year in which someone travelled. Everything is in the order in which it began. */
export type Year = {
  year: number;
  /** The cities they were in, each of them once. */
  cities: City[];
  events: Event[];
};

/**
 * The past, year by year. A stay over New Year belongs to both years. Visits of which nobody knows the year are left out,
 * so the cities that appear nowhere for that reason are returned as well.
 */
export function timelineOf(entries: CityEntry[], trips: Trip[]): { years: Year[]; undated: City[] } {
  const visits = entries.flatMap(({ city, visits, stops }) =>
    visits.map((visit) => {
      const stop = stops.find(({ stop, trip }) => stop.id === visit.stopId && trip.status === "completed");
      return { city, stop, ...datesOf(visit, stops) };
    }),
  );
  const cityOf = new Map(entries.map(({ city }) => [city.id, city]));
  const made = trips.flatMap((trip) => {
    if (trip.status !== "completed") return [];
    // A trip without dates of its own was when its visits were.
    const own = visits.filter(({ stop, start }) => start && stop?.trip === trip);
    const starts = own.flatMap(({ start }) => start ?? []).toSorted();
    const ends = own.flatMap(({ start, end }) => end ?? start ?? []).toSorted();
    const stay = trip.start ? trip : { start: starts[0] ?? null, end: ends.at(-1) ?? null };
    return [
      { trip, start: stay.start, end: stay.end, cities: trip.stops.flatMap(({ cityId }) => cityOf.get(cityId) ?? []) },
    ];
  });

  const isIn = (year: number) => (stay: Stay) => yearsOf(stay).includes(year);
  const years = new Set([...visits, ...made].flatMap(yearsOf));
  return {
    years: [...years]
      .toSorted((a, b) => a - b)
      .map((year) => {
        const [visited, tripsThen] = [visits.filter(isIn(year)).toSorted(byStart), made.filter(isIn(year))];
        const single = visited.filter(({ stop }) => !tripsThen.some(({ trip }) => trip === stop?.trip));
        const events = [
          ...tripsThen.map(({ trip, start, cities }) => ({ trip, start: start as PartialDate, cities })),
          ...single.map(({ city, start }) => ({ trip: null, start: start as PartialDate, cities: [city] })),
        ];
        return { year, cities: [...new Set(visited.map(({ city }) => city))], events: events.toSorted(byStart) };
      }),
    undated: entries.flatMap(({ city }) => {
      const own = visits.filter((visit) => visit.city === city);
      return own.length > 0 && own.every(({ start }) => !start) ? city : [];
    }),
  };
}

function byStart(
  a: { start: PartialDate | null; stop?: { position: number } | undefined },
  b: { start: PartialDate | null; stop?: { position: number } | undefined },
): number {
  // Those of which only the trip is known all have its date, but not the same place on it.
  return (a.start ?? "").localeCompare(b.start ?? "") || (a.stop?.position ?? 0) - (b.stop?.position ?? 0);
}
