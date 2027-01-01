import { type CityEntry, type Filter, passes, tripsShown } from "@/domain/atlas";
import type { CityId, TripId } from "@/domain/ids";
import { daysInCities } from "@/domain/plan";
import type { Year } from "@/domain/timeline";
import type { Trip } from "@/domain/trip";
import type { Mark } from "../globe/create-globe";

/** What the list is about. */
export type View = "cities" | "trips" | "timeline" | "badges";

type Showing = {
  view: View;
  filter: Filter | null;
  entries: CityEntry[];
  trips: Trip[];
  /** The chosen city, which may not be in the atlas. */
  city: CityEntry | null;
  /** The chosen trip, and whether someone is putting it together. */
  trip: Trip | null;
  isEditing: boolean;
  /** All years up to the one that is shown, or null when it is none in particular. */
  past: Year[] | null;
};

type Picture = { marks: Mark[]; shown: TripId[] };

/** Which cities are on the globe, how each of them is marked, and the lines of which trips. */
export function pictureOf(showing: Showing): Picture {
  const { entries, city, trip, isEditing, past } = showing;
  if (trip) {
    const numbers = numbersOf(trip);
    // Whoever reads about a trip sees nothing else. Whoever puts one together needs the other cities to choose from.
    const others = isEditing ? ofView(showing).marks.filter((mark) => !numbers.has(mark.city.id)) : [];
    // Once a trip has been made, its plan no longer matters.
    const days = trip.status === "planned" ? daysInCities(trip.stops) : null;
    const stops = entries.filter((entry) => numbers.has(entry.city.id));
    return {
      marks: [
        ...others,
        ...stops.map((entry) => ({
          ...markOf(entry),
          ...{ numbers: numbers.get(entry.city.id), days: days?.get(entry.city.id) },
        })),
      ],
      shown: [trip.id],
    };
  }
  const { marks, shown } = past && !city ? inYear(past) : ofView(showing);
  const isMissing = city !== null && !marks.some((mark) => mark.city.id === city.city.id);
  return { marks: isMissing ? [...marks, markOf(city)] : marks, shown };
}

function ofView({ view, filter, entries, trips }: Showing): Picture {
  if (view === "trips")
    return { marks: entries.filter(({ stops }) => stops.length > 0).map(markOf), shown: trips.map(({ id }) => id) };
  // The timeline is only about what has happened.
  const isPast = view === "timeline";
  // The badges are about everything, and only the list of cities has a filter.
  const wanted = isPast ? "visited" : view === "cities" ? filter : null;
  const marks = entries.filter((entry) => passes(entry, wanted)).map(markOf);
  return {
    marks: isPast ? marks.map(({ city }) => visited(city)) : marks,
    shown: trips.filter(({ status }) => tripsShown(wanted).includes(status)).map(({ id }) => id),
  };
}

/** The cities of the last of these years, and small ones for those of the years before. */
function inYear(past: Year[]): Picture {
  const [now, before] = [past.at(-1), past.slice(0, -1)];
  // A trip over New Year is shown as a whole, so also with the stops that came later.
  const cities = [...new Set([...(now?.cities ?? []), ...(now?.events.flatMap((event) => event.cities) ?? [])])];
  const earlier = new Set(before.flatMap((year) => year.cities).filter((city) => !cities.includes(city)));
  return {
    marks: [...[...earlier].map((city) => ({ ...visited(city), isSmall: true })), ...cities.map(visited)],
    shown: now?.events.flatMap(({ trip }) => trip?.id ?? []) ?? [],
  };
}

const markOf = ({ city, visits, wished, planned }: CityEntry): Mark => ({
  ...{ city, wished, planned },
  visited: visits.length > 0,
});

const visited = (city: Mark["city"]): Mark => ({ city, visited: true, wished: false, planned: false });

/** Such as "1, 4" for a city where a round trip begins and ends. */
function numbersOf({ stops }: Trip): Map<CityId, string> {
  const numbers = new Map<CityId, string>();
  for (const [i, { cityId }] of stops.entries())
    numbers.set(cityId, [numbers.get(cityId), i + 1].filter(Boolean).join(", "));
  return numbers;
}
