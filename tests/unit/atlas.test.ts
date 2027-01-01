import { describe, expect, it, test } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import { SAMPLE_ATLAS } from "@/data/samples";
import {
  type Atlas,
  buildIndex,
  countWithoutCity,
  entryOf,
  type Filter,
  isUnused,
  passes,
  shareOfSamples,
  tripsShown,
  Wish,
} from "@/domain/atlas";
import { City, formatCoordinates } from "@/domain/city";
import { CityId, newId, VisitId } from "@/domain/ids";
import { findStop, type Stop, Trip } from "@/domain/trip";
import { Visit } from "@/domain/visit";
import { aCity, aTrip, aVisit, aWish, EMPTY } from "./records";

const entry = (atlas: Atlas, id: CityId) => {
  const found = buildIndex(CURATED_CITIES, atlas).find(({ city }) => city.id === id);
  if (!found) throw new Error(`${id} is not in the index`);
  return found;
};

describe("ids", () => {
  it("creates ids that its own schema accepts", () => {
    expect(VisitId.safeParse(newId("visit")).success).toBe(true);
    expect(CityId.safeParse(newId("user")).success).toBe(true);
    expect(newId("visit")).not.toBe(newId("visit"));
  });

  it.each(["", "Q", "Q0", "1490", "q1490", "Q1490 ", "Q1490\n", "user-", "visit-1"])("rejects %j as a city", (id) => {
    expect(CityId.safeParse(id).success).toBe(false);
  });
});

describe("the index", () => {
  it("lists every curated city alphabetically, even with nothing recorded", () => {
    const index = buildIndex(CURATED_CITIES.toReversed(), EMPTY);
    expect(index.map(({ city }) => city.name)).toEqual([
      "Buenos Aires",
      "Cairo",
      "Cape Town",
      "Istanbul",
      "London",
      "Mexico City",
      "Mumbai",
      "New York",
      "Paris",
      "Seoul",
      "Sydney",
      "Tokyo",
    ]);
    expect(index.every(({ visits, wished, latestYear }) => !visits.length && !wished && latestYear === null)).toBe(
      true,
    );
  });

  it("includes added cities and ignores accents when sorting", () => {
    const names = buildIndex(CURATED_CITIES, {
      ...EMPTY,
      cities: [aCity({ id: "Q90001", name: "Évora" }), aCity({ id: "Q90002", name: "Zürich" })],
    }).map(({ city }) => city.name);
    expect(names.slice(3, 5)).toEqual(["Évora", "Istanbul"]);
    expect(names.at(-1)).toBe("Zürich");
  });

  it("sorts places with the same name by region and country", () => {
    const cities = [
      aCity({ id: "Q90001", name: "Portland", region: "Oregon", country: "United States" }),
      aCity({ id: "Q90002", name: "Portland", region: null, country: "Australia" }),
      aCity({ id: "Q90003", name: "Portland", region: "Maine", country: "United States" }),
    ];
    const ids = (atlas: Atlas) => buildIndex([], atlas).map(({ city }) => city.id);
    expect(ids({ ...EMPTY, cities })).toEqual(["Q90002", "Q90003", "Q90001"]);
    expect(ids({ ...EMPTY, cities: cities.toReversed() })).toEqual(["Q90002", "Q90003", "Q90001"]);
  });

  it("prefers the curated record when someone added the same city earlier", () => {
    const index = buildIndex(CURATED_CITIES, { ...EMPTY, cities: [aCity({ id: "Q90", name: "Old Paris" })] });
    expect(index.filter(({ city }) => city.id === "Q90").map(({ city }) => city.name)).toEqual(["Paris"]);
  });

  it("puts the latest visit first and undated visits last", () => {
    const { visits, latestYear } = entry(
      {
        ...EMPTY,
        visits: [
          aVisit({ id: "visit-undated", start: null }),
          aVisit({ id: "visit-2019", start: "2019" }),
          aVisit({ id: "visit-2024-01-01", start: "2024-01-01" }),
          aVisit({ id: "visit-2023-12", start: "2023-12" }),
        ],
      },
      "Q90",
    );
    expect(visits.map(({ id }) => id)).toEqual(["visit-2024-01-01", "visit-2023-12", "visit-2019", "visit-undated"]);
    expect(latestYear).toBe(2024);
  });

  it("counts an undated visit as visited without inventing a year", () => {
    const { visits, latestYear } = entry({ ...EMPTY, visits: [aVisit({ start: null })] }, "Q90");
    expect(visits).toHaveLength(1);
    expect(latestYear).toBeNull();
  });

  it("keeps visited and wished apart, so a city can be both", () => {
    const { visits, wished } = entry(SAMPLE_ATLAS, "Q60");
    expect(visits).toHaveLength(2);
    expect(wished).toBe(true);
  });

  it("dates a stay over New Year by the year it ended", () => {
    const visits = [aVisit({ start: "2023-12-29", end: "2024-01-03" })];
    expect(entry({ ...EMPTY, visits }, "Q90").latestYear).toBe(2024);
  });

  it("counts visits, wishes and stops that have no city to appear under", () => {
    const atlas = {
      ...EMPTY,
      visits: [aVisit(), aVisit({ id: "visit-2", cityId: "Q404" })],
      wishes: [aWish({ cityId: "Q404" }), aWish({ cityId: "Q90" })],
      trips: [aTrip(), aTrip({ id: "trip-2", stops: [{ id: "stop-9", cityId: "Q404", days: [] }] })],
    };
    expect(countWithoutCity(atlas, buildIndex(CURATED_CITIES, atlas))).toBe(3);
  });

  it("lists a city twice for a trip that passes through it twice", () => {
    const trip = aTrip({
      stops: [
        { id: "stop-1", cityId: "Q90", days: [] },
        { id: "stop-2", cityId: "Q84", days: [] },
        { id: "stop-3", cityId: "Q90", days: [] },
      ],
    });
    expect(entry({ ...EMPTY, trips: [trip] }, "Q90").stops.map(({ position }) => position)).toEqual([1, 3]);
  });

  it("knows where planned trips lead, and in which year the first of them starts", () => {
    const planFor = (...trips: Partial<Trip>[]) => {
      const { planned, plannedYear } = entry({ ...EMPTY, trips: trips.map((change) => aTrip(change)) }, "Q90");
      return { planned, plannedYear };
    };
    expect(planFor()).toEqual({ planned: false, plannedYear: null });
    expect(planFor({ start: "2024-05", status: "completed" })).toEqual({ planned: false, plannedYear: null });
    expect(planFor({ start: null })).toEqual({ planned: true, plannedYear: null });
    expect(planFor({ start: "2028-01-01" }, { start: "2027" }, { start: null })).toEqual({
      planned: true,
      plannedYear: 2027,
    });
  });
});

describe("a trip that was made", () => {
  const made = (change: Partial<Trip> = {}) =>
    aTrip({ status: "completed", start: "2024-10-04", end: "2024-10-21", ...change });
  const inParis = (visits: Visit[], ...trips: Trip[]) => entry({ ...EMPTY, visits, trips }, "Q90");

  it("counts as a visit to each of its stops, always under the same id", () => {
    const { visits, latestYear } = inParis([], made());
    expect(visits).toHaveLength(1);
    expect(visits[0]).toMatchObject({ id: "visit-stop-2", cityId: "Q90", stopId: "stop-2", start: null, note: "" });
    expect(Visit.safeParse(visits[0]).success).toBe(true);
    // The visit has no date, but the trip has.
    expect(latestYear).toBe(2024);
    expect(inParis([], made())).toEqual(inParis([], made()));
  });

  it("does not count while it is only planned, or for cities that it does not stop at", () => {
    expect(inParis([], made({ status: "planned" })).visits).toEqual([]);
    expect(entry({ ...EMPTY, trips: [made()] }, "Q1490").visits).toEqual([]);
  });

  it("does not count twice where a visit is recorded that belongs to it", () => {
    const own = aVisit({ stopId: "stop-2" });
    expect(inParis([own], made()).visits).toEqual([own]);
  });

  it.each([
    ["was at that time", { start: "2024-10-07", end: "2024-10-11" }, true],
    ["was in that month, as far as anyone remembers", { start: "2024-10", end: null }, true],
    ["began before it did", { start: "2024-09-28", end: "2024-10-05" }, true],
    ["was at another time", { start: "2024-11-01", end: null }, false],
    ["has a note, but no date", { start: null, end: null }, false],
    ["is all but empty", { start: null, end: null, note: " ", rating: null }, true],
    ["belongs to another trip", { start: "2024-10-07", stopId: "stop-9" as const }, false],
  ])("knows whether a visit that %s is the same one", (_, change, isSame) => {
    const other = made({ id: "trip-2", start: null, end: null, stops: [{ id: "stop-9", cityId: "Q90", days: [] }] });
    const visit = aVisit({ note: "Rain", ...change });
    const { visits } = inParis([visit], made(), ...(visit.stopId ? [other] : []));
    expect(visits.map(({ id, stopId }) => [id, stopId])).toEqual(
      isSame
        ? [["visit-1", "stop-2"]]
        : expect.arrayContaining([
            ["visit-1", visit.stopId],
            ["visit-stop-2", "stop-2"],
          ]),
    );
  });

  it("matches the visits to its stops in order when it comes through a city twice", () => {
    const trip = made({
      stops: [
        { id: "stop-1", cityId: "Q90", days: [] },
        { id: "stop-2", cityId: "Q84", days: [] },
        { id: "stop-3", cityId: "Q90", days: [] },
      ],
    });
    const visits = [aVisit({ id: "visit-b", start: "2024-10-20" }), aVisit({ id: "visit-a", start: "2024-10-05" })];
    expect(inParis(visits, trip).visits.map(({ id, stopId }) => [id, stopId])).toEqual([
      ["visit-b", "stop-3"],
      ["visit-a", "stop-1"],
    ]);
  });

  it("puts a visit without a date where the trip was, among the others", () => {
    const visits = [
      aVisit({ id: "visit-later", start: "2025" }),
      aVisit({ id: "visit-earlier", start: "2019" }),
      aVisit({ id: "visit-undated", start: null }),
    ];
    const { visits: sorted, latestYear } = inParis(visits, made());
    expect(sorted.map(({ id }) => id)).toEqual(["visit-later", "visit-stop-2", "visit-earlier", "visit-undated"]);
    expect(latestYear).toBe(2025);
  });
});

describe("a city that is not in the atlas", () => {
  it("gets an entry of its own, with whatever refers to it", () => {
    const kyoto = aCity();
    expect(entryOf(kyoto, SAMPLE_ATLAS)).toMatchObject({ city: kyoto, visits: [], wished: false, stops: [] });
    expect(entryOf(kyoto, { ...EMPTY, wishes: [aWish()] }).wished).toBe(true);
  });

  it("is unused only while there is no visit, no wish and no trip", () => {
    const kyoto = aCity();
    const isFree = (change: Partial<Atlas>) => isUnused(entryOf(kyoto, { ...EMPTY, ...change }));
    expect(isFree({ visits: [aVisit()], wishes: [aWish({ cityId: "Q90" })], trips: [aTrip()] })).toBe(true);
    expect(isFree({ visits: [aVisit({ cityId: kyoto.id })] })).toBe(false);
    expect(isFree({ wishes: [aWish()] })).toBe(false);
    expect(isFree({ trips: [aTrip({ stops: [{ id: "stop-1", cityId: kyoto.id, days: [] }] })] })).toBe(false);
  });
});

describe("a filter", () => {
  const passing = (filter: Filter | null) =>
    buildIndex(CURATED_CITIES, SAMPLE_ATLAS)
      .filter((entry) => passes(entry, filter))
      .map(({ city }) => city.name);

  it("lets one kind of city pass, and a city can be of several kinds", () => {
    expect(passing(null)).toHaveLength(12);
    expect(passing("visited")).toEqual([
      ...["Cairo", "Cape Town", "Istanbul", "London", "New York", "Paris", "Sydney"],
    ]);
    expect(passing("wishlist")).toEqual(["Buenos Aires", "Mexico City", "New York", "Tokyo"]);
    expect(passing("planned")).toEqual(["Buenos Aires", "Mexico City", "Seoul", "Tokyo"]);
  });

  it("shows the trips that belong to those cities", () => {
    expect(tripsShown(null)).toEqual(["completed", "planned"]);
    expect(tripsShown("visited")).toEqual(["completed"]);
    expect(tripsShown("planned")).toEqual(["planned"]);
    expect(tripsShown("wishlist")).toEqual([]);
  });
});

describe("the link from a visit to a trip stop", () => {
  const trip = aTrip({ stops: [{ id: "stop-1", cityId: "Q90", days: [] }] });

  it("resolves to the trip and the position in it", () => {
    expect(findStop(aVisit({ stopId: "stop-1" }), [trip])).toEqual({ trip, position: 1 });
  });

  it("resolves to nothing once the trip is gone or the stop is another city", () => {
    expect(findStop(aVisit({ stopId: "stop-1" }), [])).toBeNull();
    expect(findStop(aVisit({ stopId: "stop-1", cityId: "Q84" }), [trip])).toBeNull();
    expect(findStop(aVisit({ stopId: null }), [trip])).toBeNull();
  });
});

describe("records that break the rules", () => {
  it.each([
    ["an end without a start", { start: null, end: "2024" }],
    ["an end before the start", { start: "2024-10-07", end: "2024-10-04" }],
    ["a rating of 0", { rating: 0 }],
    ["a rating of 6", { rating: 6 }],
    ["half a star", { rating: 3.5 }],
  ])("refuses a visit with %s", (_, change) => {
    expect(Visit.safeParse({ ...aVisit(), ...change }).success).toBe(false);
  });

  it("refuses a trip that ends before it starts, repeats a stop id, or has no name", () => {
    const [stop] = aTrip().stops as [Stop];
    expect(Trip.safeParse(aTrip({ start: "2024-10-07", end: "2024-10-04" })).success).toBe(false);
    expect(Trip.safeParse(aTrip({ stops: [stop, stop] })).success).toBe(false);
    expect(Trip.safeParse(aTrip({ name: "  " })).success).toBe(false);
  });
});

test.each([
  [{ lat: 41.01, lng: 28.9603 }, "41.01° N, 28.96° E"],
  [{ lat: -34.5997, lng: -58.3819 }, "34.60° S, 58.38° W"],
  [{ lat: 0, lng: -0.001 }, "0.00°, 0.00°"],
])("coordinates %j read as %s", (point, expected) => {
  expect(formatCoordinates(point)).toBe(expected);
});

describe("the data that ships with the app", () => {
  it("has 12 valid cities with unique ids", () => {
    expect(CURATED_CITIES.map((city) => City.parse(city))).toHaveLength(12);
    expect(new Set(CURATED_CITIES.map(({ id }) => id)).size).toBe(12);
  });

  it("has valid samples that are all marked as samples", () => {
    const { cities, visits, trips, wishes } = SAMPLE_ATLAS;
    expect(cities).toEqual([]);
    for (const [schema, records] of [
      [Visit, visits],
      [Trip, trips],
      [Wish, wishes],
    ] as const) {
      expect(records.length).toBeGreaterThan(0);
      for (const record of records) expect(schema.parse(record).origin).toBe("sample");
    }
    expect(shareOfSamples(SAMPLE_ATLAS)).toBe("all");
    expect(shareOfSamples({ ...SAMPLE_ATLAS, visits: [...SAMPLE_ATLAS.visits, aVisit()] })).toBe("some");
    expect(shareOfSamples({ ...EMPTY, visits: [aVisit()] })).toBe("none");
    expect(shareOfSamples(EMPTY)).toBe("none");
  });

  it("only refers to curated cities, and links each trip visit to a real stop within the trip's dates", () => {
    const known = new Set(CURATED_CITIES.map(({ id }) => id));
    const { visits, trips, wishes } = SAMPLE_ATLAS;
    const used = [...visits, ...wishes, ...trips.flatMap(({ stops }) => stops)].map(({ cityId }) => cityId);
    expect(used.filter((id) => !known.has(id))).toEqual([]);

    const linked = visits.filter(({ stopId }) => stopId !== null);
    expect(linked).toHaveLength(4);
    for (const visit of linked) {
      const stop = findStop(visit, trips);
      expect(stop?.trip.status).toBe("completed");
      expect((visit.start ?? "") >= (stop?.trip.start ?? "~")).toBe(true);
      expect((visit.end ?? "~") <= (stop?.trip.end ?? "")).toBe(true);
    }
  });
});
