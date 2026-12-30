import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import type { Stop } from "@/domain/trip";
import { type Leg, pointOn, routesOf } from "@/features/globe/routes";
import { type Place, SIGHT, vectorOf } from "@/features/globe/sphere";
import {
  cameraHeight,
  distanceTo,
  facesCamera,
  locate,
  outlineOf,
  radiusForOutline,
  radiusForZoom,
  radiusToFit,
  shadeAt,
  zoomForRadius,
} from "@/features/globe/view";
import { aTrip } from "./records";

describe("the size of the globe", () => {
  it("is the same for the same radius at every latitude, although the zoom is not", () => {
    // At zoom 0 the equator is one tile of 512 pixels long.
    expect(radiusForZoom(0, 0)).toBeCloseTo(512 / (2 * Math.PI));
    expect(zoomForRadius(500, 60)).toBeCloseTo(zoomForRadius(500, 0) - 1);
    for (const lat of [-85, 0, 41]) expect(radiusForZoom(zoomForRadius(500, lat), lat)).toBeCloseTo(500);
  });

  it("looks smaller than it is, because its outline lies behind its middle", () => {
    expect(outlineOf(400, 900)).toBeLessThan(400);
    // Seen from the camera, 1350 pixels in front of the globe, the outline is where the line of sight touches it.
    const angle = Math.asin(400 / (400 + 1350));
    expect(outlineOf(400, 900)).toBeCloseTo(1350 * Math.tan(angle));
    expect(radiusForOutline(outlineOf(400, 900), 900)).toBeCloseTo(400);
  });
});

describe("which side of the globe a place is on", () => {
  const paris = { lng: 2.35, lat: 48.86 };

  it("knows the middle from the far side", () => {
    expect(facesCamera(paris, paris, 1080, 900)).toBe(true);
    expect(facesCamera({ lng: -177.65, lat: -48.86 }, paris, 1080, 900)).toBe(false);
  });

  it("draws the line where the globe curves out of sight, short of a quarter of the way round", () => {
    const equator = { lng: 0, lat: 0 };
    const horizon = (Math.acos(544 / (544 + 1350)) * 180) / Math.PI;
    expect(horizon).toBeCloseTo(73.3, 1);
    expect(facesCamera({ lng: horizon - 0.1, lat: 0 }, equator, 544, 900)).toBe(true);
    expect(facesCamera({ lng: horizon + 0.1, lat: 0 }, equator, 544, 900)).toBe(false);
    expect(facesCamera({ lng: 0, lat: -horizon - 0.1 }, equator, 544, 900)).toBe(false);
  });

  it("is not confused by the date line", () => {
    expect(facesCamera({ lng: -179, lat: 0 }, { lng: 179, lat: 0 }, 544, 900)).toBe(true);
  });
});

/** How a globe of this radius is seen from above a place, in a window that is 900 pixels high. */
const viewOf = (centre: Place, size: number) => ({
  ...{ x: 700, y: 450, size, radius: outlineOf(size, 900) },
  ...{ camera: vectorOf(centre), height: cameraHeight(size, 900) },
});

describe("where a place appears", () => {
  const cairo = { lng: 31.24, lat: 30.04 };

  it("is the middle for the place in the middle, with north above and east on the right", () => {
    const view = viewOf(cairo, 800);
    const at = (lng: number, lat: number) => locate(vectorOf({ lng, lat }), view) ?? { x: 0, y: 0 };
    expect(at(31.24, 30.04).x).toBeCloseTo(700);
    expect(at(31.24, 30.04).y).toBeCloseTo(450);
    expect(at(31.24, 41).x).toBeCloseTo(700);
    expect(at(31.24, 41).y).toBeLessThan(330);
    expect(at(45, 30.04).x).toBeGreaterThan(830);
  });

  it("is nowhere behind the globe, unless it is high enough above it to show over the edge", () => {
    const view = viewOf({ lng: 0, lat: 0 }, 544);
    const behind = vectorOf({ lng: 80, lat: 0 });
    expect(locate(behind, view)).toBeNull();
    const above = locate(behind.map((value) => value * 1.4) as typeof behind, view);
    expect((above?.x ?? 0) - 700).toBeGreaterThan(view.radius);
  });
});

describe("how far a click is from a line", () => {
  const [route] = routesOf(
    [aTrip({ stops: ["Q84", "Q85"].map((cityId, i) => ({ id: `stop-${i}`, cityId }) as Stop) })],
    CURATED_CITIES,
  );
  const leg = route?.legs[0] as Leg;
  const view = viewOf({ lng: 14, lat: 42 }, 1080);
  const on = (along: number) => locate(pointOn(leg, along), view) ?? { x: 0, y: 0 };

  it("is nothing on the line, also between the points that were looked at", () => {
    for (const along of [0, 0.013, 0.333, 0.5, 1]) expect(distanceTo(leg, on(along), view)).toBeLessThan(0.5);
  });

  it("is the way to the nearest part of it, or to its end", () => {
    const { x, y } = on(0.5);
    const [before, after] = [on(0.49), on(0.51)];
    const length = Math.hypot(after.x - before.x, after.y - before.y);
    const aside = { x: x + (20 * (after.y - before.y)) / length, y: y - (20 * (after.x - before.x)) / length };
    expect(distanceTo(leg, aside, view)).toBeCloseTo(20, 0);
    expect(distanceTo(leg, { x: on(0).x - 50, y: on(0).y - 60 }, view)).toBeCloseTo(Math.hypot(50, 60), 0);
  });

  it("is endless when the line lies behind the globe", () => {
    const opposite = viewOf({ lng: -166, lat: -42 }, 1080);
    expect(distanceTo(leg, { x: 700, y: 450 }, opposite)).toBe(Number.POSITIVE_INFINITY);
  });
});

describe("the largest globe with all of some places in the picture", () => {
  const places = [
    { lng: -0.1, lat: 51.5 },
    { lng: 31.2, lat: 30 },
  ];

  it.each([
    ["as wide as high", { x: 300, y: 300 }],
    ["narrow", { x: 120, y: 400 }],
    ["low", { x: 600, y: 100 }],
  ])("reaches the edge of an area that is %s, and no further", (_, room) => {
    const middle = { lng: 14, lat: 42 };
    const size = radiusToFit(places, middle, room, 900);
    const points = places.map((place) => locate(vectorOf(place), viewOf(middle, size)) ?? { x: 0, y: 0 });
    const shares = points.map(({ x, y }) => Math.max(Math.abs(x - 700) / room.x, Math.abs(y - 450) / room.y));
    expect(Math.max(...shares)).toBeCloseTo(1, 5);
  });

  it("can be of any size for a single place", () => {
    const [london] = places as [Place];
    expect(radiusToFit([london], london, { x: 100, y: 100 }, 900)).toBeGreaterThan(1e6);
  });

  it("still shows a place that is as far from the middle as it may be", () => {
    const edge = { lng: (SIGHT * 180) / Math.PI, lat: 0 };
    const size = radiusToFit([edge], { lng: 0, lat: 0 }, { x: 400, y: 400 }, 900);
    expect(facesCamera(edge, { lng: 0, lat: 0 }, size, 900)).toBe(true);
  });
});

describe("the shade at the edges of the free space", () => {
  it("fades beside the list and below the title, and is total outside", () => {
    const beside = { width: 1440, height: 900, top: 0, right: 432, bottom: 0, left: 425 };
    const shades = (...across: number[]) => across.map((x) => shadeAt({ x, y: 450 }, beside));
    expect(shades(424, 425, 465, 505, 1008, 1009)).toEqual([1, 1, 0.5, 0, 0, 1]);
    // Nothing lies above the globe there.
    expect(shadeAt({ x: 700, y: 0 }, beside)).toBe(0);
    const below = { width: 390, height: 844, top: 87, right: 0, bottom: 387, left: 0 };
    expect([86, 87, 107, 127, 457, 458].map((y) => shadeAt({ x: 0, y }, below))).toEqual([1, 1, 0.5, 0, 0, 1]);
  });
});
