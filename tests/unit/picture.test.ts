import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import { SAMPLE_ATLAS } from "@/data/samples";
import { buildIndex, entryOf } from "@/domain/atlas";
import { timelineOf, type Year } from "@/domain/timeline";
import type { Stop, Trip } from "@/domain/trip";
import { pictureOf } from "@/features/atlas/picture";
import { scenesOf } from "@/features/atlas/scenes";
import { aCity, aTrip, aVisit, EMPTY } from "./records";

const atlas = SAMPLE_ATLAS;
const entries = buildIndex(CURATED_CITIES, atlas);
const { years } = timelineOf(entries, atlas.trips);
const [toCairo, pacific] = atlas.trips as [Trip, Trip];
const nameOf = (id: string) => atlas.trips.find((trip) => trip.id === id)?.name;

const NOTHING = { view: "cities", filter: null, city: null, trip: null, isEditing: false, past: null } as const;

/** The names of the cities, with everything about their marks that is not usual. */
const picture = (change: Partial<Parameters<typeof pictureOf>[0]>) => {
  const { marks, shown } = pictureOf({ ...NOTHING, entries, trips: atlas.trips, ...change });
  return {
    trips: shown.map(nameOf),
    cities: marks.map(({ city, numbers, isSmall }) =>
      [numbers, city.name, isSmall && "small"].filter(Boolean).join(" "),
    ),
  };
};

describe("what is on the globe", () => {
  it("goes with the list of cities and its filter", () => {
    expect(picture({}).cities).toHaveLength(12);
    expect(picture({}).trips).toEqual(["London to Cairo", "Across the Pacific"]);
    expect(picture({ filter: "planned" })).toEqual({
      cities: ["Buenos Aires", "Mexico City", "Seoul", "Tokyo"],
      trips: ["Across the Pacific"],
    });
    expect(picture({ filter: "wishlist" }).trips).toEqual([]);
  });

  it("is only what belongs to a trip while the list shows the trips", () => {
    const { cities, trips } = picture({ view: "trips", filter: "wishlist" });
    expect(cities).toEqual(["Buenos Aires", "Cairo", "Istanbul", "London", "Mexico City", "Paris", "Seoul", "Tokyo"]);
    expect(trips).toHaveLength(2);
  });

  it("is only the past on the timeline, so a city that was visited loses the ring of a wish", () => {
    const { marks, shown } = pictureOf({ ...NOTHING, entries, trips: atlas.trips, view: "timeline" });
    expect(marks.map(({ city }) => city.name)).toEqual([
      ...["Cairo", "Cape Town", "Istanbul", "London", "New York", "Paris", "Sydney"],
    ]);
    expect(marks.filter(({ wished, planned }) => wished || planned)).toEqual([]);
    expect(shown).toEqual([toCairo.id]);
  });

  it("is one year with its trips, and small dots for the years before", () => {
    const until = (last: number) => picture({ view: "timeline", past: years.filter(({ year }) => year <= last) });
    expect(until(2018)).toEqual({ cities: ["New York"], trips: [] });
    expect(until(2022)).toEqual({ cities: ["New York small", "Cape Town"], trips: [] });
    // New York again, so it is large again.
    expect(until(2023)).toEqual({ cities: ["Cape Town small", "New York"], trips: [] });
    expect(until(2024)).toEqual({
      cities: ["Cape Town small", "New York", "London", "Paris", "Istanbul", "Cairo"],
      trips: ["London to Cairo"],
    });
  });

  it("shows a trip over New Year as a whole in both years", () => {
    const visits = [
      aVisit({ id: "visit-a", cityId: "Q84", stopId: "stop-1", start: "2024-12-28" }),
      aVisit({ id: "visit-b", cityId: "Q90", stopId: "stop-2", start: "2025-01-02" }),
    ];
    const trip = aTrip({ status: "completed", start: "2024-12-28", end: "2025-01-05" });
    const own = { ...EMPTY, visits, trips: [trip] };
    const index = buildIndex(CURATED_CITIES, own);
    const [first] = timelineOf(index, own.trips).years;
    expect(first?.cities.map(({ name }) => name)).toEqual(["London"]);
    const { marks, shown } = pictureOf({
      ...NOTHING,
      view: "timeline",
      entries: index,
      trips: [trip],
      past: [first as Year],
    });
    expect(marks.map(({ city }) => city.name)).toEqual(["London", "Paris"]);
    expect(shown).toEqual([trip.id]);
  });

  it("is only the trip that someone reads about, with a number for each stop", () => {
    const { cities, trips } = picture({ trip: toCairo });
    expect(cities.toSorted()).toEqual(["1 London", "2 Paris", "3 Istanbul", "4 Cairo"]);
    expect(trips).toEqual(["London to Cairo"]);
    const [first] = toCairo.stops;
    const there = {
      ...toCairo,
      stops: [...toCairo.stops, { id: "stop-back", cityId: first?.cityId ?? "Q84" }],
    } as Trip;
    expect(picture({ trip: there }).cities).toContain("1, 5 London");
  });

  it("tells on which days someone will be in each city, as long as the trip is still to come", () => {
    const day = { title: "A day", activities: [{ time: "morning" as const, text: "A walk", place: null }] };
    const [first, second, ...others] = pacific.stops as [Stop, Stop, ...Stop[]];
    const stops = [{ ...first, days: [day, day] }, { ...second, days: [day] }, ...others];
    const daysOf = (trip: Trip) =>
      pictureOf({ ...NOTHING, entries, trips: atlas.trips, trip })
        .marks.map(({ city, days }) => [city.name, days])
        .toSorted();
    expect(daysOf({ ...pacific, stops })).toEqual([
      ...[
        ["Buenos Aires", undefined],
        ["Mexico City", undefined],
        ["Seoul", "Days 1–2"],
        ["Tokyo", "Day 3"],
      ],
    ]);
    expect(daysOf({ ...pacific, stops, status: "completed" }).filter(([, days]) => days)).toEqual([]);
  });

  it("has the other cities as well while someone puts a trip together, even those that the filter leaves out", () => {
    const { cities, trips } = picture({ trip: toCairo, isEditing: true, filter: "wishlist" });
    expect(cities.toSorted()).toEqual(
      ["1 London", "2 Paris", "3 Istanbul", "4 Cairo", "Buenos Aires", "Mexico City", "New York", "Tokyo"].toSorted(),
    );
    expect(trips).toEqual(["London to Cairo"]);
  });

  it("always has the chosen city, also in the middle of a replay, or when it is not in the atlas", () => {
    const { source: _, addedAt: __, ...kyoto } = aCity();
    const city = entryOf(kyoto, atlas);
    expect(picture({ view: "trips", city }).cities).toContain("Kyoto");
    const past = years.slice(0, 1);
    expect(picture({ view: "timeline", city, past }).cities).toEqual([
      ...["Cairo", "Cape Town", "Istanbul", "London", "New York", "Paris", "Sydney", "Kyoto"],
    ]);
  });
});

describe("the scenes of a year", () => {
  const scenes = (year: number) =>
    scenesOf(years.find((candidate) => candidate.year === year) ?? { year, cities: [], events: [] });
  const citiesOf = ({ aim }: ReturnType<typeof scenes>[number]) =>
    aim && "cities" in aim ? aim.cities.map(({ name }) => name) : null;

  it("show together what lies on the same side of the globe", () => {
    expect(scenes(2024).map(citiesOf)).toEqual([["New York", "London", "Paris", "Istanbul", "Cairo"]]);
    expect(scenes(2024)[0]?.aim).toMatchObject({ trips: [toCairo.id], isFar: true });
  });

  it("are several when the cities lie too far apart, in the order in which someone was there", () => {
    const cityOf = (name: string) => CURATED_CITIES.filter((city) => city.name === name);
    const events = ["New York", "London", "Sydney", "Tokyo"].map((name, i) => ({
      ...{ start: `2025-0${i + 1}`, cities: cityOf(name), trip: null },
    }));
    const found = scenesOf({ year: 2025, cities: events.flatMap(({ cities }) => cities), events });
    expect(found.map(citiesOf)).toEqual([
      ["New York", "London"],
      ["Sydney", "Tokyo"],
    ]);
  });

  it("last longer when a plane has to draw a long line", () => {
    const event = {
      start: "2027-04",
      trip: pacific,
      cities: entries.filter(({ stops }) => stops.some(({ trip }) => trip === pacific)).map(({ city }) => city),
    };
    const [scene] = scenesOf({ year: 2027, cities: event.cities, events: [event] });
    expect(scene?.time).toBeGreaterThan((scenes(2018)[0]?.time ?? 0) + 3000);
  });

  it("exist even for a year of which no city is known", () => {
    const event = { start: "2020", trip: toCairo, cities: [] };
    expect(scenesOf({ year: 2020, cities: [], events: [event] })).toMatchObject([{ year: 2020, aim: null }]);
  });
});
