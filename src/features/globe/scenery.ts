import list from "./earth/scenery.json";
import type { Thing } from "./meshes";
import { SPACINGS } from "./spacings";
import { dot, type Vector, vectorOf } from "./sphere";
import { slabOf, treeOf, type Viewpoint } from "./view";

/** One thing on the globe, as scripts/pack-earth.mjs has placed it. */
type Stand = {
  place: Vector;
  /** In heights of a tree. */
  size: number;
  /** How much room there is around it, in kilometres. */
  spacing: number;
  /** Any number, so that no two of them do the same at the same time. */
  chance: number;
};

const EARTH = 6371;
/** Clouds come from the west, in this many seconds for one radian, and are this high above the ground. */
const DRIFT = 260;
const CLOUDS_AT = 0.075;

export const isWater = (thing: Thing) => thing === "boat" || thing === "whale" || thing === "wave";
export const isSky = (thing: Thing) => thing === "cloud";

const standsOf = (numbers: number[]): Stand[] =>
  Array.from({ length: numbers.length / 4 }, (_, i) => {
    const [lng, lat, size, level] = numbers.slice(4 * i, 4 * i + 4) as [number, number, number, number];
    const place = vectorOf({ lng: lng / 10, lat: lat / 10 });
    return { place, size: size / 20, spacing: SPACINGS[level] as number, chance: (i * 0.618) % 1 };
  });

export const SCENERY = Object.entries(list).map(([thing, numbers]) => ({
  thing: thing as Thing,
  stands: standsOf(numbers),
}));

/** 0 up to the first value, 1 from the second, and softly from one to the other. */
function rise(from: number, to: number, value: number): number {
  const share = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return share * share * (3 - 2 * share);
}

type Window = { width: number; height: number };

/** How far from the middle of the view anything can still be seen, in radians. What is high shows above the horizon. */
function reachOf({ x, y, size, height }: Viewpoint, window: Window): number {
  const far = 1 + height;
  const horizon = Math.acos(1 / far) + 0.35;
  const corner = Math.hypot(Math.max(x, window.width - x), Math.max(y, window.height - y)) + 100;
  const slope = 1 + (corner / (size * height)) ** 2;
  const rest = far * far - slope * (far * far - 1);
  return rest < 0 ? horizon : Math.min(horizon, Math.acos(Math.min(far - (far - Math.sqrt(rest)) / slope, 1)));
}

/** Six numbers for each one that is to be drawn: where it is, how large, how far it is turned, and how high above the ground. */
export const PLACED = 6;

/**
 * Those of one kind that can be seen from here. The larger the globe, the more of them stand between those that are always
 * there, so that they are never too close to one another.
 */
export function placed(thing: Thing, stands: Stand[], view: Viewpoint, window: Window, seconds: number): number[] {
  const { size, camera } = view;
  const tree = treeOf(size);
  const limit = Math.cos(reachOf(view, window));
  // From close by, clouds would hide the cities.
  const cover = 1 - rise(1.3, 2, (2 * size) / Math.min(window.width, window.height));
  if (isSky(thing) && !cover) return [];
  const list: number[] = [];
  for (const { place, size: own, spacing, chance } of stands) {
    const grown = isSky(thing) ? cover : rise(0.96, 1.1, spacing / EARTH / (1.4 * tree));
    // Too small to be more than a speck, and those after it are even closer to one another.
    if (grown < 0.2) break;
    let [at, share, turn, lift] = [place, grown, chance * 2 * Math.PI, 0];
    if (isSky(thing)) {
      const angle = (seconds * (0.7 + 0.5 * chance)) / DRIFT;
      const [cos, sin, [x, y, z]] = [Math.cos(angle), Math.sin(angle), place];
      at = [cos * x + sin * z, y, cos * z - sin * x];
      [turn, lift] = [0, CLOUDS_AT];
    }
    if (dot(at, camera) < limit) continue;
    // Whatever has a front shows it.
    if (isWater(thing) || thing === "hill") turn = 0.7 * chance - 0.35;
    if (isWater(thing)) lift = 0.05 * Math.sin(1.6 * seconds + 40 * chance) * tree;
    if (thing === "wave") {
      // A wave comes and goes, each in its own time.
      const moment = (seconds * 0.13 + 7 * chance) % 1;
      [share, lift] = [grown * rise(0, 0.2, moment) * (1 - rise(0.4, 0.55, moment)), 0];
      if (!share) continue;
    }
    list.push(...at, own * share * tree, turn, lift);
  }
  return list;
}

/** How far below the land its ground is. */
export const floorOf = (thing: Thing, size: number) => (isWater(thing) ? -slabOf(size) : 0);
