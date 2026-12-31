import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { MESHES, PAINTS, PARTS, type Thing } from "@/features/globe/meshes";
import { floorOf, isSky, isWater, PLACED, placed, SCENERY } from "@/features/globe/scenery";
import { dot, type Place, placeOf, type Vector, vectorOf } from "@/features/globe/sphere";
import { cameraHeight, outlineOf, slabOf, treeOf } from "@/features/globe/view";

const WINDOW = { width: 1440, height: 900 };
const viewOf = (centre: Place, size: number) => ({
  ...{ x: 720, y: 450, size, radius: outlineOf(size, 900) },
  ...{ camera: vectorOf(centre), height: cameraHeight(size, 900) },
});
const standsOf = (thing: Thing) => SCENERY.find((group) => group.thing === thing)?.stands ?? [];
/** What is drawn of one kind: where each one is, how large, how far it is turned, and how high above the ground. */
function drawn(thing: Thing, centre: Place, size: number, seconds = 0) {
  const numbers = placed(thing, standsOf(thing), viewOf(centre, size), WINDOW, seconds);
  return Array.from({ length: numbers.length / PLACED }, (_, i) => {
    const [x, y, z, large, turn, lift] = numbers.slice(i * PLACED, (i + 1) * PLACED) as [
      ...[number, number, number],
      ...[number, number, number],
    ];
    return { at: [x, y, z] as Vector, large, turn, lift };
  });
}
const EUROPE = { lng: 10, lat: 48 };
const ATLANTIC = { lng: -35, lat: 25 };

describe("what stands on the globe", () => {
  it("has a shape for every kind, and places for every shape", () => {
    expect(SCENERY.map(({ thing }) => thing).toSorted()).toEqual(Object.keys(MESHES).toSorted());
    for (const { thing, stands } of SCENERY) {
      expect(stands.length, thing).toBeGreaterThan(10);
      for (const { size, spacing } of stands) {
        expect(size, thing).toBeGreaterThan(0.4);
        expect(size, thing).toBeLessThan(3);
        expect(spacing, thing).toBeGreaterThan(0);
      }
    }
  });

  it("is on land if it belongs there, and otherwise in the water", async () => {
    const { data, info } = await sharp("src/features/globe/earth/toy-4096.avif")
      .raw()
      .toBuffer({ resolveWithObject: true });
    const isLand = ({ lng, lat }: Place) => {
      const [x, y] = [Math.floor(((lng + 180) / 360) * info.width), Math.floor(((90 - lat) / 180) * info.height)];
      return (data[(y * info.width + (x % info.width)) * 3 + 1] ?? 0) > 127.5;
    };
    for (const { thing, stands } of SCENERY.filter(({ thing }) => !isSky(thing)))
      for (const { place } of stands) expect(isLand(placeOf(place)), thing).toBe(!isWater(thing));
  });

  it("comes in order, those that need the most room first", () => {
    for (const { thing, stands } of SCENERY) {
      const spacings = stands.map(({ spacing }) => spacing);
      expect(spacings, thing).toEqual(spacings.toSorted((a, b) => b - a));
    }
  });

  it("leaves some room between any two mountains", () => {
    const peaks = standsOf("peak");
    // The list rounds each place to about ten kilometres. All pairs share one check, because there are so many of them.
    const tooClose = peaks.flatMap(({ place, spacing }, i) =>
      peaks
        .slice(0, i)
        .filter((other) => 6371 * Math.acos(Math.min(1, dot(place, other.place))) <= 0.72 * spacing - 16)
        .map((other) => [placeOf(place), placeOf(other.place)]),
    );
    expect(tooClose).toEqual([]);
  });
});

describe("what is drawn of it", () => {
  it("is only what can be seen from here", () => {
    for (const size of [200, 544, 1080, 3000])
      for (const { at } of drawn("tree", EUROPE, size))
        expect(Math.acos(dot(at, vectorOf(EUROPE)))).toBeLessThan(size > 2000 ? 0.7 : 1.9);
    expect(drawn("tree", ATLANTIC, 3000)).toEqual([]);
    expect(drawn("tree", EUROPE, 3000).length).toBeGreaterThan(20);
  });

  it("is more from close by, but never so much that the trees grow into one another", () => {
    const near = vectorOf(EUROPE);
    const counts = [200, 544, 1080, 3000].map((size) => {
      const trees = drawn("tree", EUROPE, size).filter(({ at }) => dot(at, near) > Math.cos(0.15));
      for (const [i, { at, large }] of trees.entries())
        for (const other of trees.slice(0, i))
          expect(Math.acos(Math.min(1, dot(at, other.at)))).toBeGreaterThan(0.6 * Math.max(large, other.large));
      return trees.length;
    });
    expect(counts).toEqual(counts.toSorted((a, b) => a - b));
    expect(counts.at(-1)).toBeGreaterThan(3 * (counts[0] ?? 0));
  });

  it("grows up instead of appearing all at once", () => {
    const largestStep = Array.from({ length: 200 }, (_, i) => 200 * 1.01 ** i).reduce(
      ({ before, step }, size) => {
        const now = drawn("tree", EUROPE, size).map(({ large }) => large / treeOf(size));
        const fresh = now.slice(before.length);
        return { before: now, step: Math.max(step, ...fresh) };
      },
      { before: drawn("tree", EUROPE, 200).map(({ large }) => large / treeOf(200)), step: 0 },
    );
    expect(largestStep.step).toBeLessThan(0.6);
  });

  it("includes clouds that come from the west, unless they would hide a city", () => {
    const [before, after] = [0, 60].map((seconds) => drawn("cloud", ATLANTIC, 544, seconds));
    expect(before?.length).toBeGreaterThan(3);
    const [cloud] = before ?? [];
    const { lng, lat } = placeOf(cloud?.at as Vector);
    const moved = after?.map(({ at }) => placeOf(at)).find((place) => Math.abs(place.lat - lat) < 1e-6);
    expect(moved?.lng).toBeGreaterThan(lng + 5);
    expect(cloud?.lift).toBeGreaterThan(slabOf(544) + treeOf(544));
    expect(drawn("cloud", ATLANTIC, 1500)).toEqual([]);
  });

  it("includes waves that come and go, while everything on land stays as it is", () => {
    const counts = [0, 2, 4, 6].map((seconds) => drawn("wave", ATLANTIC, 544, seconds));
    expect(new Set(counts.map((waves) => waves.map(({ at }) => at.join()).join(";"))).size).toBe(4);
    for (const waves of counts) expect(waves.length).toBeGreaterThan(20);
    expect(drawn("tree", EUROPE, 544, 6)).toEqual(drawn("tree", EUROPE, 544, 0));
    expect(floorOf("boat", 544)).toBe(-slabOf(544));
    expect(floorOf("tree", 544)).toBe(0);
  });
});

describe("the shapes", () => {
  const corners = (thing: Thing) =>
    Array.from({ length: MESHES[thing].length / PARTS }, (_, i) => {
      const [x, y, z, across, up, ahead, paint] = MESHES[thing].slice(i * PARTS, (i + 1) * PARTS) as [
        ...[number, number, number],
        ...[number, number, number, number],
      ];
      return { at: [x, y, z] as Vector, facing: [across, up, ahead] as Vector, paint };
    });
  const things = Object.keys(MESHES) as Thing[];

  it("consist of whole triangles, each in one of the colours, and with sides that face somewhere", () => {
    for (const thing of things) {
      expect(corners(thing).length % 3, thing).toBe(0);
      for (const { facing, paint } of corners(thing)) {
        expect(PAINTS[paint], thing).toBeDefined();
        expect(Math.hypot(...facing), thing).toBeCloseTo(1, 5);
      }
    }
  });

  it("face the side that their corners run around, or the light would come from the wrong side", () => {
    const minus = (a: Vector, b: Vector) => a.map((part, i) => part - (b[i] ?? 0)) as Vector;
    for (const thing of things) {
      const all = corners(thing);
      for (let i = 0; i < all.length; i += 3) {
        const [a, b, c] = all.slice(i, i + 3) as [(typeof all)[0], (typeof all)[0], (typeof all)[0]];
        const [u, v] = [minus(b.at, a.at), minus(c.at, a.at)];
        const way: Vector = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const facing = [0, 1, 2].map((n) =>
          all.slice(i, i + 3).reduce((sum, corner) => sum + (corner.facing[n] ?? 0), 0),
        );
        expect(dot(way, facing as Vector), thing).toBeGreaterThan(0);
      }
    }
  });

  it("stand on the ground, and are about as high as a tree", () => {
    for (const thing of things.filter((thing) => !["cloud", "wave"].includes(thing))) {
      const heights = corners(thing).map(({ at }) => at[1]);
      expect(Math.abs(Math.min(...heights)), thing).toBeLessThan(0.01);
      expect(Math.max(...heights), thing).toBeGreaterThan(0.45);
      expect(Math.max(...heights), thing).toBeLessThan(1.6);
    }
  });
});
