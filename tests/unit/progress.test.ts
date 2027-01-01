import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import places from "@/data/places.json";
import { SAMPLE_ATLAS } from "@/data/samples";
import { type Atlas, buildIndex } from "@/domain/atlas";
import { distanceBetween } from "@/domain/city";
import { continentOf } from "@/domain/continents";
import { gainedSince, POINTS, progressOf, startOf, worthOf } from "@/domain/progress";
import { aCity, aTrip, aVisit, aWish, EMPTY } from "./records";

const progress = (change: Partial<Atlas>) => {
  const atlas = { ...EMPTY, ...change };
  return progressOf(buildIndex(CURATED_CITIES, atlas), atlas.trips);
};
const starsOf = (change: Partial<Atlas>) =>
  Object.fromEntries(progress(change).badges.flatMap(({ id, stars }) => (stars ? [[id, stars]] : [])));
const city = (name: string) => CURATED_CITIES.find((candidate) => candidate.name === name) ?? aCity();
const TOKYO = city("Tokyo");

describe("the points", () => {
  it("are none for an empty atlas", () => {
    expect(progress({})).toMatchObject({ points: 0, level: 1, title: "Newcomer", since: 0, needed: 200, rewards: [] });
  });

  it("come from every city, country and continent, but only once from each", () => {
    const visits = (["Q90", "Q90", "Q84"] as const).map((cityId, i) =>
      aVisit({ id: `visit-${i}`, cityId, rating: null, note: "" }),
    );
    const { rewards } = progress({ visits: visits.map((visit) => ({ ...visit, start: null })) });
    expect(rewards.map(({ kind, name }) => `${kind}: ${name}`)).toEqual([
      ...["city: London", "city: Paris", "country: United Kingdom", "country: France", "continent: Europe"],
      // For two visits to the same city.
      "star: Regular",
    ]);
  });

  it("come from a completed trip, and from the cities on it", () => {
    const made = progress({ trips: [aTrip({ status: "completed" })] });
    expect(made.rewards.map(({ kind }) => kind)).toEqual(expect.arrayContaining(["city", "city", "trip"]));
    expect(progress({ trips: [aTrip()] }).rewards.map(({ name }) => name)).toEqual(["Trip Planner"]);
    // One that leads nowhere is not worth anything.
    expect(progress({ trips: [aTrip({ status: "completed", stops: [] })] }).points).toBe(0);
  });

  it("add up to a level", () => {
    const { points, level, title, since, needed, rewards } = progress(SAMPLE_ATLAS);
    expect(points).toBe(rewards.reduce((sum, { kind }) => sum + POINTS[kind], 0));
    expect({ points, level, title, since, needed }).toEqual({
      ...{ points: 2300, level: 6, title: "Navigator" },
      ...{ since: 300, needed: 700 },
    });
  });

  it("tell what is new", () => {
    const before = progress(SAMPLE_ATLAS);
    const now = progress({
      ...SAMPLE_ATLAS,
      visits: [...SAMPLE_ATLAS.visits, aVisit({ cityId: TOKYO.id, start: null, rating: null, note: "" })],
    });
    expect(gainedSince(before, now).map(({ kind, name }) => `${kind}: ${name}`)).toEqual([
      "city: Tokyo",
      "country: Japan",
    ]);
    expect(gainedSince(now, before)).toEqual([]);
    expect(now.points - before.points).toBe(worthOf(TOKYO, before));
  });

  it("are more for a city that is far from all others", () => {
    const samples = progress(SAMPLE_ATLAS);
    expect(worthOf(city("Buenos Aires"), samples)).toBe(250);
    expect(worthOf(TOKYO, samples)).toBe(150);
    expect(worthOf({ ...aCity(), countryCode: "FR" }, samples)).toBe(100);
    expect(worthOf({ ...aCity(), countryCode: null }, samples)).toBe(100);
    expect(worthOf(city("Paris"), samples)).toBe(0);
  });
});

it("asks 100 points more for each level than for the one before", () => {
  expect([1, 2, 3, 4, 5, 6].map(startOf)).toEqual([0, 200, 500, 900, 1400, 2000]);
});

it("calls everyone from level ten a legend", () => {
  const visits = Array.from({ length: 80 }, (_, i) => aVisit({ id: `visit-${i}`, cityId: `Q${1000 + i}` }));
  const cities = visits.map(({ cityId }) => aCity({ id: cityId, name: cityId }));
  const { level, title } = progress({ visits, cities });
  expect(level).toBeGreaterThan(10);
  expect(title).toBe("Legend");
});

describe("the badges", () => {
  it("are all there from the start, and none has a star", () => {
    const { badges } = progress({});
    expect(badges).toHaveLength(12);
    expect(badges.every(({ stars, count }) => stars === 0 && count === 0)).toBe(true);
    expect(badges[0]).toEqual({
      ...{ id: "cities", name: "City Hopper", unit: "cities visited", count: 0, stars: 0, goal: 3 },
    });
  });

  it("have the stars that the samples have earned", () => {
    expect(starsOf(SAMPLE_ATLAS)).toEqual({
      ...{ cities: 1, countries: 1, continents: 2, trips: 1, years: 1 },
      ...{ notes: 2, ratings: 2, returns: 1, south: 1, wishes: 1, plans: 1 },
    });
  });

  it("count the way from stop to stop on completed trips", () => {
    const distance = progress(SAMPLE_ATLAS).badges.find(({ id }) => id === "distance");
    // London to Paris 344 km, Paris to Istanbul 2256 km, Istanbul to Cairo 1234 km.
    expect(distance?.count).toBeGreaterThan(3800);
    expect(distance?.count).toBeLessThan(3870);
    expect(distance).toMatchObject({ stars: 0, goal: 5000, unit: "km" });
  });

  it("stay at the last goal when all stars are there", () => {
    const wishes = Array.from({ length: 20 }, (_, i) => aWish({ cityId: `Q${1000 + i}` }));
    const cities = wishes.map(({ cityId }) => aCity({ id: cityId }));
    const badge = progress({ wishes, cities }).badges.find(({ id }) => id === "wishes");
    expect(badge).toMatchObject({ count: 20, stars: 3, goal: 15 });
  });

  it("say one trip, but three trips", () => {
    const unitOf = (change: Partial<Atlas>) => progress(change).badges.find(({ id }) => id === "trips")?.unit;
    // For "0 of 1 trip completed", and then "1 of 3 trips completed".
    expect(unitOf({})).toBe("trip completed");
    expect(unitOf({ trips: [aTrip({ status: "completed" })] })).toBe("trips completed");
  });
});

describe("the continents", () => {
  it("are known for every country in the list of places", () => {
    const codes = Object.keys(places.countries);
    expect(codes.length).toBeGreaterThan(200);
    expect(codes.filter((code) => continentOf(code) === null)).toEqual([]);
  });

  it("are unknown for a place without a country", () => {
    expect(continentOf(null)).toBeNull();
    expect(continentOf("")).toBeNull();
  });

  it("are the six on which people live, for the curated cities", () => {
    const continents = new Set(CURATED_CITIES.map(({ countryCode }) => continentOf(countryCode)));
    expect([...continents].toSorted()).toEqual([
      ...["Africa", "Asia", "Europe", "North America", "Oceania", "South America"],
    ]);
  });
});

it("measures the way around the globe", () => {
  expect(distanceBetween(city("London"), city("Paris"))).toBeCloseTo(343, -1);
  expect(distanceBetween({ lat: 0, lng: 0 }, { lat: 0, lng: 180 })).toBeCloseTo(Math.PI * 6371);
  expect(distanceBetween(TOKYO, TOKYO)).toBe(0);
});
