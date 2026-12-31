import list from "./earth/scenery.json";
import { dice } from "./kit";
import type { Model } from "./nature";
import { SPACINGS } from "./spacings";
import { dot, type Vector, vectorOf } from "./sphere";
import { type Clearing, rise } from "./stands";
import { closeness, slabOf, treeOf, type Viewpoint } from "./view";

/** What stands together at one spot. */
type Group = {
  /** What is in its middle: one of these, and another one than in the groups next to it. */
  first: Model[];
  /** What stands around that: any of these. */
  others?: Model[];
  /** How many there are when the whole globe can be seen, and how many from close by. */
  few?: number;
  many?: number;
  /** How far apart they are, in heights of a tree. */
  apart?: number;
  /** How large the others are in comparison. */
  share?: number;
};

const GROUPS = {
  woods: {
    first: ["oak", "wideOak"],
    others: ["oak", "elm", "wideOak", "birch", "poplar"],
    few: 3,
    many: 7,
    apart: 0.5,
  },
  maples: { first: ["maple"], others: ["maple", "redMaple", "oak", "spruce", "birch"], few: 3, many: 7, apart: 0.5 },
  cherries: { first: ["cherry"], others: ["cherry", "elm", "oak", "bush"], few: 2, many: 5, apart: 0.52 },
  olives: {
    first: ["olive", "wideOak"],
    others: ["olive", "cypress", "cypress", "bush"],
    few: 2,
    many: 5,
    apart: 0.52,
  },
  pines: { first: ["spruce", "fir"], others: ["fir", "spruce"], few: 3, many: 8, apart: 0.42 },
  tallPines: { first: ["pine"], others: ["pine", "pine", "spruce", "bush"], few: 2, many: 6, apart: 0.48 },
  birches: {
    first: ["birch", "slimBirch"],
    others: ["slimBirch", "birch", "slimBirch", "bush"],
    few: 2,
    many: 6,
    apart: 0.46,
  },
  larches: {
    first: ["larch", "goldenBirch"],
    others: ["larch", "goldenBirch", "larch", "spruce"],
    few: 3,
    many: 7,
    apart: 0.44,
  },
  snowyPines: { first: ["snowyFir"], others: ["snowyFir", "fir", "snowyFir"], few: 3, many: 7, apart: 0.44 },
  jungle: { first: ["kapok", "jungle"], others: ["jungle", "kapok", "banana", "palm"], few: 3, many: 8, apart: 0.48 },
  trumpets: {
    first: ["goldenTrumpet", "pinkTrumpet"],
    others: ["jungle", "banana", "kapok"],
    few: 2,
    many: 6,
    apart: 0.52,
  },
  tulipTrees: {
    first: ["tulipTree"],
    others: ["jungle", "banana", "kapok", "tulipTree"],
    few: 2,
    many: 6,
    apart: 0.52,
  },
  fields: { first: ["wheat", "greens"], others: ["hayBales", "elm", "barn", "poplar"], many: 4, apart: 0.9 },
  palms: { first: ["palm"], others: ["palm", "bush", "palm"], few: 1, many: 4, apart: 0.55 },
  oasis: { first: ["datePalm"], others: ["datePalm", "shrub", "datePalm"], few: 1, many: 4, apart: 0.5 },
  savanna: { first: ["acacia"], others: ["acacia", "shrub", "shrub", "stones"], few: 1, many: 5, apart: 0.8 },
  baobabs: { first: ["baobab"], others: ["shrub", "acacia", "baobab", "shrub"], few: 1, many: 4, apart: 0.8 },
  gums: { first: ["gum"], others: ["gum", "shrub", "gum", "redStones"], few: 2, many: 5, apart: 0.6 },
  cactuses: {
    first: ["saguaro"],
    others: ["barrelCactus", "redStones", "saguaro", "shrub"],
    few: 1,
    many: 4,
    apart: 0.7,
  },
  steppe: { first: ["shrub", "stones"], others: ["shrub", "bush", "stones", "shrub"], few: 2, many: 5, apart: 0.62 },
  alps: {
    first: ["greatAlp", "wideAlp", "longAlp", "loneAlp", "twinAlp"],
    others: ["spruce", "fir"],
    many: 6,
    apart: 0.78,
    share: 0.5,
  },
  crags: {
    first: ["steppedCrag", "wideCrag", "greatCrag", "jaggedCrag"],
    others: ["stones", "shrub"],
    many: 3,
    apart: 0.9,
    share: 0.6,
  },
  highCrags: { first: ["highCrag", "wideHighCrag"], others: ["stones", "shrub"], many: 3, apart: 0.9, share: 0.6 },
  highlands: {
    first: ["greatHighland", "wideHighland", "longHighland"],
    others: ["oak", "bush", "stones"],
    many: 5,
    apart: 0.85,
    share: 0.5,
  },
  glaciers: { first: ["greatGlacier", "wideGlacier", "longGlacier"] },
  volcanoes: { first: ["volcano"], others: ["oak", "elm"], many: 4, apart: 0.85, share: 0.45 },
  smokingVolcanoes: { first: ["smokingVolcano"], others: ["stones", "bush"], many: 4, apart: 0.85, share: 0.6 },
  hills: { first: ["hills", "longHills"], others: ["oak", "elm", "wideOak"], many: 6, apart: 0.72, share: 0.44 },
  darkHills: {
    first: ["darkHills", "longDarkHills"],
    others: ["spruce", "fir", "elm"],
    many: 7,
    apart: 0.72,
    share: 0.44,
  },
  blossomHills: {
    first: ["darkHills", "hills"],
    others: ["cherry", "cherry", "elm"],
    few: 2,
    many: 6,
    apart: 0.72,
    share: 0.5,
  },
  dryHills: {
    first: ["dryHills", "longDryHills"],
    others: ["olive", "cypress", "shrub"],
    many: 6,
    apart: 0.72,
    share: 0.44,
  },
  karst: { first: ["karst", "longKarst"], others: ["jungle", "bush", "elm"], many: 5, apart: 0.8, share: 0.5 },
  terraces: {
    first: ["terraces", "wideTerraces"],
    others: ["palm", "jungle", "bush"],
    many: 5,
    apart: 0.8,
    share: 0.5,
  },
  mesas: { first: ["mesa", "buttes"], others: ["redStones", "shrub"], many: 3, apart: 0.7, share: 0.7 },
  dunes: { first: ["dunes", "longDunes"] },
  boats: { first: ["boat", "blueBoat"] },
  freighters: { first: ["freighter"] },
  liners: { first: ["liner"] },
  whales: { first: ["whale"] },
  icebergs: { first: ["iceberg", "brokenIceberg"] },
  waves: {
    first: ["bows", "ripples", "swell", "bows"],
    others: ["bow", "ripples", "bows"],
    many: 3,
    apart: 1.5,
    share: 0.75,
  },
  clouds: { first: ["cloud", "longCloud"] },
} satisfies Record<string, Group>;
export type Kind = keyof typeof GROUPS;

const AFLOAT: Kind[] = ["boats", "freighters", "liners", "whales", "icebergs", "waves"];
/** What has a front, and shows it: it is only turned a little. */
const UPRIGHT: Kind[] = [...AFLOAT, "dunes", "volcanoes", "smokingVolcanoes", "clouds"];
/** Mountains look best from their long side. */
const RANGES: Kind[] = [
  ...(["alps", "highlands", "crags", "highCrags", "glaciers"] as const),
  ...(["hills", "darkHills", "blossomHills", "dryHills", "karst", "terraces"] as const),
];
export const isFlat = (model: Model) => ["bow", "bows", "ripples", "swell"].includes(model);
export const isSky = (model: Model) => model === "cloud" || model === "longCloud";

/** One of a group. */
type Member = {
  model: Model;
  /** Where it is, seen from the middle of the group, in heights of a tree, and how far that is. */
  away: Vector;
  far: number;
  size: number;
  turn: number;
  /** From 0 to 1, a little cooler or warmer than the others. */
  tint: number;
  /** From which closeness on it is there. Below zero it always is. */
  from: number;
};

/** One group on the globe, as scripts/pack-earth.mjs has placed it. */
type Stand = {
  place: Vector;
  /** In heights of a tree. */
  size: number;
  /** How much room there is around it, in kilometres. */
  spacing: number;
  /** How far it is to the coast. */
  inland: number;
  /** Any number, so that no two of them do the same at the same time. */
  chance: number;
  members: Member[];
};

const EARTH = 6371;
/** Clouds come from the west, in this many seconds for one radian, and are this high above the ground. */
const DRIFT = 260;
const CLOUDS_AT = 0.075;

const among = <T>(choices: T[], share: number) => choices[Math.floor(share * choices.length)] as T;

/** How far the waves are turned there. It changes slowly, so that those near each other run with the same wind. */
const windAt = ([x, y, z]: Vector) => 0.45 * Math.sin(2.2 * x + 1.7 * y - 2.6 * z);

/** Who belongs to a group: each one a little further from the middle, and in another direction than the one before. */
function membersOf(kind: Kind, middle: Model, place: Vector, seed: number): Member[] {
  const { first, others = first, few = 1, many = few, apart = 0, share = 0.8 }: Group = GROUPS[kind];
  const roll = dice(seed + 1);
  roll();
  // Two directions along the ground. Exactly at a pole any two would do.
  const along = Math.hypot(place[0], place[2]) || 1;
  const east: Vector = [place[2] / along, 0, -place[0] / along];
  const north: Vector = [-place[1] * east[2], along, place[1] * east[0]];
  const start = roll() * 2 * Math.PI;
  // Some groups are smaller than others.
  const count = Math.max(few, Math.round(many * (0.5 + 0.5 * roll())));
  const isWave = kind === "waves";
  return Array.from({ length: count }, (_, i) => {
    const angle = start + i * 2.4;
    const far = i ? apart * Math.sqrt(i) * (0.85 + 0.35 * roll()) + (share < 0.7 ? apart * 0.6 : 0) : 0;
    // Waves lie beside each other rather than behind each other.
    const [x, y] = [far * Math.cos(angle) * (isWave ? 1.25 : 1), far * Math.sin(angle) * (isWave ? 0.7 : 1)];
    const isFree = !UPRIGHT.includes(kind) && !RANGES.includes(kind);
    return {
      ...{ model: i ? among<Model>(others, roll()) : middle, far },
      away: place.map((_, axis) => x * (east[axis] as number) + y * (north[axis] as number)) as Vector,
      size: i ? share * (0.72 + 0.5 * roll()) : 1,
      turn: isWave
        ? windAt(place) + 0.24 * (roll() - 0.5)
        : isFree || i
          ? roll() * 2 * Math.PI
          : (RANGES.includes(kind) ? 1.1 : 0.7) * (roll() - 0.5),
      tint: roll(),
      from: i < few ? -1 : (i - few + 0.3) / (many - few),
    };
  });
}

/** The one of which the next example is the furthest away. */
function rarestOf(choices: Model[], place: Vector, stands: Stand[]): Model {
  const nearest = choices.map((model) =>
    stands.reduce(
      (most, { place: other, members }) => (members[0]?.model === model ? Math.max(most, dot(place, other)) : most),
      -2,
    ),
  );
  return choices[nearest.indexOf(Math.min(...nearest))] as Model;
}

function standsOf(kind: Kind, numbers: number[]): Stand[] {
  const stands: Stand[] = [];
  for (let i = 0; i < numbers.length / 5; i++) {
    const [lng, lat, size, level, inland] = numbers.slice(5 * i, 5 * i + 5) as [number, number, number, number, number];
    const place = vectorOf({ lng: lng / 10, lat: lat / 10 });
    const middle = rarestOf(GROUPS[kind].first, place, stands);
    stands.push({
      ...{ place, size: size / 20, spacing: SPACINGS[level] as number, inland: inland * 10, chance: (i * 0.618) % 1 },
      members: membersOf(kind, middle, place, i * 31 + lng + lat),
    });
  }
  return stands;
}

export const SCENERY = Object.entries(list).map(([kind, numbers]) => ({
  kind: kind as Kind,
  stands: standsOf(kind as Kind, numbers),
}));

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

/** How many heights of a tree there are from one group to the next. The closer they are seen, the more room they get. */
const roomOf = (size: number) => 1.4 * Math.max(size / 400, 1) ** 0.36;

/**
 * Eight numbers for each thing that is to be drawn: where it is and its tint, and then how large it is, how far it is
 * turned, how high it is above its ground, and how high that is above the land.
 */
export const PLACED = 8;

/** How much is left of something this large, in radians, at a place where one of these may be: nothing in its middle. */
function leftBeside(clearings: Clearing[], place: Vector, large: number): number {
  let left = 1;
  for (const { at, reach } of clearings) {
    const far = Math.hypot(place[0] - at[0], place[1] - at[1], place[2] - at[2]);
    if (far < reach + large) left = Math.min(left, rise(reach, reach + large, far));
  }
  return left;
}

/**
 * Everything that can be seen from here, sorted by its shape. The smaller the globe, the fewer groups stand on it, so that
 * they are never too close to one another. In the clearings there is nothing.
 */
export function placed(
  view: Viewpoint,
  window: Window,
  seconds: number,
  clearings: Clearing[] = [],
): Map<Model, number[]> {
  const { size, camera } = view;
  const [tree, close] = [treeOf(size), closeness(size)];
  const limit = Math.cos(reachOf(view, window));
  // From close by, clouds would hide the cities.
  const cover = 1 - rise(1.3, 2, (2 * size) / Math.min(window.width, window.height));
  const lists = new Map<Model, number[]>();

  for (const { kind, stands } of SCENERY) {
    const [isCloud, isAfloat] = [kind === "clouds", AFLOAT.includes(kind)];
    if (isCloud && !cover) continue;
    const ground = isAfloat ? -slabOf(size) : 0;
    const isWide = RANGES.includes(kind) || kind === "volcanoes" || kind === "smokingVolcanoes";
    for (const { place, size: own, spacing, inland, chance, members } of stands) {
      const grown = isCloud ? cover : rise(0.96, 1.1, spacing / EARTH / (roomOf(size) * tree));
      // Too small to be more than a speck, and those after it are even closer to one another.
      if (grown < 0.2) break;
      let [at, share, lift] = [place, grown * own * tree, 0];
      if (isCloud) {
        const angle = (seconds * (0.7 + 0.5 * chance)) / DRIFT;
        const [cos, sin, [x, y, z]] = [Math.cos(angle), Math.sin(angle), place];
        at = [cos * x + sin * z, y, cos * z - sin * x];
        lift = CLOUDS_AT;
      }
      if (dot(at, camera) < limit) continue;
      if (kind === "waves") {
        // A wave comes and goes, each in its own time.
        const moment = (seconds * 0.11 + 7 * chance) % 1;
        share *= rise(0, 0.2, moment) * (1 - rise(0.5, 0.7, moment));
        if (!share) continue;
      } else if (isAfloat) lift = 0.04 * Math.sin(1.5 * seconds + 40 * chance) * tree;
      const unit = tree * own;
      // Where the land is narrow, a mountain is smaller from close by, so that it does not stand in the sea.
      if (isWide) share *= 1 - rise(0, 0.5, close) * (1 - Math.min(Math.max(inland / (1.2 * unit * EARTH), 0.42), 1));
      for (const { model, away, far, size: part, turn, tint, from } of members) {
        let there = from < 0 ? 1 : rise(from, from + 0.3, 1.3 * close);
        // The others come later, so none of them is there yet either.
        if (!there) break;
        // Nothing stands in the sea. From closer by a group is smaller, so there is room for more of it.
        there *= 1 - rise(0.75 * inland, inland, far * unit * EARTH);
        if (!there) continue;
        const [x, y, z] = [at[0] + unit * away[0], at[1] + unit * away[1], at[2] + unit * away[2]];
        const left = isCloud ? 1 : leftBeside(clearings, [x, y, z], 0.6 * share * part);
        if (!left) continue;
        const long = Math.hypot(x, y, z);
        const list = lists.get(model) ?? [];
        if (!list.length) lists.set(model, list);
        list.push(x / long, y / long, z / long, tint, share * part * there * left, turn, lift, ground);
      }
    }
  }
  return lists;
}
