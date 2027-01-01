import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import { SAMPLE_ATLAS } from "@/data/samples";
import { type Atlas, buildIndex } from "@/domain/atlas";
import { timelineOf } from "@/domain/timeline";
import { aTrip, aVisit, EMPTY } from "./records";

const timeline = (change: Partial<Atlas>) => {
  const atlas = { ...EMPTY, ...change };
  const { years, undated } = timelineOf(buildIndex(CURATED_CITIES, atlas), atlas.trips);
  return {
    undated: undated.map(({ name }) => name),
    years: years.map(({ year, cities, events }) => ({
      year,
      cities: cities.map(({ name }) => name),
      events: events.map(({ trip, cities: [first] }) => trip?.name ?? first?.name),
    })),
  };
};

const [LONDON, PARIS, ISTANBUL, NEW_YORK] = ["Q84", "Q90", "Q406", "Q60"] as const;

describe("the timeline", () => {
  it("tells the sample travels year by year, and names the city that has no year", () => {
    expect(timeline(SAMPLE_ATLAS)).toEqual({
      years: [
        { year: 2018, cities: ["New York"], events: ["New York"] },
        { year: 2022, cities: ["Cape Town"], events: ["Cape Town"] },
        // That stay lasted over New Year.
        { year: 2023, cities: ["New York"], events: ["New York"] },
        {
          year: 2024,
          cities: ["New York", "London", "Paris", "Istanbul", "Cairo"],
          events: ["New York", "London to Cairo"],
        },
      ],
      undated: ["Sydney"],
    });
  });

  it("is empty without a visit or a trip that was made", () => {
    expect(timeline({ trips: [aTrip({ start: "2027" })] })).toEqual({ years: [], undated: [] });
  });

  it("shows a long stay in every one of its years", () => {
    const { years } = timeline({ visits: [aVisit({ start: "2015-09", end: "2018" })] });
    expect(years.map(({ year, cities }) => [year, ...cities])).toEqual(
      [2015, 2016, 2017, 2018].map((year) => [year, "Paris"]),
    );
  });

  it("puts what happened in a year in order, and names each city once", () => {
    const { years } = timeline({
      visits: [
        aVisit({ id: "visit-1", cityId: PARIS, start: "2024-11" }),
        aVisit({ id: "visit-2", cityId: LONDON, start: "2024-02-03" }),
        aVisit({ id: "visit-3", cityId: PARIS, start: "2024-01" }),
      ],
    });
    expect(years).toEqual([{ year: 2024, cities: ["Paris", "London"], events: ["Paris", "London", "Paris"] }]);
  });

  it("knows the cities of a trip in the order of its stops when only the trip has a date", () => {
    const trip = aTrip({
      status: "completed",
      start: "2021-06",
      stops: [
        { id: "stop-1", cityId: PARIS, days: [] },
        { id: "stop-2", cityId: ISTANBUL, days: [] },
        { id: "stop-3", cityId: LONDON, days: [] },
      ],
    });
    expect(timeline({ trips: [trip] }).years).toEqual([
      { year: 2021, cities: ["Paris", "Istanbul", "London"], events: ["Two weeks north"] },
    ]);
  });

  it("finds the time of a trip without a date in its visits", () => {
    const trip = aTrip({ status: "completed" });
    const visits = [aVisit({ stopId: "stop-2", start: "2020-12-30", end: "2021-01-02" })];
    const { years, undated } = timeline({ trips: [trip], visits });
    expect(years.map(({ year, cities, events }) => [year, cities, events])).toEqual([
      [2020, ["Paris"], ["Two weeks north"]],
      [2021, ["Paris"], ["Two weeks north"]],
    ]);
    // Nobody knows when on the trip that was.
    expect(undated).toEqual(["London"]);
  });

  it("does not miss a city that has a year, even if another visit there has none", () => {
    const visits = [aVisit({ id: "visit-1", start: "2020" }), aVisit({ id: "visit-2" })];
    expect(timeline({ visits }).undated).toEqual([]);
  });

  it("leaves a visit that was at another time than its trip in its own year", () => {
    const trip = aTrip({ status: "completed", start: "2024", stops: [{ id: "stop-1", cityId: NEW_YORK, days: [] }] });
    const visits = [aVisit({ cityId: NEW_YORK, stopId: "stop-1", start: "2019" })];
    expect(timeline({ trips: [trip], visits }).years).toEqual([
      { year: 2019, cities: ["New York"], events: ["New York"] },
      { year: 2024, cities: [], events: ["Two weeks north"] },
    ]);
  });
});
