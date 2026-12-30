import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import { exaggerationFor } from "@/features/globe/earth-layer";
import { flow, newSea, paceOf } from "@/features/globe/sea";
import { cubeOfWaves, SIDE } from "@/features/globe/waves";

type Picture = { data: Buffer; width: number; height: number };
type Place = readonly [lng: number, lat: number];

const [heights, relief, finerRelief, land] = (await Promise.all(
  ["heights-2048", "relief-4096", "relief-8192", "land-4096"].map(async (name) => {
    const file = sharp(`src/features/globe/earth/${name}.avif`).removeAlpha().raw();
    const { data, info } = await file.toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
  }),
)) as [Picture, Picture, Picture, Picture];
const ALL = { heights, relief, finerRelief, land };

/** Red, green or blue in the pixel of a place, from 0 to 1. */
function shade({ data, width, height }: Picture, [lng, lat]: Place, part: 0 | 1 | 2): number {
  const x = Math.floor(((lng + 180) / 360) * width) % width;
  const y = Math.min(Math.floor(((90 - lat) / 180) * height), height - 1);
  return (data[(y * width + x) * 3 + part] ?? Number.NaN) / 255;
}
// The same formulas as in earth-shaders.ts.
const heightOf = (place: Place) => shade(heights, place, 0) ** 2 * 9000;
const depthOf = (place: Place) => shade(heights, place, 1) ** 2 * 11_000;
/** From -1 on the open sea to 1 inland. It reaches 20 kilometres to both sides of the coast. */
const inlandOf = (place: Place, map = relief) => shade(map, place, 1) * 2 - 1;
const slopeOf = (place: Place, part: 0 | 2, map = relief) => {
  const value = shade(map, place, part) * 2 - 1;
  return value * Math.abs(value) * 0.2;
};

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
/** Places all over a piece of the map. */
const over = ([west, east]: Place, [south, north]: Place): Place[] =>
  Array.from({ length: 400 }, (_, i) => [
    west + ((i % 20) / 19) * (east - west),
    south + (Math.floor(i / 20) / 19) * (north - south),
  ]);

describe("the maps of the Earth", () => {
  it("know how high the land lies", () => {
    for (const [name, place, metres, tolerance] of [
      ["Tibet", [88, 33], 5000, 300],
      ["the Altiplano", [-68, -20], 3700, 200],
      ["the ice of Greenland", [-38, 72.5], 3230, 100],
      ["the South Pole", [0, -89.9], 2835, 100],
      ["Lake Victoria", [33, -1], 1134, 60],
      ["the Netherlands", [5.5, 52.2], 10, 15],
      ["the Amazon", [-60, -5], 45, 40],
      ["the Pacific", [170, 0], 0, 5],
    ] as const)
      expect(Math.abs(heightOf(place) - metres), name).toBeLessThan(tolerance);
    // The summit itself is much smaller than a pixel.
    expect(Math.max(...over([86, 88], [27, 29]).map(heightOf))).toBeGreaterThan(6000);
  });

  it("know how deep the water is", () => {
    for (const [name, place, metres, tolerance] of [
      ["the North Pole", [0, 89.9], 4200, 200],
      ["the Pacific", [170, 0], 4450, 200],
      ["the North Sea", [3, 55], 30, 15],
      ["the Grand Banks", [-50.5, 45.5], 75, 30],
      ["Lake Superior", [-87.5, 47.7], 380, 60],
    ] as const)
      expect(Math.abs(depthOf(place) - metres), name).toBeLessThan(tolerance);
    // The Mariana Trench is hardly wider than a pixel at its deepest point.
    expect(Math.max(...over([141, 144], [10.5, 12.5]).map(depthOf))).toBeGreaterThan(8500);
  });

  it("tell land from water, and put every city within a few kilometres of land", () => {
    for (const map of [relief, finerRelief])
      for (const [name, place, side] of [
        ["France", [2.3, 47], 1],
        ["Brazil", [-60, -5], 1],
        ["Australia", [134, -25], 1],
        ["Iceland", [-19, 65], 1],
        ["Greenland", [-40, 72], 1],
        ["Antarctica", [0, -88], 1],
        ["the Ross Ice Shelf", [-175, -81], 1],
        ["the Atlantic", [-30, 30], -1],
        ["the Pacific", [170, 0], -1],
        ["the North Pole", [0, 88], -1],
        ["the North Sea", [3, 55], -1],
        ["Lake Victoria", [33, -1], -1],
        ["the Caspian Sea", [51, 40], -1],
      ] as const)
        expect(inlandOf(place, map) * side, name).toBeGreaterThan(0.8);
    for (const { name, lng, lat } of CURATED_CITIES)
      expect(inlandOf([lng, lat], finerRelief), name).toBeGreaterThan(-0.2);
  });

  it("know towards which side the mountains rise", () => {
    for (const map of [relief, finerRelief]) {
      const rise = (part: 0 | 2, ...area: [Place, Place]) =>
        mean(over(...area).map((place) => slopeOf(place, part, map)));
      const [eastwards, northwards] = [0, 2] as const;
      // From the Ganges up to Tibet, and down again to the Tarim Basin.
      expect(rise(northwards, [83, 88], [27, 28.5])).toBeGreaterThan(0.007);
      expect(rise(northwards, [80, 85], [35.8, 37])).toBeLessThan(-0.007);
      // From the Pacific up into the Andes, and down again to the Amazon.
      expect(rise(eastwards, [-71, -69.5], [-24, -20])).toBeGreaterThan(0.007);
      expect(rise(eastwards, [-71.5, -69.5], [-14, -12.5])).toBeLessThan(-0.003);
      expect(Math.max(...over([-62, -58], [-6, -3]).map((place) => Math.abs(slopeOf(place, 0, map))))).toBeLessThan(
        0.007,
      );
    }
  });

  it("know the colours of the land, without any water at the coasts", () => {
    const colourOf = (place: Place) =>
      ([0, 1, 2] as const).map((part) => shade(land, place, part)) as [number, number, number];
    const [sahara, amazon, greenland] = [colourOf([5, 23]), colourOf([-60, -5]), colourOf([-38, 72.5])];
    expect(sahara[0]).toBeGreaterThan(0.6);
    expect(sahara[0] - sahara[2]).toBeGreaterThan(0.15);
    expect(amazon[1]).toBeGreaterThan(Math.max(amazon[0], amazon[2]) + 0.03);
    expect(amazon[1]).toBeLessThan(0.3);
    expect(Math.min(...greenland)).toBeGreaterThan(0.9);
    for (const { name, lng, lat } of CURATED_CITIES) {
      const [red, , blue] = colourOf([lng, lat]);
      expect(blue - red, name).toBeLessThan(0.02);
    }
  });

  it("continue across the date line, where they were cut", () => {
    for (const [name, { data, width, height }] of Object.entries(ALL)) {
      const differenceBetween = (a: number, b: number) =>
        mean(
          Array.from({ length: height * 3 }, (_, i) => {
            const row = Math.floor(i / 3) * width;
            return Math.abs((data[(row + a) * 3 + (i % 3)] ?? 0) - (data[(row + b) * 3 + (i % 3)] ?? 0));
          }),
        );
      const elsewhere = mean([1, 2, 3, 4, 5, 6].map((x) => differenceBetween(x, x + 1)));
      expect(differenceBetween(width - 1, 0), name).toBeLessThan(2 * elsewhere + 1);
    }
  });
});

describe("how much higher than in reality the mountains are drawn", () => {
  it("is less from close by, where they are larger on the screen all the same", () => {
    const sizes = [200, 400, 700, 1080, 2000, 3000];
    const factors = sizes.map(exaggerationFor);
    expect(factors).toEqual(factors.toSorted((a, b) => b - a));
    expect(factors.at(-1)).toBeLessThan(0.7 * (factors[0] ?? 0));
    const onScreen = sizes.map((size) => size * exaggerationFor(size));
    expect(onScreen).toEqual(onScreen.toSorted((a, b) => a - b));
  });
});

describe("the sea", () => {
  /** Draws it at even distances in time, and tells how far its waves have come. */
  function draw(sea = newSea(), from = 0, pictures = 100, apart = 33) {
    const before = sea.age;
    for (let i = 0; i <= pictures; i++) flow(sea, from + i * apart);
    return sea.age - before;
  }

  it("stands still until something stirs it", () => {
    const sea = newSea();
    expect(draw(sea)).toBe(0);
    sea.stirred = 3300;
    expect(draw(sea, 3300)).toBeCloseTo(3300);
  });

  it("calms down when nobody has done anything for a while, and then rests", () => {
    const sea = { ...newSea(), stirred: 1000 };
    const paces = [1000, 11_000, 12_000, 14_000, 16_000, 60_000].map((now) => paceOf(sea, now));
    expect(paces).toEqual([1, 1, 1, 0.5, 0, 0]);
  });

  it("goes on from where it was after a break", () => {
    const sea = { ...newSea(), stirred: 0 };
    draw(sea);
    const { age } = sea;
    sea.stirred = 100_000;
    flow(sea, 100_000);
    expect(sea.age - age).toBeLessThan(200);
  });

  it("stays still on a computer that is too slow for it, but not because of a few late pictures", () => {
    const sea = { ...newSea(), stirred: 0 };
    draw(sea, 0, 8, 400);
    draw(sea, 3233, 1);
    expect(paceOf(sea, 3300)).toBe(1);
    draw(sea, 3400, 12, 400);
    sea.stirred = 9000;
    expect(paceOf(sea, 9000)).toBe(0);
  });
});

describe("the waves", () => {
  const shades = cubeOfWaves();
  const at = (x: number, y: number, z: number, part: number) =>
    shades[(((z % SIDE) * SIDE + (y % SIDE)) * SIDE + (x % SIDE)) * 4 + part] ?? Number.NaN;
  const everywhere = Array.from({ length: SIDE ** 3 }, (_, i) => i);

  it("are the same on every visit", () => {
    expect(cubeOfWaves()).toEqual(shades);
  });

  it("go up as much as down, and are hardly ever cut off", () => {
    for (const part of [0, 1, 2]) {
      const values = everywhere.map((i) => shades[i * 4 + part] ?? Number.NaN);
      expect(Math.abs(mean(values) - 127.5)).toBeLessThan(1);
      expect(Math.sqrt(mean(values.map((value) => (value - 127.5) ** 2)))).toBeGreaterThan(20);
      expect(values.filter((value) => value === 0 || value === 255).length).toBeLessThan(0.02 * values.length);
    }
  });

  it("continue at the opposite side of the cube", () => {
    const side = Array.from({ length: SIDE ** 2 }, (_, i) => [i % SIDE, Math.floor(i / SIDE)] as const);
    const stepAt = (axis: number, from: number) =>
      mean(
        side.map(([a, b]) => {
          const point = (along: number) => [a, b].toSpliced(axis, 0, along) as [number, number, number];
          return Math.abs(at(...point(from + 1), axis) - at(...point(from), axis));
        }),
      );
    for (const axis of [0, 1, 2]) {
      const inside = Array.from({ length: SIDE - 1 }, (_, i) => stepAt(axis, i));
      expect(stepAt(axis, SIDE - 1)).toBeLessThanOrEqual(1.2 * Math.max(...inside));
      expect(Math.min(...inside)).toBeGreaterThan(0);
    }
  });
});
