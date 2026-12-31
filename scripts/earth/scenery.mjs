// Decides where mountains, trees and everything else stand.
import { CUBE, noiseCube } from "../../src/features/globe/noise.ts";
import { SPACINGS } from "../../src/features/globe/spacings.ts";
import { blur, rad, read, widthOf } from "./grid.mjs";

/** Waves need more room than trees. */
const CLOSEST_WAVES = 205;
const KM2_OF_EARTH = 5.1e8;
const EARTH = 6371;

// Each ship and each whale has a part of the sea to itself. Longitude and latitude.
const AFLOAT = {
  boats: [
    ...[
      [-64, 31],
      [-16, -10],
      [6, -33],
      [70, 1],
      [89, -10],
      [150, 23],
      [-150, 36],
      [-116, -13],
      [176, -23],
      [18, 34.5],
    ],
    ...[
      [-89, 25],
      [135, 5],
      [-46, 8],
      [-75, 15],
      [5, 41],
      [33, 34],
      [-162, 6],
      [165, -34],
      [58, -30],
      [-88, -40],
    ],
  ],
  freighters: [
    [-45, 42],
    [62, -27],
    [116, 15],
    [-128, 21],
    [172, 37],
    [-30, 17],
    [2, 57],
    [60, 12],
    [-96, -28],
    [-5, 46],
  ],
  liners: [
    [-33, 27],
    [40, -48],
    [-138, 52],
    [152, -46],
    [-172, 14],
    [100, -28],
  ],
  whales: [
    [-36, 57],
    [-22, -36],
    [-52, 22],
    [82, -38],
    [158, 47],
    [-142, -36],
    [-176, -4],
    [108, -18],
    [0, -57],
    [-108, 4],
    [3, 70],
    [-52, -48],
  ],
  icebergs: [
    [-52, 63],
    [-20, -66],
    [-60, 72.5],
    [40, -63],
    [100, -62],
    [160, -65],
    [-110, -67],
    [-160, -68],
    [-150, 74],
    [60, 77],
    [-8, 74],
    [150, 76],
    [-48, 52],
  ],
};
/** Longitude and latitude, and whether there is smoke above it. */
const VOLCANOES = [
  ...[
    ["Kilimanjaro", 37.35, -3.07],
    ["Ararat", 44.3, 39.7],
    ["Rainier", -121.76, 46.85],
    ["Cotopaxi", -78.44, -0.68],
  ],
  ...[
    ["Pico de Orizaba", -97.27, 19.03],
    ["Osorno", -72.5, -41.1],
    ["Ruapehu", 175.57, -39.28],
    ["Teide", -16.6, 28.28],
  ],
  ...[
    ["Etna", 15, 37.7, true],
    ["Hekla", -19, 64.2, true],
    ["Mauna Loa", -155.6, 19.47, true],
    ["Merapi", 110.44, -7.54, true],
  ],
  ...[
    ["Klyuchevskaya Sopka", 160.6, 56.06, true],
    ["Mount Cameroon", 9.17, 4.6, true],
    // It really stands a little further west, where the toy Earth has no land.
    ["Erebus", 168.6, -77.8, true],
  ],
];
/**
 * What some places are known for. It is as large as the first number says, and stands there before anything that is more
 * common can take its place.
 */
const KNOWN_FOR = {
  oasis: [
    1.15,
    ...[
      ["Siwa", 25.5, 29.2],
      ["Timimoun", 0.2, 29.3],
      ["Kufra", 23.3, 24.2],
      ["Al-Ahsa", 49.4, 25.4],
      ["Bilma", 13, 18.7],
      ["Atar", -13, 20.5],
    ],
    ...[
      ["Tozeur", 8.1, 33.9],
      ["Liwa", 53.8, 23.1],
      ["Dakhla", 29, 25.5],
      ["Najran", 44.2, 17.5],
      ["Bam", 58.4, 29.1],
      ["Palmyra", 38.3, 34.5],
    ],
  ],
  cactuses: [
    1.15,
    ...[
      ["Sonora", -110.5, 29.5],
      ["Arizona", -112.5, 33.2],
      ["Chihuahua", -104, 28.5],
      ["San Luis Potosí", -101, 23],
    ],
    ...[
      ["Tehuacán", -97.4, 18],
      ["Guajira", -72.2, 11],
      ["Caatinga", -40, -9],
      ["Atacama", -69, -22.5],
      ["Salta", -65.7, -24.8],
    ],
  ],
  olives: [
    1,
    ...[
      ["Andalusia", -4.6, 37.8],
      ["Alentejo", -7.9, 38.2],
      ["Puglia", 16.6, 40.9],
      ["Provence", 5.6, 43.8],
    ],
    ...[
      ["Messenia", 22.3, 37.4],
      ["Thessaly", 22.2, 39.5],
      ["Ayvalık", 28.2, 38.9],
      ["Sfax", 10, 35.4],
      ["Kabylia", 4.6, 36.3],
      ["Galilee", 35.7, 32.4],
    ],
  ],
  cherries: [
    1.05,
    ["Yoshino", 135.6, 34.8],
    ["Chichibu", 139.4, 36.1],
    ["Kitakami", 140.6, 39.4],
    ["Gyeongju", 128.4, 36],
  ],
  maples: [
    1.05,
    ["Vermont", -72.8, 44],
    ["Québec", -71.5, 46.8],
    ["Ontario", -79, 45.3],
    ["Michigan", -84.8, 44.5],
    ["New Brunswick", -66.4, 46.4],
  ],
  savanna: [
    1.15,
    ["Serengeti", 34.6, -2.4],
    ["Tsavo", 38.6, -2.6],
    ["Okavango", 23.4, -19.4],
    ["Kruger", 31.4, -24],
    ["Etosha", 16.4, -18.9],
    ["Chad", 17, 11],
  ],
  baobabs: [
    1.15,
    ...[
      ["Morondava", 45, -20.2],
      ["Senegal", -14.8, 14.3],
      ["Tarangire", 36.2, -4.7],
      ["Limpopo", 29, -22.4],
      ["Zambezi", 29, -16.5],
    ],
    ...[
      ["Luangwa", 32, -12],
      ["Kordofan", 29.5, 12.8],
      ["Mali", -5, 13.8],
      ["Kimberley", 126, -16.5],
    ],
  ],
  karst: [
    1.3,
    ["Guilin", 110.4, 25],
    ["Guizhou", 106.8, 25.6],
    ["Hạ Long", 106.6, 21.6],
    ["Vang Vieng", 102.6, 18.9],
    ["Phong Nha", 105.8, 17.8],
    ["Phang Nga", 98.8, 8.9],
  ],
  terraces: [1.2, ["Yuanyang", 102.8, 23.1], ["Banaue", 121.1, 16.9], ["Java", 110.4, -7.2]],
};
/** Where the hills are towers of limestone, and where rice grows on them. West, south, east and north. */
const KARST = [103.5, 21, 112, 27.5];
const RICE = [
  [97, -10, 127, 21],
  [98, 21, 103.5, 26],
];
/** Where fields are typical, west, south, east and north: from France to the Ob, the prairies, the pampas and so on. */
const FARMLAND = [
  ...[
    [-2, 46.5, 24, 54],
    [24, 45.5, 62, 55],
    [62, 50, 84, 56],
    [-112, 36, -83, 53.5],
    [-65, -39, -55, -28],
  ],
  ...[
    [113, 32.5, 120, 40],
    [122, 42.5, 130, 48],
    [73, 25.5, 85, 32],
    [140, -37.5, 149, -32],
  ],
];
/** On this narrow island the heights around the mountains are too low to tell that there is snow on them. */
const SOUTHERN_ALPS = [167, -46, 172.6, -42];
const CLOUDS = 17;

let seed = 11;
/** Always the same numbers in the same order, so that making the list again changes nothing. */
const random = () => {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};
const isWithin = (lng, lat, [west, south, east, north]) => lng > west && lng < east && lat > south && lat < north;

/**
 * For each kind of thing five numbers in a row: longitude and latitude in tenths, twenty times its size, its level, and how
 * far it is to the coast, in tens of kilometres.
 */
export function placeScenery({ shore, heights, green, ice }) {
  const ground = heights.map((height) => Math.max(height, 0));
  const high = blur(ground, 38);
  const squares = blur(
    ground.map((height) => height * height),
    38,
  );
  const rough = high.map((mean, i) => Math.sqrt(Math.max(squares[i] - mean * mean, 0)));
  const clouds = noiseCube();
  /** A pattern of broad patches, with numbers around a half. The other numbers say how often it repeats, and from where. */
  const pattern = (at, often, start) => {
    const [i, j, k] = at.map((part) => Math.floor((((part * often + start) % 1) + 1) * CUBE) % CUBE);
    return clouds[4 * ((k * CUBE + j) * CUBE + i)] / 255;
  };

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

  /** Two of a kind keep the distance of their kind, and others one that suits both. */
  function putIfFree(thing, level) {
    const at = vectorOf(thing.lng, thing.lat);
    const isFree = near(at).every((other) => {
      const room = Math.max(thing.room, thing.kind === other.kind ? 0 : (other.room + thing.room) / 2);
      return EARTH * Math.acos(Math.min(dot(at, other.at), 1)) > SPACINGS[level] * room;
    });
    if (isFree) put({ ...thing, level, at });
    return isFree;
  }

  /** The same, but it may move by up to 180 km to where there is room for it. */
  const putNearby = (thing, level) =>
    [0, 45, 90, 135, 180].some((km) =>
      Array.from({ length: km ? 16 : 1 }, (_, i) => (i * Math.PI) / 8).some((way) => {
        const lat = thing.lat + (km * Math.sin(way) * 360) / 40_075;
        const lng = thing.lng + (km * Math.cos(way) * 360) / 40_075 / Math.cos(lat * rad);
        return read(shore, lng, lat) > 30 && putIfFree({ ...thing, lng, lat }, level);
      }),
    );

  for (const [kind, places] of Object.entries(AFLOAT))
    for (const [lng, lat] of places)
      if (read(shore, lng, lat) < -40)
        put({ kind, lng, lat, size: 1.35, room: 1.15, level: 0, at: vectorOf(lng, lat) });
      else throw new Error(`There is no room for one of the ${kind} at ${lng}, ${lat}.`);
  for (const [name, lng, lat, isActive] of VOLCANOES)
    if (read(shore, lng, lat) > 0)
      put({
        ...{ kind: isActive ? "smokingVolcanoes" : "volcanoes", lng, lat, size: 1.05, room: 0.9, level: 1 },
        at: vectorOf(lng, lat),
      });
    else throw new Error(`${name} stands in the water.`);

  const mountains = mountainsOn();
  const known = Object.entries(KNOWN_FOR).flatMap(([kind, [size, ...places]]) =>
    places.map(([name, lng, lat]) => ({ kind, name, lng, lat, size, room: 1 })),
  );
  for (const [level, spacing] of SPACINGS.entries()) {
    // The highest mountains come first, so that they stand where they really are.
    for (const mountain of mountains) if (!mountain.isPlaced) mountain.isPlaced = putIfFree(mountain, level);
    // Only the largest mountains come before what a place is known for.
    if (!level) for (const thing of known) thing.isPlaced = SPACINGS.some((_, later) => putNearby(thing, later));
    for (let tries = Math.round((KM2_OF_EARTH / spacing ** 2) * 14); tries > 0; tries--) {
      const [lng, lat] = [random() * 360 - 180, Math.asin(random() * 2 - 1) / rad];
      const thing = read(shore, lng, lat) < 0 ? waveAt(lng, lat) : thingAt(lng, lat);
      if (thing && (thing.kind !== "waves" || spacing > CLOSEST_WAVES)) putIfFree({ ...thing, lng, lat }, level);
    }
  }

  const missing = known.filter(({ isPlaced }) => !isPlaced).map(({ kind, name }) => `the ${kind} of ${name}`);
  if (missing.length) throw new Error(`There is no room for ${missing.join(", ")}.`);

  const sky = [];
  while (sky.length < CLOUDS) {
    const [lng, lat] = [random() * 360 - 180, Math.asin((random() * 2 - 1) * 0.93) / rad];
    const at = vectorOf(lng, lat);
    if (sky.every((other) => Math.acos(dot(at, other.at)) > 0.62))
      sky.push({ kind: "clouds", lng, lat, size: 1.75 + 0.9 * random(), level: 0, at });
  }

  const list = {};
  for (const { kind, lng, lat, size, level } of [...things, ...sky].toSorted((a, b) => a.level - b.level)) {
    list[kind] ??= [];
    const inland = Math.min(Math.round(Math.abs(read(shore, lng, lat)) / 10), 40);
    list[kind].push(Math.round(lng * 10), Math.round(lat * 10), Math.round(size * 20), level, inland);
  }
  return list;

  /** Every place that is higher than all around it, the most mountainous ones first. */
  function mountainsOn() {
    const crest = blur(ground, 16);
    const width = widthOf(crest);
    const found = [];
    for (let row = 3; row < width / 2 - 3; row++)
      for (let x = 0; x < width; x++) {
        const i = row * width + x;
        const lat = 90 - ((row + 0.5) * 360) / width;
        const steep = rough[i];
        const isHighest = [-2, -1, 0, 1, 2].every((down) =>
          [-2, -1, 0, 1, 2].every((across) => crest[(row + down) * width + ((x + across + width) % width)] <= crest[i]),
        );
        const lng = ((x + 0.5) * 360) / width - 180;
        if (!isHighest || steep < 230) continue;
        const inland = read(shore, lng, lat);
        if (inland < 34) continue;
        const ground = { steep, height: high[i], wet: read(green, lng, lat), icy: read(ice, lng, lat), inland };
        const mountain = mountainAt(lng, lat, ground);
        if (mountain) found.push({ ...mountain, lng, lat, score: steep + 0.12 * high[i] });
      }
    return found.toSorted((a, b) => b.score - a.score);
  }

  function mountainAt(lng, lat, { steep, height, wet, icy, inland }) {
    const away = Math.abs(lat);
    if (icy > 0.35 || (away > 72 && wet < 0.8))
      return steep > 300 ? { kind: "glaciers", size: Math.min(0.75 + steep / 1500, 1.45), room: 1.3 } : null;
    // On a narrow island there is no room for a large one.
    const size = Math.min(0.85 + steep / 1050, 1.95, 0.6 + inland / 85);
    const isDry = wet < 0.4 && away < 48;
    const isKarst = isWithin(lng, lat, KARST);
    if (isWithin(lng, lat, SOUTHERN_ALPS)) return { kind: "alps", size, room: 1.12 };
    if ((height > 1000 && !isKarst) || away > 57) {
      const isSnowy = height > Math.max(3400 - 1900 * (away / 45) ** 2, 900);
      return { kind: isSnowy ? (isDry ? "highCrags" : "alps") : isDry ? "crags" : "highlands", size, room: 1.12 };
    }
    const kind = hillsAt(lng, lat, wet);
    return { kind, size: kind === "mesas" ? 0.9 : Math.min(size, 1.45), room: 1.2 };
  }

  function hillsAt(lng, lat, wet) {
    if (wet < 0.36) return "mesas";
    if (isWithin(lng, lat, [126, 31, 146, 42])) return "blossomHills";
    if (isWithin(lng, lat, KARST)) return "karst";
    if (RICE.some((region) => isWithin(lng, lat, region))) return "terraces";
    return wet < 0.62 ? "dryHills" : Math.abs(lat) > 40 || wet > 0.95 ? "darkHills" : "hills";
  }

  /** Small waves, far from every coast. */
  function waveAt(lng, lat) {
    if (read(shore, lng, lat) >= -190 || Math.abs(lat) >= 70) return null;
    return { kind: "waves", size: 0.75 + 0.6 * random(), room: 1.35 };
  }

  /** What fits this spot, how large it is there, and how much room it needs in comparison. */
  function thingAt(lng, lat) {
    const [inland, wet, icy] = [read(shore, lng, lat), read(green, lng, lat), read(ice, lng, lat)];
    const steep = read(rough, lng, lat);
    const away = Math.abs(lat);
    const chance = random();
    const at = vectorOf(lng, lat);
    // Where there are clearings in the woods, and which trees have a region to themselves.
    const [open, region] = [pattern(at, 2.6, 0), pattern(at, 1.7, 0.37)];
    const make = (kind, size, room) => ({ kind, size: size * (0.88 + 0.26 * random()), room });
    if (inland < 24 || icy > 0.35 || (lat < -60 && steep < 330) || (away > 72 && wet < 0.8)) return null;
    // Mountains stand there already.
    if (steep > 330) return null;

    const isAmerican = lng < -30;
    const isAustralian = isWithin(lng, lat, [112, -44, 154, -10]);
    const isNorthern = away > 57 || (away > 49 && (lng > 24 || lng < -50));
    const isFarmland = steep < 120 && wet > 0.36 && FARMLAND.some((area) => isWithin(lng, lat, area));
    if (isFarmland && chance > 0.72) return make("fields", 1.05, 1.3);
    if (isNorthern && wet > 0.6) {
      if (open > 0.54) return null;
      if (lat > 64.5) return make("snowyPines", 1, 1.15);
      if (steep > 100 && chance < 0.12) return make("darkHills", 0.95, 1.25);
      if (region < 0.42) return make("birches", 1, 1.15);
      const isGolden = lng > 95 ? region > 0.51 : region > 0.58 && (lng > 70 || lng < -95);
      return make(isGolden ? "larches" : region > 0.58 ? "tallPines" : "pines", 1, 1.15);
    }
    if (isNorthern) return chance < 0.25 ? make("steppe", 1, 1.4) : null;
    if (wet > 0.88 && away < 26) {
      if (inland < 120 && chance < 0.4) return make("palms", 1.12, 1.05);
      if (open > 0.57) return null;
      if (chance > 0.83) return make(isAmerican ? "trumpets" : "tulipTrees", 1.12, 1.1);
      return make("jungle", 1.1, 1.08);
    }
    if (steep > 130 && chance < 0.3) return make(hillsAt(lng, lat, wet), 0.95, 1.25);
    if (isWithin(lng, lat, [-10, 34, 38, 45]) && wet > 0.3 && wet < 0.86)
      return open > 0.56 ? null : make("olives", 0.95, 1.25);
    if (wet > 0.6) {
      if (isAustralian) return open > 0.58 ? null : make("gums", 1.08, 1.25);
      if (away < 24 && inland < 130 && chance < 0.35) return make("palms", 1.12, 1.1);
      if (open > 0.54) return null;
      if (isWithin(lng, lat, [-95, 38, -60, 50]) && chance < 0.4) return make("maples", 1, 1.2);
      if (isWithin(lng, lat, [126, 31, 146, 42]) && chance < 0.55) return make("cherries", 1, 1.15);
      return make(lat > 22 && region > 0.6 ? "tallPines" : "woods", 1, 1.18);
    }
    if (wet > 0.3 && away < 38) {
      if (isAustralian) return chance < 0.5 ? make(chance < 0.3 ? "gums" : "steppe", 1, 1.5) : null;
      if (lng > -18 && lng < 52 && lat < 16)
        return chance < 0.6 ? make(chance < 0.13 ? "baobabs" : "savanna", 1.08, 1.4) : null;
      if (isAmerican && lat < 33) return chance < 0.5 ? make(chance < 0.3 ? "cactuses" : "steppe", 1.05, 1.4) : null;
      return chance < 0.5 ? make(chance < 0.2 ? "savanna" : "steppe", 1, 1.5) : null;
    }
    if (wet > 0.3) return chance < 0.35 ? make(chance < 0.12 ? "woods" : "steppe", 0.95, 1.5) : null;
    // The deserts of the Americas are the only ones with cactuses.
    if (isAmerican) return away < 38 && chance < 0.6 ? make("cactuses", 1.1, 1.2) : null;
    if (isAustralian) return chance < 0.4 ? make(chance < 0.15 ? "mesas" : "steppe", 0.95, 1.5) : null;
    if (away > 40) return chance < 0.25 ? make("steppe", 0.95, 1.5) : null;
    if (chance < 0.42) return make("dunes", 1.3, 1.5);
    if (chance < 0.45) return make("oasis", 1.1, 1.5);
    return chance < 0.6 ? make("mesas", 0.85, 1.6) : null;
  }
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function vectorOf(lng, lat) {
  const [x, y] = [lng * rad, lat * rad];
  return [Math.sin(x) * Math.cos(y), Math.sin(y), Math.cos(x) * Math.cos(y)];
}
