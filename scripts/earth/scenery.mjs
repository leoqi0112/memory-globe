// Decides where mountains, trees and everything else stand.
import { SPACINGS } from "../../src/features/globe/spacings.ts";
import { rad, read } from "./grid.mjs";

/** Waves need more room than trees. */
const CLOSEST_WAVES = 240;
const KM2_OF_EARTH = 5.1e8;
const EARTH = 6371;

// Each boat and each whale has a part of the sea to itself. Longitude and latitude.
const BOATS = [
  ...[
    [-45, 42],
    [-33, 17],
    [-64, 31],
    [-16, -10],
    [6, -33],
    [70, 1],
    [89, -10],
    [62, -27],
    [116, 15],
    [150, 23],
  ],
  ...[
    [172, 37],
    [-150, 36],
    [-128, 21],
    [-162, 6],
    [-116, -13],
    [-96, -30],
    [176, -23],
    [18, 34.5],
    [-89, 25],
  ],
  ...[
    [2, 57],
    [135, 5],
    [40, -48],
    [-52, 5],
  ],
];
const WHALES = [
  ...[
    [-36, 57],
    [-22, -36],
    [-52, 22],
    [82, -38],
    [158, 47],
    [-140, 50],
    [-142, -36],
    [-176, -4],
    [64, 15],
  ],
  ...[
    [108, -22],
    [0, -58],
    [-108, 4],
    [152, -46],
    [3, 70],
  ],
];
const CLOUDS = 17;

let seed = 11;
/** Always the same numbers in the same order, so that making the list again changes nothing. */
const random = () => {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};

/** For each kind of thing four numbers in a row: longitude and latitude in tenths, twenty times its size, and its level. */
export function placeScenery({ shore, green, ice, rough, high }) {
  const things = [];
  const cells = new Map();
  const cellOf = (part) => Math.floor(part * 8);

  function put(thing) {
    things.push(thing);
    const cell = thing.at.map(cellOf).join();
    cells.set(cell, [...(cells.get(cell) ?? []), thing]);
  }

  function near(at) {
    const [x, y, z] = at.map(cellOf);
    const steps = [-1, 0, 1];
    return steps.flatMap((i) =>
      steps.flatMap((j) => steps.flatMap((k) => cells.get([x + i, y + j, z + k].join()) ?? [])),
    );
  }

  for (const [lng, lat] of BOATS)
    put({ kind: "boat", lng, lat, size: 1.3, room: 1.15, level: 0, at: vectorOf(lng, lat) });
  for (const [lng, lat] of WHALES)
    put({ kind: "whale", lng, lat, size: 1.35, room: 1.15, level: 0, at: vectorOf(lng, lat) });

  for (const [level, spacing] of SPACINGS.entries())
    for (let tries = Math.round((KM2_OF_EARTH / spacing ** 2) * 14); tries > 0; tries--) {
      const [lng, lat] = [random() * 360 - 180, Math.asin(random() * 2 - 1) / rad];
      const thing = read(shore, lng, lat) < 0 ? waveAt(lng, lat) : thingAt(lng, lat);
      if (!thing || (thing.kind === "wave" && spacing < CLOSEST_WAVES)) continue;
      const at = vectorOf(lng, lat);
      const isFree = near(at).every((other) => {
        // Two of a kind keep the distance of their kind, and others one that suits both.
        const room = Math.max(thing.room, thing.kind === other.kind ? 0 : (other.room + thing.room) / 2);
        return EARTH * Math.acos(Math.min(dot(at, other.at), 1)) > spacing * room;
      });
      if (isFree) put({ ...thing, lng, lat, level, at });
    }

  const clouds = [];
  while (clouds.length < CLOUDS) {
    const [lng, lat] = [random() * 360 - 180, Math.asin((random() * 2 - 1) * 0.93) / rad];
    const at = vectorOf(lng, lat);
    if (clouds.every((other) => Math.acos(dot(at, other.at)) > 0.62))
      clouds.push({ kind: "cloud", lng, lat, size: 1.75 + 0.9 * random(), level: 0, at });
  }

  const list = {};
  for (const { kind, lng, lat, size, level } of [...things, ...clouds]) {
    list[kind] ??= [];
    list[kind].push(Math.round(lng * 10), Math.round(lat * 10), Math.round(size * 20), level);
  }
  return list;

  /** Small waves, far from every coast. */
  function waveAt(lng, lat) {
    if (read(shore, lng, lat) >= -200 || Math.abs(lat) >= 68) return null;
    return { kind: "wave", size: 0.9 + 0.3 * random(), room: 1.15 };
  }

  /** What fits this spot, how large it is there, and how much room it needs in comparison. */
  function thingAt(lng, lat) {
    const [inland, wet, icy] = [read(shore, lng, lat), read(green, lng, lat), read(ice, lng, lat)];
    const [steep, height] = [read(rough, lng, lat), read(high, lng, lat)];
    const away = Math.abs(lat);
    const chance = random();
    const make = (kind, size, room) => ({ kind, size, room });
    if (inland < 26 || (lat < -62 && steep < 330)) return null;
    if (icy > 0.35 || (away > 72 && wet < 0.8))
      return steep > 300 && inland > 60 && chance < 0.4 ? make("peak", 0.62 + steep / 2200, 1.5) : null;
    // The deserts of the Americas are the only ones with cactuses.
    if (lng < -60 && wet < 0.42 && away < 38 && height < 1900 && steep < 420 && chance < 0.45)
      return make("cactus", 1.1 + 0.3 * random(), 1.35);
    const mound = wet > 0.42 ? "hill" : "mesa";
    if (steep > 260 && inland > 50)
      return height > 1050 || away > 57
        ? make("peak", Math.min(0.68 + steep / 1500, 1.5), 0.72)
        : make(mound, Math.min(0.7 + steep / 1100, 1.2), 1);
    if (steep > 130 && chance < 0.4) return make(mound, 0.55 + steep / 700, 1.25);
    const isNorthern = away > 57 || (away > 49 && (lng > 24 || lng < -50));
    if (isNorthern && wet > 0.62) return chance < 0.92 ? make("pine", 0.85 + 0.3 * random(), 1.05) : null;
    if (wet > 0.9 && away < 27)
      return inland < 150 && chance < 0.6
        ? make("palm", 1 + 0.25 * random(), 1)
        : make("jungle", 0.95 + 0.35 * random(), 1.05);
    if (wet > 0.62)
      return away < 24 && inland < 130 && chance < 0.4
        ? make("palm", 1 + 0.2 * random(), 1.1)
        : make("tree", 0.85 + 0.35 * random(), 1.2);
    if (wet > 0.3 && away < 38) return chance < 0.55 ? make("acacia", 0.85 + 0.3 * random(), 1.45) : null;
    if (wet > 0.3) return chance < 0.3 ? make("tree", 0.75 + 0.2 * random(), 1.6) : null;
    if (away < 40 && chance < 0.35) return make(lng > 110 ? "acacia" : "palm", 0.95 + 0.2 * random(), 2.1);
    return null;
  }
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function vectorOf(lng, lat) {
  const [x, y] = [lng * rad, lat * rad];
  return [Math.sin(x) * Math.cos(y), Math.sin(y), Math.cos(x) * Math.cos(y)];
}
