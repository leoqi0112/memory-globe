import type { FeatureCollection, MultiPolygon, Polygon, Position } from "geojson";
import type { GeoJSONSourceSpecification } from "maplibre-gl";
import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import { gridOf, pointsAlong, readLand, withoutCuts } from "@/features/globe/land";
import { mapStyle } from "@/features/globe/map-style";

const { land, ice, lakes, beach, cliff, islet, shoals, shores } = readLand();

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
  it("is green, under ice or water, in the right places", () => {
    const under = (lng: number, lat: number) =>
      [contains(land, lng, lat) && "green", contains(ice, lng, lat) && "ice"].filter(Boolean).join(" and ") || "water";
    for (const [name, lng, lat, expected] of [
      ["France", 2.3, 47, "green"],
      ["Brazil", -60, -5, "green"],
      ["Australia", 134, -25, "green"],
      ["Iceland", -19, 65, "green"],
      ["Baffin Island", -72, 68, "green"],
      ["Norway", 10, 61, "green"],
      ["the South Pole", 0, -88, "ice"],
      ["Greenland", -40, 72, "ice"],
      ["Svalbard", 20, 79, "ice"],
      ["the Atlantic", -30, 30, "water"],
      ["the Pacific", 170, 0, "water"],
      ["the North Pole", 0, 88, "water"],
    ] as const)
      expect(under(lng, lat), name).toBe(expected);
    expect(contains(lakes, 33, -1)).toBe(true);
  });

  it("puts every city within a few kilometres of land", () => {
    for (const { name, lng, lat } of CURATED_CITIES) {
      const around = [-0.15, 0, 0.15].flatMap((x) => [-0.15, 0, 0.15].map((y) => contains(land, lng + x, lat + y)));
      expect(around, name).toContain(true);
    }
  });

  it("has beaches or cliffs along the larger pieces and shoals around all the others", () => {
    expect(beach.coordinates.length).toBeGreaterThan(50);
    expect(cliff.coordinates.length).toBeGreaterThan(5);
    expect(islet.coordinates.length).toBeGreaterThan(1000);
    const outlines = [...land.coordinates, ...ice.coordinates].flat().flatMap(withoutCuts);
    expect(beach.coordinates.length + cliff.coordinates.length + islet.coordinates.length).toBe(outlines.length);

    const columns = Map.groupBy(shoals.coordinates, ([lng = 0]) => Math.floor(lng));
    const isSurrounded = ([lng = 0, lat = 0]: Position) =>
      [-1, 0, 1]
        .flatMap((step) => columns.get(Math.floor(lng) + step) ?? [])
        .some(([x = 0, y = 0]) => Math.hypot((x - lng) * Math.cos((lat * Math.PI) / 180), y - lat) < 0.11);
    expect(islet.coordinates.flat().filter((point) => !isSurrounded(point))).toEqual([]);
  });

  it("finds points along a line at even distances, whether its sides are long or short", () => {
    const along = (lngs: number[], lat: number) => {
      const line = lngs.map((lng) => [lng, lat]);
      return pointsAlong(line, 1).map(([lng = NaN]) => Number(lng.toFixed(6)));
    };
    expect(along([0, 0.3, 0.5, 2.5, 2.6], 0)).toEqual([0, 1, 2]);
    expect(along([7, 7.5], 0)).toEqual([7]);
    // This far from the equator, two degrees of longitude are as long as one of latitude.
    expect(along([0, 4], 60)).toEqual([0, 2, 4]);
  });

  it("consists of closed outlines on the map", () => {
    const areas = [land, ice, lakes].flatMap(({ coordinates }) => coordinates.flat());
    for (const ring of areas) {
      expect(ring.length).toBeGreaterThan(3);
      expect(ring.at(-1)).toEqual(ring[0]);
    }
    expect(areas.flat().every(([lng = NaN, lat = NaN]) => Math.abs(lng) <= 180 && Math.abs(lat) <= 90)).toBe(true);
  });

  it("draws no coast along the date line or around the South Pole, where the outlines were only cut", () => {
    const steps = [beach, cliff, islet, shores]
      .flatMap(({ coordinates }) => coordinates)
      .flatMap((line) => line.slice(1).map((point, i) => [line[i] as Position, point] as const));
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

describe("the small clouds", () => {
  it("hide neither land nor cities, and nor do their shadows", () => {
    const { data } = mapStyle(() => "white").sources.shapes as GeoJSONSourceSpecification;
    const clouds = (data as FeatureCollection<Polygon>).features.filter(({ geometry }) => geometry.type === "Polygon");
    expect(clouds.length).toBeGreaterThan(10);
    const all = [land, ice].flatMap(({ coordinates }) => coordinates.flat(2));
    const below = [...all, ...CURATED_CITIES.map(({ lng, lat }) => [lng, lat])];
    for (const { geometry } of clouds) {
      const outline = geometry.coordinates.flat();
      const lngs = outline.map(([lng = 0]) => lng);
      const lats = outline.map(([, lat = 0]) => lat);
      const [west, east, south, north] = [Math.min(...lngs), Math.max(...lngs), Math.min(...lats), Math.max(...lats)];
      expect(below.filter(([x = 0, y = 0]) => x > west && x < east && y > south && y < north)).toEqual([]);
      expect(contains(land, west, south) || contains(ice, west, south)).toBe(false);
    }
  });
});
