import { type CityEntry, datesOf } from "./atlas";
import type { City } from "./city";
import { continentOf } from "./continents";
import { yearsOf } from "./dates";
import type { Trip } from "./trip";

/**
 * The game: what someone has recorded earns points, points lead to levels, and there are badges to collect. Nothing of it
 * is saved. It follows from the atlas, so it is always true, and whoever takes something back loses the points for it.
 */
export type Progress = {
  points: number;
  level: number;
  title: string;
  /** The points since this level began, and how many it takes from there to the next one. */
  since: number;
  needed: number;
  badges: Badge[];
  rewards: Reward[];
};

/** What has earned points. Its key stays the same for as long as it counts. */
export type Reward = { key: string; kind: keyof typeof POINTS; name: string };

export const POINTS = { city: 100, country: 50, continent: 100, trip: 50, star: 50 };

const TITLES = [
  ...["Newcomer", "Day Tripper", "Backpacker", "Wanderer", "Explorer"],
  ...["Navigator", "Adventurer", "Globetrotter", "Trailblazer", "Legend"],
];

/** The points with which a level begins: 0, 200, 500, 900. Each one takes 100 more than the one before. */
export const startOf = (level: number) => 50 * (level - 1) * (level + 2);

/** What the badges count. */
type Facts = {
  cities: number;
  countries: number;
  continents: number;
  /** Completed trips, and the way from stop to stop on them in kilometres. */
  trips: number;
  distance: number;
  years: number;
  notes: number;
  ratings: number;
  /** The visits to the city that has the most of them. */
  returns: number;
  south: number;
  wishes: number;
  plans: number;
};
export type BadgeId = keyof Facts;

/** What each badge is called, what it counts, one or many of it, and how much it takes for one, two and three stars. */
const BADGES: Record<BadgeId, { name: string; one: string; many: string; goals: [number, number, number] }> = {
  cities: { name: "City Hopper", one: "city visited", many: "cities visited", goals: [3, 10, 25] },
  countries: { name: "Border Crosser", one: "country", many: "countries", goals: [3, 10, 25] },
  continents: { name: "Continental", one: "continent", many: "continents", goals: [2, 4, 6] },
  trips: { name: "Route Master", one: "trip completed", many: "trips completed", goals: [1, 3, 10] },
  distance: { name: "Long Hauler", one: "km", many: "km", goals: [5000, 20_000, 40_000] },
  years: { name: "Time Traveller", one: "year of travel", many: "years of travel", goals: [2, 5, 10] },
  notes: { name: "Storyteller", one: "visit with a note", many: "visits with a note", goals: [1, 5, 15] },
  ratings: { name: "Star Critic", one: "visit rated", many: "visits rated", goals: [1, 5, 15] },
  returns: { name: "Regular", one: "visit to one city", many: "visits to one city", goals: [2, 3, 5] },
  south: { name: "Down Under", one: "city below the equator", many: "cities below the equator", goals: [1, 3, 6] },
  wishes: { name: "Big Dreamer", one: "city on the wishlist", many: "cities on the wishlist", goals: [1, 5, 15] },
  plans: { name: "Trip Planner", one: "trip planned", many: "trips planned", goals: [1, 2, 4] },
};

export type Badge = {
  id: BadgeId;
  name: string;
  /** How many there are. */
  count: number;
  /** From 0 to 3, and how much it takes for the next one, or for the last. */
  stars: number;
  goal: number;
  /** What it counts, to stand behind the goal, such as "cities visited" for "7 of 10 cities visited". */
  unit: string;
};

export function progressOf(entries: CityEntry[], trips: Trip[]): Progress {
  const visited = entries.filter(({ visits }) => visits.length > 0);
  const made = trips.filter(({ status, stops }) => status === "completed" && stops.length > 0);
  const badges = badgesFor(factsOf(entries, visited, trips));

  const countries = new Map(visited.map(({ city }) => [city.countryCode, city.country]));
  const continents = continentsOf(visited);
  const rewards: Reward[] = [
    ...visited.map(({ city }) => ({ kind: "city" as const, key: city.id, name: city.name })),
    ...[...countries].flatMap(([code, name]) => (code && name ? { kind: "country" as const, key: code, name } : [])),
    ...[...continents].map((name) => ({ kind: "continent" as const, key: name, name })),
    ...made.map(({ id, name }) => ({ kind: "trip" as const, key: id, name })),
    ...badges.flatMap(({ id, name, stars }) =>
      Array.from({ length: stars }, (_, i) => ({ kind: "star" as const, key: `${id} ${i + 1}`, name })),
    ),
  ];

  const points = rewards.reduce((sum, { kind }) => sum + POINTS[kind], 0);
  let level = 1;
  while (points >= startOf(level + 1)) level++;
  return {
    ...{ points, level, title: TITLES[Math.min(level, TITLES.length) - 1] as string },
    ...{ since: points - startOf(level), needed: startOf(level + 1) - startOf(level) },
    ...{ badges, rewards },
  };
}

/** What is new since then. */
export function gainedSince(before: Progress, now: Progress): Reward[] {
  const had = new Set(before.rewards.map(({ kind, key }) => `${kind} ${key}`));
  return now.rewards.filter(({ kind, key }) => !had.has(`${kind} ${key}`));
}

/** How many points someone would earn at least by going to this city. */
export function worthOf({ id, countryCode }: City, { rewards }: Progress): number {
  const isNew = (kind: Reward["kind"], key: string | null) =>
    key !== null && !rewards.some((reward) => reward.kind === kind && reward.key === key);
  return (
    (isNew("city", id) ? POINTS.city : 0) +
    (isNew("country", countryCode) ? POINTS.country : 0) +
    (isNew("continent", continentOf(countryCode)) ? POINTS.continent : 0)
  );
}

const continentsOf = (visited: CityEntry[]) =>
  new Set(visited.flatMap(({ city }) => continentOf(city.countryCode) ?? []));

function factsOf(entries: CityEntry[], visited: CityEntry[], trips: Trip[]): Facts {
  const visits = visited.flatMap((entry) =>
    entry.visits.map((visit) => ({ visit, stay: datesOf(visit, entry.stops) })),
  );
  const made = trips.filter(({ status, stops }) => status === "completed" && stops.length > 0);
  const cityOf = new Map(entries.map(({ city }) => [city.id, city]));
  const ways = made.flatMap(({ stops }) =>
    stops.slice(1).map((stop, i) => {
      const [from, to] = [stops[i], stop].map((end) => end && cityOf.get(end.cityId));
      return from && to ? distanceBetween(from, to) : 0;
    }),
  );
  return {
    cities: visited.length,
    countries: new Set(visited.flatMap(({ city }) => city.countryCode ?? [])).size,
    continents: continentsOf(visited).size,
    trips: made.length,
    distance: Math.round(ways.reduce((sum, way) => sum + way, 0)),
    years: new Set(visits.flatMap(({ stay }) => yearsOf(stay))).size,
    notes: visits.filter(({ visit }) => visit.note.trim() !== "").length,
    ratings: visits.filter(({ visit }) => visit.rating !== null).length,
    returns: Math.max(0, ...visited.map(({ visits }) => visits.length)),
    south: visited.filter(({ city }) => city.lat < 0).length,
    wishes: entries.filter(({ wished }) => wished).length,
    plans: trips.filter(({ status, stops }) => status === "planned" && stops.length > 0).length,
  };
}

function badgesFor(facts: Facts): Badge[] {
  return Object.entries(BADGES).map(([key, { name, one, many, goals }]) => {
    const id = key as BadgeId;
    const count = facts[id];
    const stars = goals.filter((goal) => count >= goal).length;
    const goal = goals[Math.min(stars, 2)] as number;
    return { id, name, count, stars, goal, unit: goal === 1 ? one : many };
  });
}

const RAD = Math.PI / 180;
const EARTH = 6371;

/** The shortest way around the globe, in kilometres. */
export function distanceBetween(from: Pick<City, "lat" | "lng">, to: Pick<City, "lat" | "lng">): number {
  const [north, east] = [((to.lat - from.lat) * RAD) / 2, ((to.lng - from.lng) * RAD) / 2];
  const half = Math.sin(north) ** 2 + Math.cos(from.lat * RAD) * Math.cos(to.lat * RAD) * Math.sin(east) ** 2;
  return 2 * EARTH * Math.asin(Math.min(1, Math.sqrt(half)));
}
