import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import type { CityId } from "@/domain/ids";
import type { Trip } from "@/domain/trip";
import {
  advance,
  drawnOf,
  isMoving,
  land,
  type Plane,
  planesFor,
  sightOf,
  takeOff,
  timeToDraw,
  visit,
} from "@/features/globe/planes";
import { type Route, routesOf } from "@/features/globe/routes";
import { aCity, aTrip } from "./records";

const [LONDON, PARIS, ISTANBUL, CAIRO, TOKYO] = ["Q84", "Q90", "Q406", "Q85", "Q1490"] as const;
/** The longest of its three legs is the middle one. */
const LONDON_TO_CAIRO = routeThrough([LONDON, PARIS, ISTANBUL, CAIRO]);
const FRAME = 16;

function routeThrough(cities: CityId[], known = CURATED_CITIES, trip: Partial<Trip> = {}): Route {
  const stops = cities.map((cityId, i) => ({ id: `stop-${i}`, cityId }) as const);
  const [route] = routesOf([aTrip({ stops, ...trip })], known);
  if (!route) throw new Error("the trip leads nowhere");
  return route;
}

const newPlane = (route: Route, now: number) => planesFor([route], [], now)[0] as Plane;

/** Lets time pass picture by picture, and notes on which legs the plane is seen flying. Ends early when it rests. */
function watch(plane: Plane, from: number, until: number, isTurning = false) {
  const legs: number[] = [];
  let now = from;
  for (; now < until && (isTurning || isMoving(plane, now)); now += FRAME) {
    advance(plane, now, isTurning);
    const sight = sightOf(plane, now);
    if (plane.isFlying && sight && legs.at(-1) !== sight.leg) legs.push(sight.leg);
  }
  return { legs, now };
}

const lines = (plane: Plane, now: number) => plane.route.legs.map((_, i) => drawnOf(plane, i, now));

const AT_REST = { leg: 1, along: 0.5, size: 1 };

describe("the plane of a route", () => {
  it("draws the line from stop to stop the first time it flies", () => {
    const plane = newPlane(LONDON_TO_CAIRO, 500);
    expect(sightOf(plane, 499)).toBeNull();
    expect(lines(plane, 499)).toEqual([0, 0, 0]);

    let before = [0, 0, 0];
    for (let now = 500; plane.isFlying; now += FRAME) {
      advance(plane, now, false);
      const [drawn, sight] = [lines(plane, now), sightOf(plane, now)];
      // The line never shrinks, and it ends where the plane is.
      for (const [i, share] of drawn.entries()) expect(share).toBeGreaterThanOrEqual(before[i] as number);
      if (plane.isFlying) {
        expect(drawn[plane.leg]).toBe(sight?.along);
        expect(drawn.slice(plane.leg + 1).every((share) => share === 0)).toBe(true);
      }
      before = drawn;
    }
    expect(before).toEqual([1, 1, 1]);
  });

  it("then comes to rest in the middle of the longest leg, and nothing moves any more", () => {
    const plane = newPlane(LONDON_TO_CAIRO, 0);
    const { legs, now } = watch(plane, 0, 60_000);
    expect(legs).toEqual([0, 1, 2]);
    expect(now).toBeLessThan(5000);
    expect(isMoving(plane, now)).toBe(false);
    expect(sightOf(plane, now)).toEqual(AT_REST);
  });

  it("does not take much longer for sixty stops than for four", () => {
    const cities = Array.from({ length: 60 }, (_, i) =>
      aCity({ id: `Q${9000 + i}`, lat: (i * 37) % 80, lng: ((i * 71) % 360) - 180 }),
    );
    const route = routeThrough(
      cities.map(({ id }) => id),
      cities,
    );
    expect(route.legs).toHaveLength(59);
    const plane = newPlane(route, 0);
    const { legs, now } = watch(plane, 0, 60_000);
    expect(legs).toHaveLength(59);
    expect(now).toBeLessThan(7500);
  });

  it("flies again and again while the globe turns, and afterwards only to the end of its leg", () => {
    const plane = newPlane(LONDON_TO_CAIRO, 0);
    const { legs, now } = watch(plane, 0, 20_000, true);
    expect(legs.slice(0, 7)).toEqual([0, 1, 2, 0, 1, 2, 0]);
    expect(lines(plane, now)).toEqual([1, 1, 1]);
    const after = watch(plane, now, 60_000);
    expect(after.legs.length).toBeLessThanOrEqual(1);
    expect(sightOf(plane, after.now)).toEqual(AT_REST);
  });

  it.each([
    ["the first stop", LONDON, [0]],
    ["a stop on the way", ISTANBUL, [1, 2]],
    ["the last stop", CAIRO, [2]],
  ])("comes to %s from the one before and goes on to the next", (_, city, expected) => {
    const plane = newPlane(LONDON_TO_CAIRO, 0);
    land(plane);
    visit(plane, city, 1000);
    expect(sightOf(plane, 999)).toBeNull();
    expect(lines(plane, 999)).toEqual([1, 1, 1]);
    const { legs, now } = watch(plane, 0, 60_000);
    expect(legs).toEqual(expected);
    expect(sightOf(plane, now)).toEqual(AT_REST);
  });

  it("does not care about a city that is not on its route", () => {
    const plane = newPlane(LONDON_TO_CAIRO, 0);
    watch(plane, 0, 60_000);
    const before = { ...plane };
    visit(plane, TOKYO, 70_000);
    expect(plane).toEqual(before);
  });

  it("carries on when there are others", () => {
    const [plane] = planesFor([LONDON_TO_CAIRO], [], 0) as [Plane];
    watch(plane, 0, 1500);
    const toTokyo = routeThrough([LONDON, PARIS, ISTANBUL, CAIRO, TOKYO], CURATED_CITIES, { id: "trip-2" });
    // The same route, but read again from where it is stored.
    const same = structuredClone(LONDON_TO_CAIRO);
    const [other, kept] = planesFor([toTokyo, same], [plane], 9000);
    expect(kept).toBe(plane);
    expect(other).toMatchObject({ route: toTokyo, leg: 0, since: 9000, isDrawing: true });
  });

  it.each([
    ["only what is new when a stop is added", [LONDON, PARIS, ISTANBUL, CAIRO, TOKYO], {}, [3], [1, 1, 1, 0]],
    ["from where the order changes", [LONDON, PARIS, CAIRO, ISTANBUL], {}, [1, 2], [1, 0, 0]],
    [
      "all of it when the trip is completed",
      [LONDON, PARIS, ISTANBUL, CAIRO],
      { status: "completed" },
      [0, 1, 2],
      [0, 0, 0],
    ],
    ["nothing when the last stop is taken away", [LONDON, PARIS, ISTANBUL], {}, [], [1, 1]],
  ] as const)("draws %s", (_, cities, change, expected, atFirst) => {
    const [before] = planesFor([LONDON_TO_CAIRO], [], 0) as [Plane];
    watch(before, 0, 60_000);
    const [plane] = planesFor([routeThrough([...cities], CURATED_CITIES, change)], [before], 90_000) as [Plane];
    expect(lines(plane, 90_000)).toEqual(atFirst);
    const { legs, now } = watch(plane, 90_000, 150_000);
    expect(legs).toEqual(expected);
    expect(lines(plane, now)).toEqual(atFirst.map(() => 1));
    expect(sightOf(plane, now)).toMatchObject({ along: 0.5, size: 1 });
  });

  it("draws the whole line again when someone wants to see the trip, in the time that it tells", () => {
    const plane = newPlane(LONDON_TO_CAIRO, 0);
    watch(plane, 0, 60_000);
    takeOff(plane, 90_000);
    expect(lines(plane, 90_000)).toEqual([0, 0, 0]);
    let now = 90_000;
    for (; plane.isDrawing; now += FRAME) advance(plane, now, false);
    expect(Math.abs(now - 90_000 - timeToDraw(LONDON_TO_CAIRO))).toBeLessThan(5 * FRAME);
  });

  it("goes on where it was when nobody has looked for an hour", () => {
    const plane = newPlane(LONDON_TO_CAIRO, 0);
    advance(plane, 100, false);
    const later = 3_600_000;
    advance(plane, later, false);
    expect([plane.leg, sightOf(plane, later)?.along]).toEqual([1, 0]);
  });

  it("is there at once, with its whole line, for whoever wants less movement", () => {
    const plane = newPlane(LONDON_TO_CAIRO, 500);
    land(plane);
    expect(lines(plane, 0)).toEqual([1, 1, 1]);
    expect(sightOf(plane, 0)).toEqual(AT_REST);
    expect(isMoving(plane, 0)).toBe(false);
  });
});
