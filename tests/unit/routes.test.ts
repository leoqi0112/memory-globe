import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import { SAMPLE_ATLAS } from "@/data/samples";
import type { CityId } from "@/domain/ids";
import { besidePlane, type Leg, pathBetween, pointOn, routesOf } from "@/features/globe/routes";
import { dot, placeOf, SIGHT, vectorOf } from "@/features/globe/sphere";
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

  it("rises above the globe and bows to the left, but begins and ends on the ground", () => {
    const leg = { from: "Q1", to: "Q2", ...pathBetween(equator, { lng: 60, lat: 0 }) } as Leg;
    expectNearly(pointOn(leg, 0), vectorOf(equator));
    expectNearly(pointOn(leg, 1), vectorOf({ lng: 60, lat: 0 }));
    const [middle, flat] = [pointOn(leg, 0.5), pointOn(leg, 0.5, 0)];
    expect(Math.hypot(...middle)).toBeCloseTo(1 + leg.rise);
    expect(Math.hypot(...flat)).toBeCloseTo(1);
    // North of the equator, which is the left on the way east.
    expect(middle[1]).toBeGreaterThan(0.05);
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

describe("the camera that goes along with a plane", () => {
  const places = {
    sanFrancisco: { lng: -122.42, lat: 37.77 },
    dubai: { lng: 55.27, lat: 25.2 },
    tokyo: { lng: 139.69, lat: 35.69 },
    mexicoCity: { lng: -99.13, lat: 19.43 },
    reykjavik: { lng: -21.94, lat: 64.15 },
  };
  const leg = (from: keyof typeof places, to: keyof typeof places) => path(places[from], places[to]) as Leg;
  const steps = Array.from({ length: 101 }, (_, i) => i / 100);
  /** How far it is from one longitude to another, in degrees. */
  const between = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

  it("is above the stops when the plane is there, even far in the north", () => {
    for (const [from, to] of [
      ["tokyo", "mexicoCity"],
      ["reykjavik", "tokyo"],
    ] as const)
      for (const [along, stop] of [
        [0, places[from]],
        [1, places[to]],
      ] as const) {
        const { lng, lat } = besidePlane(leg(from, to), along);
        expect(between(lng, stop.lng)).toBeLessThan(0.001);
        expect(lat).toBeCloseTo(stop.lat, 3);
      }
  });

  it("turns evenly where the plane passes a pole, and still sees it", () => {
    const overPole = leg("sanFrancisco", "dubai");
    const plane = steps.map((along) => placeOf(pointOn(overPole, along)));
    expect(Math.max(...plane.map(({ lat }) => lat))).toBeGreaterThan(85);
    const camera = steps.map((along) => besidePlane(overPole, along));
    const turns = (at: typeof camera) => at.slice(1).map(({ lng }, i) => between(lng, at[i]?.lng ?? 0));
    expect(Math.max(...turns(plane))).toBeGreaterThan(15);
    expect(Math.max(...turns(camera))).toBeLessThan(2);
    for (const [i, at] of camera.entries())
      expect(dot(vectorOf(at), vectorOf(plane[i] ?? at))).toBeGreaterThan(Math.cos(SIGHT));
  });

  it("does not take the long way round at the date line", () => {
    const { lng } = besidePlane(leg("tokyo", "mexicoCity"), 0.5);
    expect(between(lng, -160)).toBeLessThan(1);
  });
});
