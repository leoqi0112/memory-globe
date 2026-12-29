import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import { SAMPLE_ATLAS } from "@/data/samples";
import type { CityId } from "@/domain/ids";
import { type Leg, pathBetween, routesOf, vectorOf } from "@/features/globe/routes";
import { aTrip } from "./records";

type Path = Pick<Leg, "start" | "ahead" | "left" | "angle" | "bow">;

/** Where a path has led to at its end, without its rise and its bow. */
const endOf = ({ start, ahead, angle }: Path) =>
  start.map((value, i) => Math.cos(angle) * value + Math.sin(angle) * (ahead[i] as number));

const path = (from: { lng: number; lat: number }, to: { lng: number; lat: number }): Path => {
  const found = pathBetween(from, to);
  if (!found) throw new Error("there is no path");
  return found;
};

const expectNearly = (vector: number[], expected: number[]) => {
  for (const [i, value] of expected.entries()) expect(vector[i]).toBeCloseTo(value, 6);
};

const through = (...cities: CityId[]) =>
  aTrip({ stops: cities.map((cityId, i) => ({ id: `stop-${i}`, cityId }) as const) });

const [PARIS, LONDON, ISTANBUL, CAIRO, NOWHERE] = ["Q90", "Q84", "Q406", "Q85", "Q404"] as const;

describe("the path from one place to another", () => {
  const cairo = { lng: 31.2357, lat: 30.0444 };
  const equator = { lng: 0, lat: 0 };

  it.each([
    ["across the date line", { lng: 139.69, lat: 35.69 }, { lng: -99.13, lat: 19.43 }, 101.7],
    ["over the North Pole", { lng: 0, lat: 60 }, { lng: 180, lat: 60 }, 60],
    ["to the South Pole", { lng: 18.42, lat: -33.93 }, { lng: 0, lat: -90 }, 56.07],
    ["to the next town", { lng: 2.3522, lat: 48.8566 }, { lng: 2.1204, lat: 48.8049 }, 0.161],
  ])("takes the short way %s", (_, from, to, degrees) => {
    const found = path(from, to);
    expectNearly(endOf(found), vectorOf(to));
    expect((found.angle * 180) / Math.PI).toBeCloseTo(degrees, 1);
  });

  it("bows to the left, so that the way back lies beside the way there", () => {
    const [there, back] = [path(equator, { lng: 50, lat: 0 }), path({ lng: 50, lat: 0 }, equator)];
    // Going east, north is on the left. Coming back, south is.
    expectNearly(there.left, vectorOf({ lng: 0, lat: 90 }));
    expectNearly(back.left, vectorOf({ lng: 0, lat: -90 }));
    expect(there.bow).toBeGreaterThan(0);
    expect(back.bow).toBeCloseTo(there.bow);
  });

  it("finds one even to the place exactly opposite, where every direction is as short", () => {
    for (const from of [cairo, equator, { lng: 0, lat: 90 }]) {
      const opposite = { lng: from.lng - 180, lat: -from.lat };
      const found = path(from, opposite);
      expect(found.angle).toBeCloseTo(Math.PI);
      expect(Math.hypot(...found.ahead)).toBeCloseTo(1);
      // Neither into the ground nor up into the air.
      expect(found.ahead.reduce((sum, value, i) => sum + value * (found.start[i] as number), 0)).toBeCloseTo(0);
      expectNearly(endOf(found), vectorOf(opposite));
    }
  });

  it("is none between a place and itself", () => {
    expect(pathBetween(cairo, cairo)).toBeNull();
    expect(pathBetween({ lng: 180, lat: 10 }, { lng: -180, lat: 10 })).toBeNull();
  });
});

describe("the routes of trips", () => {
  const waysOf = (...cities: CityId[]) =>
    routesOf([through(...cities)], CURATED_CITIES).map(({ legs }) => legs.map(({ from, to }) => [from, to]));

  it("lead from stop to stop, and tell the trips that were made from the planned ones", () => {
    const routes = routesOf(SAMPLE_ATLAS.trips, CURATED_CITIES);
    expect(routes.map(({ isPlanned, legs }) => [isPlanned, legs.length])).toEqual([
      [false, 3],
      [true, 3],
    ]);
    expect(waysOf(LONDON, PARIS, ISTANBUL)).toEqual([
      [
        [LONDON, PARIS],
        [PARIS, ISTANBUL],
      ],
    ]);
  });

  it("have a gap where a city is unknown, and no leg for staying", () => {
    expect(waysOf(LONDON, PARIS, NOWHERE, ISTANBUL, ISTANBUL, CAIRO)).toEqual([
      [
        [LONDON, PARIS],
        [ISTANBUL, CAIRO],
      ],
    ]);
  });

  it("do not exist for a trip that leads nowhere", () => {
    for (const stops of [[], [PARIS], [PARIS, PARIS], [PARIS, NOWHERE, LONDON]]) expect(waysOf(...stops)).toEqual([]);
  });

  it("take a wider arc each time someone goes the same way again, but not for the way back", () => {
    const trips = [through(PARIS, ISTANBUL, PARIS, ISTANBUL), through(PARIS, ISTANBUL)];
    const [first, back, second, third] = routesOf(trips, CURATED_CITIES).flatMap(({ legs }) =>
      legs.map(({ bow }) => bow),
    ) as [number, number, number, number];
    expect(back).toBeCloseTo(first);
    expect(second).toBeGreaterThan(first * 1.3);
    expect(third).toBeGreaterThan(second * 1.3);
  });
});
