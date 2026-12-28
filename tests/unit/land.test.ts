import type { MultiPolygon, Position } from "geojson";
import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import { gridOf, readLand, withoutCuts } from "@/features/globe/land";

const { land, lakes, coast, shores } = readLand();

/** Counts how many outlines lie to the east of a point: an odd number means that it is inside. */
function contains({ coordinates }: MultiPolygon, lng: number, lat: number): boolean {
  let inside = false;
  for (const ring of coordinates.flat())
    for (let i = 1; i < ring.length; i++) {
      const [[x1 = 0, y1 = 0], [x2 = 0, y2 = 0]] = [ring[i - 1] as Position, ring[i] as Position];
      if (y1 > lat !== y2 > lat && lng < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) inside = !inside;
    }
  return inside;
}

describe("the land", () => {
  it("has land and water in the right places", () => {
    for (const [lng, lat] of [
      [2.3, 47],
      [-60, -5],
      [134, -25],
      [0, -88],
    ] as const)
      expect(contains(land, lng, lat), `${lng}, ${lat}`).toBe(true);
    for (const [lng, lat] of [
      [-30, 30],
      [170, 0],
      [0, 88],
    ] as const)
      expect(contains(land, lng, lat), `${lng}, ${lat}`).toBe(false);
    expect(contains(lakes, 33, -1)).toBe(true);
  });

  it("puts every city within a few kilometres of land", () => {
    for (const { name, lng, lat } of CURATED_CITIES) {
      const around = [-0.15, 0, 0.15].flatMap((x) => [-0.15, 0, 0.15].map((y) => contains(land, lng + x, lat + y)));
      expect(around, name).toContain(true);
    }
  });

  it("consists of closed outlines on the map", () => {
    for (const ring of [...land.coordinates.flat(), ...lakes.coordinates.flat()]) {
      expect(ring.length).toBeGreaterThan(3);
      expect(ring.at(-1)).toEqual(ring[0]);
    }
    const points = [...land.coordinates.flat(2), ...lakes.coordinates.flat(2)];
    expect(points.every(([lng = NaN, lat = NaN]) => Math.abs(lng) <= 180 && Math.abs(lat) <= 90)).toBe(true);
  });

  it("draws no coast along the date line or around the South Pole, where the outlines were only cut", () => {
    const steps = [...coast.coordinates, ...shores.coordinates].flatMap((line) =>
      line.slice(1).map((point, i) => [line[i] as Position, point] as const),
    );
    expect(steps.length).toBeGreaterThan(10_000);
    expect(steps.filter(([a, b]) => Math.abs(a[0] ?? 0) === 180 && a[0] === b[0])).toEqual([]);
    expect(steps.filter(([a, b]) => (a[1] ?? 0) <= -89 && (b[1] ?? 0) <= -89)).toEqual([]);
  });

  it("splits an outline at its cuts and keeps the rest", () => {
    const ring = [
      [170, 10],
      [180, 12],
      [180, 20],
      [170, 22],
      [170, 10],
    ];
    expect(withoutCuts(ring)).toEqual([
      [
        [170, 10],
        [180, 12],
      ],
      [
        [180, 20],
        [170, 22],
        [170, 10],
      ],
    ]);
  });
});

describe("the grid", () => {
  it("has a line every 15 degrees and leaves the poles free", () => {
    const { coordinates } = gridOf(15);
    expect(coordinates).toHaveLength(24 + 11);
    expect(coordinates.flat().every(([, lat = 90]) => Math.abs(lat) <= 75)).toBe(true);
  });
});
