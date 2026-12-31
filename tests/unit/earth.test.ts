import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import file from "@/data/places.json";
import { flow, newSea, paceOf } from "@/features/globe/sea";

type Place = readonly [lng: number, lat: number];

const { data, info } = await sharp("src/features/globe/earth/toy-4096.avif")
  .raw()
  .toBuffer({ resolveWithObject: true });
const { width, height } = info;
const pixelOf = ([lng, lat]: Place) =>
  Math.min(Math.floor(((90 - lat) / 180) * height), height - 1) * width +
  (Math.floor(((lng + 180) / 360) * width) % width);
/** Red, green or blue at a pixel, from 0 to 1. */
const shade = (pixel: number, part: 0 | 1 | 2) => (data[pixel * 3 + part] ?? Number.NaN) / 255;

// The same formulas and limits as in earth-shaders.ts.
const inlandOf = (place: Place) => {
  const share = ((shade(pixelOf(place), 1) * 2 - 1) * 400) / 520;
  return (share * 120) / (1 - Math.abs(share));
};
const isLand = (pixel: number) => shade(pixel, 1) > 0.5;
const isRocky = (place: Place) => shade(pixelOf(place), 0) > 0.52;
function groundAt(place: Place) {
  const climate = shade(pixelOf(place), 2);
  const limits = [0.13, 0.41, 0.6, 0.905];
  return ["ice", "desert", "dry", "meadow", "forest"][limits.filter((limit) => climate > limit).length];
}

/** Everything that hangs together with a place: the whole island, or the whole sea. */
function pieceAround(place: Place): Uint8Array {
  const start = pixelOf(place);
  const kind = isLand(start);
  const piece = new Uint8Array(width * height);
  const waiting = [start];
  piece[start] = 1;
  for (let at = waiting.pop(); at !== undefined; at = waiting.pop()) {
    const x = at % width;
    for (const next of [at - x + ((x + 1) % width), at - x + ((x + width - 1) % width), at - width, at + width])
      if (next >= 0 && next < piece.length && !piece[next] && isLand(next) === kind) {
        piece[next] = 1;
        waiting.push(next);
      }
  }
  return piece;
}

describe("the map of the toy Earth", () => {
  it("tells land from water", () => {
    for (const [name, place, side] of [
      ["France", [2.3, 47], 1],
      ["Brazil", [-60, -5], 1],
      ["Australia", [134, -25], 1],
      ["Iceland", [-19, 65], 1],
      ["Greenland", [-40, 72], 1],
      ["Antarctica", [0, -88], 1],
      ["the ice around the North Pole", [0, 89], 1],
      ["the Atlantic", [-30, 30], -1],
      ["the Pacific", [170, 0], -1],
      ["the North Sea", [3, 56], -1],
      ["Lake Victoria", [33, -1], -1],
      ["the Caspian Sea", [51, 40], -1],
    ] as const)
      expect(inlandOf(place) * side, name).toBeGreaterThan(30);
  });

  it("puts solid ground under our own cities, and land near all others that the search can find", () => {
    // Istanbul lies on both sides of the Bosporus, which stays open.
    for (const { name, lng, lat } of CURATED_CITIES) expect(inlandOf([lng, lat]), name).toBeGreaterThan(-12);
    const adrift = file.places.flatMap(([, name, , lat, lng]) =>
      inlandOf([lng as number, lat as number]) < -45 ? [name] : [],
    );
    // These lie where a strait has to stay open, or on a peninsula that is too thin for a toy.
    expect(adrift.toSorted()).toEqual(["Bintan Island", "Jérémie", "Tanjungpinang"]);
  });

  it("keeps the seas open that a ship can reach", () => {
    const ocean = pieceAround([-30, 30]);
    for (const [name, place] of [
      ["the Pacific", [170, 0]],
      ["the Baltic", [20, 57.5]],
      ["the Mediterranean", [18, 35]],
      ["the Adriatic", [15.5, 43]],
      ["the Black Sea", [34, 43.3]],
      ["the Red Sea", [38, 20]],
      ["the Persian Gulf", [51, 27.5]],
      ["Hudson Bay", [-85, 60]],
      ["the Gulf of California", [-113, 29.5]],
      ["the Sea of Japan", [135, 40]],
      ["the Java Sea", [111, -5]],
    ] as const)
      expect(ocean[pixelOf(place)], name).toBe(1);
  });

  it("keeps islands apart from the land beside them", () => {
    for (const [name, island, ...others] of [
      ["Great Britain", [-1.5, 52.5], [2.5, 47], [-8, 53]],
      ["Sicily", [14.2, 37.5], [16.3, 39.5]],
      ["Corsica", [9.1, 42.2], [9, 40], [12, 42.8]],
      ["Crete", [24.9, 35.2], [22, 39.5]],
      ["Sri Lanka", [80.7, 7.5], [78, 15]],
      ["Hokkaido", [143, 43.3], [138, 36], [143, 50.5]],
      ["Taiwan", [121, 23.8], [115, 26]],
      ["Java", [110, -7.3], [102, -1.5], [114, 0]],
      ["Tasmania", [146.6, -42], [145, -36]],
      ["New Zealand's South Island", [170.5, -44], [175.8, -39]],
      ["Madagascar", [46.7, -20], [36, -15]],
      ["Cuba", [-79, 21.9], [-81.5, 28], [-71, 19]],
      ["Newfoundland", [-56, 48.7], [-66, 52]],
      ["Iceland", [-18.5, 65], [-40, 72]],
    ] as const) {
      const piece = pieceAround(island);
      expect(isLand(pixelOf(island)), name).toBe(true);
      for (const other of others) {
        expect(isLand(pixelOf(other)), `the land beside ${name}`).toBe(true);
        expect(piece[pixelOf(other)], name).toBe(0);
      }
    }
  });

  it("knows where the mountains are, and what grows elsewhere", () => {
    for (const [name, place] of [
      ["the Himalaya", [86, 28.5]],
      ["the Andes", [-68, -20]],
      ["the Alps", [9.5, 46.5]],
      ["the Rocky Mountains", [-107, 39]],
    ] as const)
      expect(isRocky(place), name).toBe(true);
    for (const [name, place, ground] of [
      ["the Sahara", [5, 26], "desert"],
      ["the middle of Australia", [134, -25], "dry"],
      ["the Amazon", [-60, -5], "forest"],
      ["the Congo", [22, 0], "forest"],
      ["Greenland", [-40, 74], "ice"],
      ["Antarctica", [0, -85], "ice"],
    ] as const) {
      expect(isRocky(place), name).toBe(false);
      expect(groundAt(place), name).toBe(ground);
    }
    expect(["meadow", "forest"]).toContain(groundAt([10, 51]));
  });

  it("continues across the date line, where it was cut", () => {
    const differenceBetween = (a: number, b: number) => {
      let sum = 0;
      for (let row = 0; row < height; row++)
        for (const part of [0, 1, 2] as const)
          sum += Math.abs(shade(row * width + a, part) - shade(row * width + b, part));
      return (255 * sum) / height / 3;
    };
    const elsewhere = [1, 2, 3, 4, 5, 6].map((x) => differenceBetween(x, x + 1));
    expect(differenceBetween(width - 1, 0)).toBeLessThan(2 * Math.max(...elsewhere) + 1);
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
