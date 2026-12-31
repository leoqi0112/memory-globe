import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import file from "@/data/places.json";
import lines from "@/features/globe/earth/rivers.json";
import { flow, newSea, paceOf } from "@/features/globe/sea";
import { kilometres, type Point, piecesOf, pixelOf, readCoast, readMap } from "./maps";

const [far, close, ground] = await Promise.all([readMap("coast"), readCoast(), readMap("ground")]);
const pieceOf = piecesOf(close.shades, close.width);
const { inlandOf } = close;

// The same limits as in earth-shaders.ts.
const heightOf = (place: Point) => ground.shadeAt(pixelOf(place, ground.width), 0) * 2 - 1;
const isRocky = (place: Point) => heightOf(place) > 0.52;
function groundAt(place: Point) {
  const climate = ground.shadeAt(pixelOf(place, ground.width), 2);
  const limits = [0.13, 0.4, 0.58, 0.88];
  return ["ice", "desert", "dry", "meadow", "forest"][limits.filter((limit) => climate > limit).length];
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

  it("has nearly the same coasts from afar and from close by", () => {
    const apart: number[] = [];
    for (let lng = -179.5; lng < 180; lng += 1)
      for (let lat = -84.5; lat < 85; lat += 1) {
        const near = inlandOf([lng, lat]);
        const distant = kilometres(far.shadeAt(pixelOf([lng, lat], far.width)), 120);
        // The smaller islands and lakes only appear from close by. There, one of the two coasts is far away.
        if (Math.max(Math.abs(near), Math.abs(distant)) < 60) apart.push(Math.abs(near - distant));
      }
    expect(apart.length).toBeGreaterThan(4000);
    expect(apart.filter((km) => km > 25).length / apart.length).toBeLessThan(0.05);
  });

  it("puts solid ground under our own cities, and land near all others that the search can find", () => {
    for (const { name, lng, lat } of CURATED_CITIES) expect(inlandOf([lng, lat]), name).toBeGreaterThan(-6);
    const adrift = file.places.flatMap(([, name, , lat, lng]) =>
      inlandOf([lng as number, lat as number]) < -30 ? [name] : [],
    );
    expect(adrift).toEqual([]);
  });

  it("keeps the seas open that a ship can reach", () => {
    const ocean = pieceOf([-30, 30]);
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
      ["the Strait of Georgia", [-123.7, 49.2]],
    ] as const)
      expect(pieceOf(place), name).toBe(ocean);
  });

  it("keeps islands apart from the land beside them", () => {
    for (const [name, island, ...others] of [
      ["Vancouver Island", [-125.5, 49.6], [-122.5, 50.3], [-123.5, 47.8]],
      ["Long Island", [-73, 40.83], [-73, 41.4], [-74.4, 40.7]],
      ["Sakhalin", [142.8, 47.2], [139.9, 49.5], [140.7, 51.9]],
      ["Haida Gwaii", [-132.3, 53.6], [-129, 54.5]],
      ["Prince Edward Island", [-63.3, 46.3], [-64.8, 46.3], [-63.5, 45.3]],
      ["Newfoundland", [-56, 48.7], [-66, 52]],
      ["Cuba", [-79, 21.9], [-81, 26.5], [-72.5, 19]],
      ["Tierra del Fuego", [-68.5, -54], [-70, -51.5]],
      ["Great Britain", [-1.5, 52.5], [2.3, 49.5], [-7.5, 53.3]],
      ["Zealand", [11.8, 55.5], [9.3, 55.8], [13.6, 55.8]],
      ["Sicily", [14.2, 37.5], [16.1, 38.4]],
      ["Corsica", [9.1, 42.2], [9, 40], [12, 42.8]],
      ["Crete", [24.9, 35.2], [22, 39.5]],
      ["Madagascar", [46.7, -20], [36, -15]],
      ["Sri Lanka", [80.7, 7.5], [78, 10]],
      ["Singapore", [103.82, 1.36], [103.6, 1.7]],
      ["Java", [110, -7.3], [102, -1.5], [114, 0]],
      ["Bali", [115.1, -8.35], [113.8, -8.2]],
      ["Taiwan", [121, 23.8], [115, 26]],
      ["Hokkaido", [143, 43.3], [141, 40], [143, 50.5]],
      ["Shikoku", [133.5, 33.7], [133.5, 34.8], [130.9, 32.6]],
      ["Tasmania", [146.6, -42], [145, -37.5]],
      ["New Zealand's South Island", [170.5, -44], [175.8, -39]],
      ["Iceland", [-18.5, 65], [-40, 72]],
    ] as const) {
      expect(inlandOf(island), name).toBeGreaterThan(0);
      for (const other of others) {
        expect(inlandOf(other), `the land beside ${name}`).toBeGreaterThan(0);
        expect(pieceOf(island), name).not.toBe(pieceOf(other));
      }
    }
  });

  it("keeps in one piece what belongs together", () => {
    for (const [name, place, other] of [
      ["Florida", [-80.9, 25.4], [-85, 34]],
      ["Baja California", [-111.5, 26], [-115, 33.5]],
      ["Yucatán", [-89, 20.5], [-93, 17]],
      ["Panama", [-79.8, 8.9], [-76, 8]],
      ["Nova Scotia", [-63.5, 45], [-66.5, 46.5]],
      ["Alaska", [-156, 58], [-150, 65]],
      ["Jutland", [9.3, 56], [10, 51]],
      ["Cornwall", [-4.9, 50.4], [-1.5, 52.5]],
      ["the Peloponnese", [22.3, 37.5], [23, 38.6]],
      ["Crimea", [34.3, 45.3], [33.5, 47]],
      ["the Malay Peninsula", [102, 3.5], [99.3, 8.7]],
      ["Korea", [128, 36.5], [127, 42]],
      ["Kamchatka", [159, 55], [165, 64]],
      ["Valdés", [-64, -42.5], [-66, -42.5]],
      ["Paraguaná", [-70, 11.9], [-69.5, 11]],
      ["the north of New Zealand", [172.95, -34.65], [175.5, -38.5]],
      // The 180th meridian runs through these.
      ["the far east of Siberia", [-173, 66.6], [172, 66.6]],
      ["Wrangel Island", [-179, 71.2], [179, 71.2]],
      ["Sakhalin", [142.8, 47.2], [142.9, 53]],
      ["Euboea", [23.4, 38.8], [24.45, 38.05]],
      ["Okinawa", [127.75, 26.2], [128.2, 26.75]],
      ["New Ireland", [150.9, -2.7], [152.9, -4.4]],
    ] as const)
      expect(pieceOf(place), name).toBe(pieceOf(other));
  });

  it("leads along the Florida Keys from the mainland to Key West, one island after another, with their road", () => {
    const [road] = lines.roads as [number[]];
    const parts = Array.from({ length: (road.length - 1) / 4 }, (_, i) => road.slice(1 + 4 * i, 5 + 4 * i));
    const points = parts.map(([lng = 0, lat = 0]): Point => [lng / 100, lat / 100]);
    // It begins on high land and leads down to the islands, which are far from any larger land.
    const around = parts.map((part) => (part[3] ?? 0) / 100);
    expect(around[0]).toBeGreaterThan(-1);
    expect(around.at(-1)).toBeLessThan(-17);
    const along = points.slice(1).flatMap((to, i) => {
      const from = points[i] as Point;
      return Array.from({ length: 10 }, (_, n): Point => {
        const share = n / 10;
        return [from[0] + share * (to[0] - from[0]), from[1] + share * (to[1] - from[1])];
      });
    });
    const florida = pieceOf([-80.9, 25.4]);
    expect(pieceOf(points[0] as Point)).toBe(florida);
    // Nowhere on the way is it far to the next island.
    for (const place of along) expect(inlandOf(place), place.join()).toBeGreaterThan(-13);
    const islands = new Set(along.filter((place) => inlandOf(place) > 0).map(pieceOf));
    islands.delete(florida);
    expect(islands.size).toBeGreaterThanOrEqual(4);
    // The last one is Key West.
    const [lng, lat] = points.at(-1) as Point;
    expect(Math.hypot(lng + 81.78, lat - 24.56)).toBeLessThan(0.3);
    expect(inlandOf([lng, lat])).toBeGreaterThan(-3);
  });

  it("lets every great river flow to the sea, without a gap, and never get narrower on its way", () => {
    const rivers = lines.rivers.map(([rank, ...numbers]) => ({
      rank,
      points: Array.from({ length: numbers.length / 3 }, (_, i) => {
        const [lng, lat, wide] = numbers.slice(3 * i, 3 * i + 3) as [number, number, number];
        return { place: [lng / 100, lat / 100] as const, wide };
      }),
    }));
    for (const { points } of rivers) {
      const widths = points.map(({ wide }) => wide);
      expect(widths).toEqual(widths.toSorted((a, b) => a - b));
    }
    const kmBetween = ([a, b]: Point, [c, d]: Point) =>
      111.2 * Math.hypot((a - c) * Math.cos((b * Math.PI) / 180), b - d);
    /** How far the middle of a river is from a place, on its way between two bends. */
    const kmFrom = (place: Point, points: { place: Point }[]) =>
      Math.min(
        ...points.slice(1).flatMap((to, i) => {
          const from = (points[i] as { place: Point }).place;
          return Array.from({ length: 20 }, (_, n) => {
            const share = n / 20;
            return kmBetween(place, [
              from[0] + share * (to.place[0] - from[0]),
              from[1] + share * (to.place[1] - from[1]),
            ]);
          });
        }),
      );
    /** Follows the water from here, also into other rivers. */
    const mouthFrom = (start: Point): Point => {
      const left = new Set(rivers);
      let place = start;
      for (;;) {
        const [next] = [...left]
          .map((river) => ({ river, km: kmFrom(place, river.points) }))
          .filter(({ km }) => km < 40)
          .toSorted((a, b) => a.km - b.km);
        if (!next || inlandOf(place) < 3) return place;
        left.delete(next.river);
        place = next.river.points.at(-1)?.place as Point;
      }
    };
    for (const [name, start, mouth] of [
      ["the Amazon", [-70, -4], [-51.5, -1]],
      ["the Nile", [32.5, 15.6], [31, 31.4]],
      ["the Mississippi", [-91.2, 43], [-89.5, 29.5]],
      ["the Missouri", [-101, 47.3], [-89.5, 29.5]],
      ["the Yangtze", [104.6, 28.8], [121.5, 31.6]],
      ["the Mekong", [102.6, 17.9], [106.3, 10]],
      ["the Congo", [25.2, 0.5], [12.6, -6]],
      ["the Niger", [-3, 16.7], [6, 4.6]],
      ["the Danube", [16.4, 48.2], [29.5, 45.1]],
      ["the Rhine", [7.6, 47.6], [4.1, 51.9]],
      // Further up, it leads through a lake.
      ["the Volga", [46, 51.5], [47.8, 45.9]],
      ["the Lena", [120, 60.2], [126.6, 73.3]],
      ["the Amur", [127.5, 50.2], [141.2, 53]],
      ["the Ganges", [80.3, 26.5], [90.3, 22.3]],
      ["the Paraná", [-54.6, -25.5], [-58.6, -34.2]],
      ["the Saint Lawrence", [-75.5, 44.7], [-70.6, 47.1]],
    ] as const)
      expect(kmBetween(mouthFrom(start), mouth), name).toBeLessThan(260);
  });

  it("knows where the mountains are, and what grows elsewhere", () => {
    for (const [name, place] of [
      ["the Himalaya", [86, 28.5]],
      ["the Andes", [-68, -20]],
      ["the Alps", [9.5, 46.5]],
      ["the Rocky Mountains", [-107, 39]],
    ] as const)
      expect(isRocky(place), name).toBe(true);
    for (const [name, place, kind] of [
      ["the Sahara", [5, 26], "desert"],
      ["the Amazon", [-60, -5], "forest"],
      ["the Congo", [22, 0], "forest"],
      ["Greenland", [-40, 74], "ice"],
      ["Antarctica", [0, -85], "ice"],
    ] as const)
      expect(groundAt(place), name).toBe(kind);
    for (const place of [
      [5, 26],
      [-60, -5],
      [22, 0],
      [134, -25],
    ] as const)
      expect(isRocky(place)).toBe(false);
    expect(["desert", "dry"]).toContain(groundAt([134, -25]));
    expect(["meadow", "forest"]).toContain(groundAt([10, 51]));
    // The deep sea lies far below the shallow one.
    expect(heightOf([-60, 30])).toBeLessThan(heightOf([3, 54]) - 0.4);
  });

  it("continues across the date line, where it was cut", () => {
    for (const [name, map, parts] of [
      ["coast", far, 1],
      ["ground", ground, 3],
    ] as const) {
      const { width, height, shadeAt } = map;
      const differenceBetween = (a: number, b: number) => {
        let sum = 0;
        for (let row = 0; row < height; row++)
          for (let part = 0; part < parts; part++)
            sum += Math.abs(shadeAt(row * width + a, part) - shadeAt(row * width + b, part));
        return (255 * sum) / height / parts;
      };
      const elsewhere = [1, 2, 3, 4, 5, 6].map((x) => differenceBetween(x, x + 1));
      expect(differenceBetween(width - 1, 0), name).toBeLessThan(2 * Math.max(...elsewhere) + 1);
      // Only then does the shader find the first pixel of a row behind the last one.
      expect(Math.log2(width) % 1, name).toBe(0);
    }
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
