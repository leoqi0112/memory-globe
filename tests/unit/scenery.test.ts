import { describe, expect, it } from "vitest";
import { LIGHT, PARTS } from "@/features/globe/kit";
import { type Model, NATURE } from "@/features/globe/nature";
import { isFlat, isSky, type Kind, PLACED, placed, SCENERY } from "@/features/globe/scenery";
import { dot, type Place, placeOf, type Vector, vectorOf } from "@/features/globe/sphere";
import type { Clearing } from "@/features/globe/stands";
import { slabOf, treeOf } from "@/features/globe/view";
import { kilometres, pixelOf, readMap } from "./maps";
import { OF_TRIPS, viewOf, WINDOW } from "./views";

const AFLOAT: Kind[] = ["boats", "freighters", "liners", "whales", "icebergs", "waves"];
const MOUNTAINS: Kind[] = ["alps", "crags", "highCrags", "highlands", "glaciers", "volcanoes", "smokingVolcanoes"];
const TREES: Model[] = ["oak", "wideOak", "elm", "birch", "poplar", "pine", "spruce", "fir", "olive", "cypress"];
const MODELS = Object.keys(NATURE) as Model[];

type Thing = { model: Model; at: Vector; tint: number; large: number; turn: number; lift: number; ground: number };

/** Everything that is drawn there: where it is, how large, how far it is turned, and how high above what ground. */
function drawn(
  centre: Place,
  size: number,
  { seconds = 0, clearings }: { seconds?: number; clearings?: Clearing[] } = {},
) {
  return [...placed(viewOf(centre, size), WINDOW, seconds, clearings)].flatMap(([model, numbers]) =>
    Array.from({ length: numbers.length / PLACED }, (_, i): Thing => {
      const [x = 0, y = 0, z = 0, tint = 0, large = 0, turn = 0, lift = 0, ground = 0] = numbers.slice(i * PLACED);
      return { model, at: [x, y, z], tint, large, turn, lift, ground };
    }),
  );
}
const only = (things: Thing[], ...models: Model[]) => things.filter(({ model }) => models.includes(model));
const apart = (a: Vector, b: Vector) => Math.acos(Math.min(dot(a, b), 1));

const EUROPE = { lng: 12, lat: 48 };
const RUSSIA = { lng: 50, lat: 57 };
const AMAZON = { lng: -62, lat: -5 };
const ATLANTIC = { lng: -35, lat: 25 };

describe("what stands on the globe", () => {
  it("has places for every shape, and none is too small or too large for its kind", () => {
    const used = SCENERY.flatMap(({ stands }) => stands.flatMap(({ members }) => members.map(({ model }) => model)));
    expect(MODELS.filter((model) => !used.includes(model))).toEqual([]);
    for (const { kind, stands } of SCENERY)
      for (const { size, spacing } of stands) {
        expect(size, kind).toBeGreaterThan(0.4);
        expect(size, kind).toBeLessThan(3);
        expect(spacing, kind).toBeGreaterThan(0);
      }
  });

  it("is on land if it belongs there, and otherwise in the water", async () => {
    const { width, shadeAt } = await readMap("coast");
    const inlandOf = (place: Vector) => {
      const { lng, lat } = placeOf(place);
      return kilometres(shadeAt(pixelOf([lng, lat], width)), 120);
    };
    for (const { kind, stands } of SCENERY.filter(({ kind }) => kind !== "clouds"))
      for (const { place } of stands) expect(inlandOf(place) > 0, kind).toBe(!AFLOAT.includes(kind));
  });

  it("comes in order, those that need the most room first", () => {
    for (const { kind, stands } of SCENERY) {
      const spacings = stands.map(({ spacing }) => spacing);
      expect(spacings, kind).toEqual(spacings.toSorted((a, b) => b - a));
    }
  });

  it("leaves some room between any two mountains", () => {
    const peaks = SCENERY.filter(({ kind }) => MOUNTAINS.includes(kind)).flatMap(({ stands }) => stands);
    // The list rounds each place to about ten kilometres. All pairs share one check, because there are so many of them.
    const tooClose = peaks.flatMap(({ place, spacing }, i) =>
      peaks
        .slice(0, i)
        .filter((other) => 6371 * apart(place, other.place) <= 0.7 * Math.min(spacing, other.spacing) - 16)
        .map((other) => [placeOf(place), placeOf(other.place)]),
    );
    expect(tooClose).toEqual([]);
  });

  it("is not the same everywhere: most mountains are unlike the one next to them", () => {
    for (const kind of [
      "alps",
      "crags",
      "highCrags",
      "highlands",
      "glaciers",
      "hills",
      "darkHills",
      "mesas",
    ] as const) {
      const stands = SCENERY.find((group) => group.kind === kind)?.stands ?? [];
      const twins = stands.filter(({ place, members }) => {
        const others = stands.filter((other) => other.place !== place);
        const next = others.reduce((a, b) => (dot(place, a.place) > dot(place, b.place) ? a : b));
        return next.members[0]?.model === members[0]?.model;
      });
      // By chance it would be half of those that come in two shapes.
      expect(twins.length / stands.length, kind).toBeLessThan(0.4);
    }
  });

  it("is not the same everywhere: no two groups of trees are alike", () => {
    for (const kind of ["woods", "pines", "birches", "larches", "jungle", "palms", "savanna", "fields"] as const) {
      const stands = SCENERY.find((group) => group.kind === kind)?.stands ?? [];
      const looks = stands.map(({ members }) => members.map(({ model, turn }) => `${model} ${turn.toFixed(1)}`).join());
      expect(new Set(looks).size, kind).toBeGreaterThan(0.95 * looks.length);
    }
  });
});

describe("what is drawn of it", () => {
  it("is only what can be seen from here", () => {
    for (const size of [200, 544, 1080, 3000])
      for (const { at } of drawn(EUROPE, size).filter(({ model }) => !isSky(model)))
        expect(apart(at, vectorOf(EUROPE))).toBeLessThan(size > 2000 ? 0.7 : 1.9);
    expect(only(drawn({ lng: -140, lat: 5 }, 3000), ...TREES)).toEqual([]);
    expect(only(drawn(EUROPE, 3000), ...TREES).length).toBeGreaterThan(20);
  });

  it("is of many kinds in one picture", () => {
    for (const [name, centre] of [
      ["Europe", EUROPE],
      ["China", { lng: 108, lat: 28 }],
      ["the Rocky Mountains", { lng: -108, lat: 41 }],
      ["Russia", RUSSIA],
      ["the Amazon", AMAZON],
    ] as const) {
      const models = drawn(centre, 1080).map(({ model }) => model);
      expect(new Set(models).size, name).toBeGreaterThan(15);
    }
  });

  it("is never crowded: even from close by, most of the ground stays free", () => {
    for (const size of [420, 1080, 2000, 3000])
      for (const centre of [EUROPE, RUSSIA, AMAZON, { lng: 20, lat: 0 }, { lng: 95, lat: 58 }, { lng: 85, lat: 30 }]) {
        const near = drawn(centre, size).filter(
          ({ at, model }) => !isSky(model) && !isFlat(model) && apart(at, vectorOf(centre)) < 250 / size,
        );
        // Each of them covers about a circle that is half as wide as it is high.
        const covered = near.reduce((sum, { large }) => sum + Math.PI * (0.3 * large * size) ** 2, 0);
        expect(covered / (Math.PI * 250 ** 2), `${size} ${JSON.stringify(centre)}`).toBeLessThan(0.12);
      }
  });

  it("grows up instead of appearing all at once", () => {
    // Nothing else tells one tree from the next, because the closer they are seen, the closer together they stand.
    const sizeOf = (size: number) =>
      new Map(drawn(EUROPE, size).map(({ model, tint, large }) => [`${model} ${tint}`, large / treeOf(size)]));
    let before = sizeOf(300);
    const jumps: number[] = [];
    for (let size = 306; size < 2600; size *= 1.02) {
      const now = sizeOf(size);
      for (const [thing, large] of now) jumps.push(large - (before.get(thing) ?? 0));
      before = now;
    }
    expect(jumps.length).toBeGreaterThan(5000);
    expect(jumps.reduce((most, jump) => Math.max(most, jump))).toBeLessThan(0.55);
  });

  it("leaves the ground free on which a landmark stands", () => {
    const clearing = { at: vectorOf(EUROPE), reach: 0.08 };
    // Less than this is not even a speck.
    const beside = (things: Thing[]) =>
      things.filter(
        ({ at, model, large }) =>
          !isSky(model) && large > 0.05 * treeOf(1080) && apart(at, clearing.at) < clearing.reach,
      );
    expect(beside(drawn(EUROPE, 1080)).length).toBeGreaterThan(3);
    expect(beside(drawn(EUROPE, 1080, { clearings: [clearing] }))).toEqual([]);
    // What stands further away stays as it is.
    const far = ({ at }: Thing) => apart(at, clearing.at) > 0.25;
    expect(drawn(EUROPE, 1080, { clearings: [clearing] }).filter(far)).toEqual(drawn(EUROPE, 1080).filter(far));
  });

  it("includes clouds that come from the west, unless they would hide a city", () => {
    const [before, after] = [0, 60].map((seconds) => only(drawn(ATLANTIC, 430, { seconds }), "cloud", "longCloud"));
    expect(before?.length).toBeGreaterThan(3);
    const [cloud] = before ?? [];
    const { lng, lat } = placeOf(cloud?.at as Vector);
    const moved = after?.map(({ at }) => placeOf(at)).find((place) => Math.abs(place.lat - lat) < 1e-6);
    expect(moved?.lng).toBeGreaterThan(lng + 5);
    expect(cloud?.lift).toBeGreaterThan(slabOf(430) + treeOf(430));
    expect(only(drawn(ATLANTIC, 1500), "cloud", "longCloud")).toEqual([]);
  });

  it("includes waves that come and go, while everything on land stays as it is", () => {
    const waves = [0, 2, 4, 6].map((seconds) => drawn(ATLANTIC, 544, { seconds }).filter(({ model }) => isFlat(model)));
    for (const some of waves) expect(some.length).toBeGreaterThan(20);
    expect(new Set(waves.map((some) => some.map(({ at }) => at.join()).join(";"))).size).toBe(4);
    const onLand = (seconds: number) => drawn(EUROPE, 1080, { seconds }).filter(({ ground }) => ground === 0);
    expect(onLand(6)).toEqual(onLand(0));
    // The sea lies lower than the land, and ships go up and down on it.
    const ship = (seconds: number) =>
      only(drawn(ATLANTIC, 544, { seconds }), "boat", "blueBoat", "freighter", "liner")[0];
    expect(ship(0)?.ground).toBe(-slabOf(544));
    expect(ship(0)?.lift).not.toBe(ship(1)?.lift);
  });

  it("lets waves that are close together run with the same wind, and never stands one upright", () => {
    const wavesAt = (centre: Place) =>
      [0, 3, 6]
        .flatMap((seconds) => drawn(centre, 1500, { seconds }))
        .filter(({ model, at }) => isFlat(model) && apart(at, vectorOf(centre)) < 0.25);
    const oceans = [ATLANTIC, { lng: 80, lat: -20 }].map(wavesAt);
    for (const waves of oceans) {
      expect(waves.length).toBeGreaterThan(40);
      for (const { at, turn } of waves) {
        expect(Math.abs(turn)).toBeLessThan(0.6);
        const beside = waves.filter((other) => apart(at, other.at) < 0.06);
        expect(Math.max(...beside.map((other) => Math.abs(turn - other.turn)))).toBeLessThan(0.35);
      }
    }
    // On another ocean it blows from another side.
    const [first = 0, second = 0] = oceans.map(
      (waves) => waves.reduce((sum, { turn }) => sum + turn, 0) / waves.length,
    );
    expect(Math.abs(first - second)).toBeGreaterThan(0.4);
  });
});

describe("the shapes", () => {
  const cornersOf = (model: Model) =>
    Array.from({ length: NATURE[model].length / PARTS }, (_, i) => {
      const [x = 0, y = 0, z = 0, across = 0, up = 0, ahead = 0, colour = -1] = NATURE[model].slice(i * PARTS);
      return { at: [x, y, z] as Vector, facing: [across, up, ahead] as Vector, colour };
    });

  it("consist of whole triangles in real colours, and their sides face somewhere", () => {
    for (const model of MODELS) {
      const corners = cornersOf(model);
      expect(corners.length % 3, model).toBe(0);
      expect(corners.length / 3, model).toBeLessThan(800);
      for (const { at, facing, colour } of corners) {
        expect(at.every(Number.isFinite), model).toBe(true);
        expect(Math.hypot(...facing), model).toBeCloseTo(1);
        expect(Number.isInteger(colour) && colour >= 0 && colour <= 0xffffff, model).toBe(true);
      }
      expect(corners.filter(({ colour }) => OF_TRIPS.includes(colour)).length, model).toBe(0);
    }
  });

  it("face the side that their corners run around, or the light would come from the wrong side", () => {
    const minus = (a: Vector, b: Vector) => a.map((part, i) => part - (b[i] ?? 0)) as Vector;
    for (const model of MODELS) {
      const all = cornersOf(model);
      for (let i = 0; i < all.length; i += 3) {
        const [a, b, c] = all.slice(i, i + 3) as [(typeof all)[0], (typeof all)[0], (typeof all)[0]];
        const [u, v] = [minus(b.at, a.at), minus(c.at, a.at)];
        const way: Vector = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const facing = [0, 1, 2].map((n) => [a, b, c].reduce((sum, corner) => sum + (corner.facing[n] ?? 0), 0));
        // What is always in full light faces it, wherever its corners are.
        if (dot(a.facing, LIGHT) > 0.999) continue;
        expect(dot(way, facing as Vector), `${model} ${i / 3}`).toBeGreaterThan(-1e-9);
      }
    }
  });

  it("stand on the ground, and none is higher than two trees", () => {
    for (const model of MODELS.filter((model) => !isSky(model) && !isFlat(model))) {
      const heights = cornersOf(model).map(({ at }) => at[1]);
      expect(Math.min(...heights), model).toBeGreaterThan(-0.12);
      expect(Math.min(...heights), model).toBeLessThan(0.05);
      expect(Math.max(...heights), model).toBeGreaterThan(0.1);
      expect(Math.max(...heights), model).toBeLessThan(2);
    }
  });
});
