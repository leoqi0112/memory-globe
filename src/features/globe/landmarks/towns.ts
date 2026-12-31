import type { City } from "@/domain/city";
import { bar, block, type Colour, dice, each, gable, type Mesh, put, turned } from "../kit";
import type { Model } from "../nature";
import {
  bunting,
  bus,
  camel,
  car,
  curvedRoof,
  DARK,
  dome,
  GOLD,
  GRASS,
  ground,
  pale,
  rickshaw,
  rock,
  row,
  SAND,
  stall,
  strip,
  TURN,
  toned,
  tower,
  trees,
  WHITE,
} from "./parts";
import {
  adobeChurch,
  arches,
  campanile,
  church,
  clockTower,
  decoTower,
  flatHouse,
  glassTowers,
  gopuram,
  house,
  keep,
  lighthouse,
  meru,
  mosque,
  mudMosque,
  mughalMosque,
  onionChurch,
  PRAYER_FLAGS,
  pagoda,
  roundTower,
  shikhara,
  squareMinaret,
  stupa,
  townHall,
  twinTowers,
  watchfulStupa,
} from "./town-parts";

type Roll = () => number;
type Plan = {
  land: Colour;
  soil?: Colour;
  street: Colour;
  /** One of its houses. The row says how far behind it stands: 0 in front, 2 behind all others. */
  house: (roll: Roll, row: number) => Mesh;
  /** What can be seen from afar. Towns of the same style take turns. */
  hearts: (() => Mesh)[];
  trees: Model[];
  /** What moves or stands on the street. */
  life: (() => Mesh)[];
  /** Hills or mountains, in place of the last row of houses. */
  behind?: (roll: Roll) => Mesh;
  /** The colour of the sea, the lake or the river that a town can have in front of it. */
  water?: Colour;
};

const pick = <T>(roll: Roll, options: readonly T[]): T => options[Math.floor(roll() * options.length)] as T;
const between = (roll: Roll, low: number, high: number) => low + (high - low) * roll();

const RIVER = 0x3fa9e0;
const SEA = 0x35b6e4;
const LAGOON = 0x3fd0e0;
const ASPHALT = 0xcdd3dd;
const PAVED = 0xe8dcc6;

// ---- What several regions share

const hills =
  (colour: Colour, foot: Colour, high: number) =>
  (roll: Roll): Mesh => [
    ...put(
      rock(foot, 10, 1 + Math.floor(90 * roll()), [0.23, 0], [0.16, 0.6 * high, colour], [0, high]),
      [-0.21, 0, -0.27],
      [1, 1, 0.72],
    ),
    ...put(
      rock(foot, 10, 1 + Math.floor(90 * roll()), [0.25, 0], [0.17, 0.62 * high, colour], [0, 1.25 * high]),
      [0.12, 0, -0.33],
      [1, 1, 0.6],
    ),
  ];
const peaks =
  (stone: Colour, high: number) =>
  (roll: Roll): Mesh => {
    const peak = (wide: number, tall: number) =>
      rock(
        stone,
        9,
        1 + Math.floor(90 * roll()),
        [wide, 0],
        [0.62 * wide, 0.42 * tall],
        [0.34 * wide, 0.7 * tall, WHITE],
        [0, tall],
      );
    return [
      ...put(peak(0.21, high), [-0.24, 0, -0.25]),
      ...put(peak(0.24, 1.2 * high), [0.02, 0, -0.32]),
      ...put(peak(0.2, 0.92 * high), [0.26, 0, -0.26]),
    ];
  };

const market = (): Mesh => [
  ...put(stall(0xe8443a, 0xffa32c), [-0.12, 0, 0.0]),
  ...stall(0x2f7fe0, 0xe8443a),
  ...put(stall(0x3fae5a, 0xffd23f), [0.12, 0, 0]),
];

const cars = (first: Colour, second: Colour) => (): Mesh => [
  ...put(car(first, WHITE), [-0.13, 0, 0.018]),
  ...put(car(second, WHITE), [0.12, 0, -0.018], 1, Math.PI),
];
const tram = (colour: Colour) => (): Mesh => [
  ...put(block(DARK, [0.2, 0.012, 0.04]), [0, 0, 0]),
  ...put(
    flatHouse(colour, [0.22, 0.06, 0.05], { across: 7, up: 1, share: 0.66, trim: WHITE, colour: 0xdff1fa }),
    [0, 0.01, 0],
  ),
];
const rickshaws = (body: Colour, roof: Colour) => (): Mesh => [
  ...put(rickshaw(body, roof), [-0.09, 0, 0.012]),
  ...put(rickshaw(body, roof), [0.1, 0, -0.012], 1, Math.PI),
];
const animals = (): Mesh => [...put(camel(), [-0.08, 0, 0], 0.95), ...put(camel(), [0.09, 0, 0.01], 0.85)];

// ---- Houses

const gabled =
  (walls: Colour[], roofs: Colour[], high: [number, number], more: Parameters<typeof house>[3] = {}) =>
  (roll: Roll, at: number) =>
    house(
      pick(roll, walls),
      pick(roll, roofs),
      [between(roll, 0.13, 0.165), between(roll, ...high) * (1 + 0.16 * at), 0.12],
      { isTurned: roll() < 0.45, door: 0x7a4f3a, ...more },
    );
const boxes =
  (walls: Colour[], high: [number, number], more: Parameters<typeof flatHouse>[2] = {}, awnings: Colour[] = []) =>
  (roll: Roll, at: number) =>
    flatHouse(pick(roll, walls), [between(roll, 0.125, 0.165), between(roll, ...high) * (1 + 0.2 * at), 0.125], {
      door: 0x7a4f3a,
      ...(at === 0 && awnings.length ? { awning: pick(roll, awnings) } : {}),
      ...more,
    });
/** Shops in front and offices behind them. */
const downtown = (front: (roll: Roll, at: number) => Mesh, glass: Colour[]) => (roll: Roll, at: number) => {
  if (at < 2) return front(roll, at);
  const high = between(roll, 0.26, 0.42);
  return flatHouse(pick(roll, glass), [0.11, high, 0.1], {
    across: 3,
    up: Math.round(high / 0.045),
    share: 0.66,
    colour: 0xc8e6f5,
    trim: WHITE,
  });
};

const PASTEL = [0xffb48f, 0xffd97a, 0x9fdcc4, 0xa9c9f2, 0xf6a9b8, 0xfff0d4];
const CREAM = [0xfff1d8, 0xf6e2bf, 0xfbe9e0, 0xf3d9b4];

const verandah = (wall: Colour, roof: Colour, isRaised = false): Mesh => {
  const low = isRaised ? 0.035 : 0;
  return [
    ...(isRaised ? row(4, [-0.066, 0, 0.05], [0.066, 0, 0.05], () => block(0x9a6a48, [0.01, 0.035, 0.01])) : []),
    ...put(house(wall, roof, [0.155, 0.075, 0.1], { across: 3, up: 1, share: 0.5, rise: 0.5, door: 0x5f7f8f }), [
      0,
      low,
      -0.012,
    ]),
    ...put(block(toned(roof, 1.08), [0.165, 0.008, 0.045]), [0, low + 0.062, 0.058]),
    ...put(block(0xc79a6a, [0.16, 0.007, 0.045]), [0, low, 0.056]),
    ...row(4, [-0.074, low, 0.074], [0.074, low, 0.074], () => block(WHITE, [0.007, 0.064, 0.007])),
  ];
};
/** A house on stilts, whose steep roof reaches far beyond its walls. */
const onStilts = (wall: Colour, roof: Colour): Mesh => [
  ...[-1, 1].flatMap((x) =>
    [-1, 1].flatMap((z) => put(block(0x7a5236, [0.012, 0.05, 0.012]), [0.052 * x, 0, 0.04 * z])),
  ),
  ...put(house(wall, roof, [0.125, 0.06, 0.09], { across: 3, up: 1, share: 0.5, rise: 0 }), [0, 0.05, 0]),
  ...put(gable(roof, toned(wall, 0.9), [0.165, 0.085, 0.14]), [0, 0.104, 0]),
  ...each(4, (i) => put(block(0x9a6a48, [0.03, 0.012 * (4 - i), 0.012]), [0.03, 0, 0.05 + 0.012 * i])),
];
const yurt = (door: Colour): Mesh => [
  ...turned(
    0xfaf5ea,
    14,
    [0.07, 0],
    [0.072, 0.055, 0xe2d8c4],
    [0.074, 0.056, 0xe2d8c4],
    [0.074, 0.062, 0xfaf5ea],
    [0.022, 0.098, 0xd98a4c],
    [0.02, 0.106],
    [0, 0.108],
  ),
  ...put(turned(door, 14, [0.0725, 0], [0.0732, 0.008]), [0, 0.026, 0]),
  ...put(block(door, [0.03, 0.05, 0.01]), [0, 0, 0.069]),
];
/** Walls that lean inwards, dark windows with a frame, and a roof on which flags hang. */
const mountainHouse = (roll: Roll, at: number): Mesh => {
  const high = between(roll, 0.1, 0.13) * (1 + 0.16 * at);
  return [
    ...block(0xfbf6ea, [0.155, high, 0.125], { narrow: 0.92, top: 0xc9a67e }),
    ...arches(3, 0.13, 0.55 * high, 0.036, 0.0615, 0x7a3a34, 0.44),
    ...put(arches(3, 0.1, 0.55 * high, 0.036, 0.0765, 0x7a3a34, 0.44), [0, 0, 0], 1, Math.PI / 2),
    ...put(block(0xa5382f, [0.15, 0.016, 0.122]), [0, high - 0.004, 0]),
    ...put(block(GOLD, [0.154, 0.006, 0.126]), [0, high + 0.012, 0]),
  ];
};
const clayHouse = (roll: Roll, at: number): Mesh => {
  const [wall, high] = [pick(roll, [0xdba56c, 0xcf955c, 0xe3b27c]), between(roll, 0.085, 0.125) * (1 + 0.15 * at)];
  return [
    ...block(wall, [0.15, high, 0.12], { narrow: 0.96 }),
    ...[-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z) => put(tower(wall, [0.012, 0], [0, 0.03]), [0.062 * x, high, 0.048 * z])),
    ),
    ...row(4, [-0.05, 0.8 * high, 0.058], [0.05, 0.8 * high, 0.058], () =>
      bar(0x7a5236, [0, 0, 0], [0, 0, 0.018], 0.007),
    ),
    ...arches(1, 0.05, 0, 0.055, 0.0612, 0x6b4630, 0.7),
    ...arches(2, 0.12, 0.42 * high, 0.025, 0.0606, 0x6b4630, 0.16),
  ];
};

// ---- The regions

const plans = {
  central: {
    land: GRASS,
    street: PAVED,
    house: gabled([0xfff1d8, 0xf6cf9a, 0xf3b9a0, 0xe7edf0, 0xf0dc9a], [0xc9604a, 0xb5523f, 0x8f5a4a], [0.1, 0.135], {
      rise: 0.95,
      chimney: 0xb5654a,
    }),
    hearts: [() => church(0xf3e6cc, 0xb5523f, 0x5f7fa8), () => townHall(0xf6d79a, 0xb5523f, 0x5fae94)],
    trees: ["oak", "elm", "poplar"],
    life: [tram(0xe8443a), cars(0x2f7fe0, 0xffc53d)],
    water: RIVER,
  },
  alpine: {
    land: GRASS,
    street: PAVED,
    house: gabled([0xc08552, 0xd29a63, 0xfff1d8], [0x7a4f3a, 0x8f5a42], [0.085, 0.11], {
      rise: 0.6,
      isTurned: true,
      door: 0x5f3c2c,
      colour: 0xfff0c0,
    }),
    hearts: [() => church(WHITE, 0x8f5a42, 0xc9604a, { high: 0.26, tip: 0.3 })],
    trees: ["fir", "spruce"],
    life: [cars(0xe8443a, 0xf1ead8), tram(0xffc53d)],
    behind: peaks(0x8296b8, 0.42),
    water: RIVER,
  },
  british: {
    land: 0x86cf5a,
    street: ASPHALT,
    house: gabled([0xc46b4e, 0xb85d45, 0xe8dcc6, 0xd98a68], [0x6b7a98, 0x5f6b86], [0.105, 0.13], {
      rise: 0.75,
      chimney: 0xc46b4e,
      door: 0x2f6f5a,
      colour: 0xe4f1f8,
    }),
    hearts: [
      () => clockTower(0xd9b98c, 0xf6e8cc, 0x5f7f98),
      () => church(0xd6c6a8, 0x6b7a98, 0x7f8fa8, { high: 0.36, tip: 0.1 }),
    ],
    trees: ["oak", "elm", "birch"],
    life: [() => bus(0xe8443a), cars(0x2f8f6a, 0xf1ead8)],
    water: RIVER,
  },
  mediterranean: {
    land: 0xb5d45e,
    street: 0xf0dfc0,
    house: gabled([0xffe3b3, 0xffc48f, 0xfff5e2, 0xf6b08c, 0xf9d27c], [0xd9714a, 0xe08455, 0xc9623f], [0.1, 0.15], {
      rise: 0.34,
      door: 0x4f8a5c,
      colour: 0x5f9a7c,
    }),
    hearts: [() => campanile(0xffeed2, 0xe39a6c)],
    trees: ["cypress", "olive", "cypress"],
    life: [cars(0xe8443a, 0x7fd0c8), market],
    water: SEA,
  },
  nordic: {
    land: 0x8ccf66,
    street: ASPHALT,
    house: gabled([0xd9534a, 0xf2c14e, 0x4f86c6, 0xfaf5ea, 0xe07b4a], [0x55617d, 0x6b5a5a], [0.095, 0.13], {
      rise: 0.85,
      chimney: 0xb5654a,
      door: WHITE,
      colour: 0xe8f3fa,
    }),
    hearts: [() => church(0xfdfaf2, 0x55617d, 0x4a5673, { high: 0.27, tip: 0.36 })],
    trees: ["spruce", "birch", "spruce"],
    life: [cars(0x3d6fb8, 0xe8443a)],
    water: 0x3a92d0,
  },
  arctic: {
    land: 0xf3f8ff,
    soil: 0x8fa3c4,
    street: 0xd9e5f4,
    house: gabled([0xe0483f, 0x3f86d0, 0xffc53d, 0x3fa878], [0xf8fbff], [0.08, 0.105], {
      rise: 0.75,
      door: WHITE,
      colour: 0xfff0c0,
    }),
    hearts: [() => church(0xd9534a, 0xf8fbff, 0x55617d, { high: 0.22, tip: 0.24 })],
    trees: ["snowyFir"],
    life: [cars(0xffc53d, 0xe8443a)],
    behind: peaks(0x8fa3c8, 0.34),
    water: 0x4a9fd8,
  },
  eastern: {
    land: 0x97cf62,
    street: 0xdfe0e4,
    house: gabled([0xf6d27a, 0xa9cfe8, 0xf3b7a4, 0xe9efe0, 0xb9dcae], [0x4f8f6d, 0xb85d45, 0x6b7a98], [0.115, 0.15], {
      rise: 0.42,
    }),
    hearts: [() => onionChurch(0xfdfbf4, [GOLD, 0xf0a828]), () => onionChurch(0xbfe0f0, [0x3f78c8, 0x6aa0e0])],
    trees: ["birch", "spruce", "poplar"],
    life: [tram(0xe05a4a), cars(0xe8443a, 0xf1ead8)],
    water: RIVER,
  },
  american: {
    land: GRASS,
    street: ASPHALT,
    house: downtown(
      boxes(
        [0xc9694b, 0xb85d45, 0xd98a5f, 0xe7d5b5],
        [0.11, 0.16],
        { colour: 0xf4ead8 },
        [0x3f8f63, 0xe8443a, 0x3d6fb8],
      ),
      [0x6fa8d8, 0x7f93b8, 0xb7d3ea, 0xe0b98a],
    ),
    hearts: [() => decoTower(0xe9d6b4, 0x9fb0cc), glassTowers],
    trees: ["maple", "oak", "elm"],
    life: [cars(0xffc53d, 0x2f7fe0), () => put(bus(0xffc53d), [0, 0, 0], [1.05, 0.8, 1])],
    water: RIVER,
  },
  desert: {
    land: 0xf0c68a,
    soil: 0xb9744c,
    street: 0xdcc3a0,
    house: boxes([0xdf9d72, 0xe8b088, 0xd08c62], [0.075, 0.105], {
      up: 1,
      share: 0.34,
      door: 0x3f8f9c,
      colour: 0x3f8f9c,
    }),
    hearts: [adobeChurch],
    trees: ["saguaro", "barrelCactus", "saguaro"],
    life: [cars(0x3cc8cf, 0xe8443a)],
    behind: (roll) => [
      ...put(
        rock(
          0xd9764c,
          11,
          2 + Math.floor(50 * roll()),
          [0.17, 0, 0xe59a62],
          [0.13, 0.08, 0xd9764c],
          [0.115, 0.24, 0xe88a5a],
          [0.1, 0.27],
        ),
        [-0.2, 0, -0.27],
        [1, 1, 0.7],
      ),
      ...put(
        rock(
          0xd9764c,
          9,
          3 + Math.floor(50 * roll()),
          [0.1, 0, 0xe59a62],
          [0.075, 0.07, 0xd9764c],
          [0.062, 0.32, 0xe88a5a],
          [0.05, 0.34],
        ),
        [0.22, 0, -0.3],
        [1, 1, 0.8],
      ),
    ],
  },
  latin: {
    land: 0xa3d65a,
    street: 0xecdcc4,
    house: boxes(
      [0xff8f6b, 0xffc93f, 0x4fc0c0, 0xf6709a, 0x7fc86a, 0x7fa6ee, 0xfff0d4],
      [0.095, 0.135],
      { trim: WHITE, colour: 0x5f7f98 },
      [0xe8443a, 0x3fae5a, 0x2f7fe0],
    ),
    hearts: [() => twinTowers(0xfff3d6, 0xf0c06a, 0xd9714a), () => twinTowers(0xffd97a, WHITE, 0x4f8fd0)],
    trees: ["palm", "jungle", "palm"],
    life: [cars(0x3cc8cf, 0xff6f91), market],
    water: SEA,
  },
  andean: {
    land: 0xb9cc62,
    street: 0xe4d3b4,
    house: gabled([0xfdf6e6, 0xf3dcb4, 0xe8c08a], [0xd9714a, 0xc9623f], [0.085, 0.115], {
      rise: 0.42,
      door: 0x3d78c8,
      colour: 0x3d78c8,
    }),
    hearts: [() => twinTowers(0xe9cfa0, 0xc79a66, 0xc9623f)],
    trees: ["bush", "elm", "shrub"],
    life: [cars(0xe8443a, 0xf1ead8), market],
    behind: peaks(0x9a8f86, 0.4),
  },
  island: {
    land: 0x8fd85c,
    soil: 0xd3a566,
    street: 0xffecb8,
    house: (roll) =>
      verandah(
        pick(roll, [0x7fdcd4, 0xffb0c4, 0xffe08a, 0xc4b0f0, 0xfdfaf2]),
        pick(roll, [0xe8604a, 0xf4f1ea, 0x4f9ac0]),
        roll() < 0.5,
      ),
    hearts: [() => lighthouse(0xe8443a)],
    trees: ["palm"],
    life: [cars(0xff6f91, 0x3cc8cf)],
    water: LAGOON,
  },
  maghreb: {
    land: 0xefce8c,
    soil: 0xc08a54,
    street: 0xf6e2ba,
    house: boxes(
      [0xf0a878, 0xe8946a, 0xf8d3a0, 0xfdf3e0],
      [0.09, 0.135],
      { share: 0.32, door: 0x3a7fc0, colour: 0x3a7fc0 },
      [0x3fa48c, 0xe8443a],
    ),
    hearts: [() => squareMinaret(0xe59a6c)],
    trees: ["datePalm", "olive"],
    life: [market, animals],
    water: SEA,
  },
  arabian: {
    land: SAND,
    soil: 0xcf9a55,
    street: 0xf4e4c4,
    house: (roll, at) => {
      const wall = pick(roll, [0xf3dcb0, 0xead0a0, 0xfbf0d8]);
      const flat = boxes([wall], [0.085, 0.13], { share: 0.34, colour: 0x7f6a58 })(roll, at);
      return roll() < 0.35
        ? [...flat, ...put(dome(wall, 0.045, { drum: 0.25, wall, tip: 0 }), [0, 0.1, 0], [1, 1.1, 1])]
        : flat;
    },
    hearts: [() => mosque(0xfdf8ec, 0xf0c050, 0xf3e2bd), () => mosque(0xf6e6c4, 0x5fb09a, 0xf0d9a8)],
    trees: ["datePalm"],
    life: [animals, cars(0xf1ead8, 0xe8443a)],
    water: 0x35c6dc,
  },
  turkish: {
    land: 0xb3d268,
    street: 0xeadfc8,
    house: gabled([0xfff1d8, 0xf6c9a0, 0xf3dcb0, 0xe9b8a0], [0xd2694a, 0xc25a40], [0.105, 0.14], {
      rise: 0.36,
      colour: 0x7f9ab0,
    }),
    hearts: [() => mosque(0xe4e2dc, 0x8fa3b8, 0xd6d4ce)],
    trees: ["cypress", "olive"],
    life: [cars(0xffc53d, 0xf1ead8), market],
    water: SEA,
  },
  persian: {
    land: 0xdcd080,
    soil: 0xb88a58,
    street: 0xf0dfc0,
    house: boxes([0xecc996, 0xe2b981, 0xf6e0b8], [0.085, 0.12], { share: 0.34, colour: 0x4f9ab0, door: 0x3a8fa8 }),
    hearts: [() => mosque(0xecc996, 0x2fb5c4, 0x3a86c8)],
    trees: ["poplar", "elm"],
    life: [market, cars(0xf1ead8, 0x3cc8cf)],
    behind: hills(0xd9bf84, 0xcaa86e, 0.2),
  },
  steppe: {
    land: 0xa9cf66,
    street: 0xd9cfa0,
    house: (roll) => yurt(pick(roll, [0xe07a3a, 0x3d8bd0, 0xd9483f])),
    hearts: [() => put(pagoda(0xf4ead8, 0x3f9a78, 0xd9483f, 3), [0, 0, 0], [1.05, 0.86, 1.05])],
    trees: ["bush", "spruce"],
    life: [animals],
    behind: hills(0x9ac45e, 0x84b152, 0.24),
  },
  north_indian: {
    land: 0xa6cf5a,
    street: 0xecd6b0,
    house: boxes(
      [0xffb48f, 0xffd97a, 0x9fdcc4, 0xf6a9b8, 0xc9b6f0, 0xfff0d4],
      [0.1, 0.145],
      { share: 0.4 },
      [0xff8a2c, 0x3fae5a, 0xe8443a],
    ),
    hearts: [() => shikhara(0xe7b389), () => shikhara(0xfaf3e6)],
    trees: ["jungle", "oak", "palm"],
    life: [rickshaws(0x3fae5a, 0xffd23f), market],
    water: 0x5fa8b8,
  },
  south_indian: {
    land: 0x93d25a,
    street: 0xf0d2a4,
    house: gabled(PASTEL, [0xd9714a, 0xc9623f], [0.09, 0.12], { rise: 0.4 }),
    hearts: [gopuram],
    trees: ["palm", "jungle", "palm"],
    life: [rickshaws(0xffc53d, 0x2f3650), market],
    water: 0x35b6c8,
  },
  mughal: {
    land: 0xa9d060,
    street: 0xeadabb,
    house: boxes([0xf0c9a0, 0xe5ab84, 0xf9e6c6, 0xb8d9c0], [0.095, 0.14], { share: 0.38 }, [0x3fae5a, 0xe8443a]),
    hearts: [mughalMosque],
    trees: ["jungle", "palm", "oak"],
    life: [rickshaws(0x3fae5a, 0xffd23f), market],
    water: 0x5fa8b8,
  },
  himalayan: {
    land: 0xa3cc62,
    street: 0xe6d6b4,
    house: mountainHouse,
    hearts: [
      () => [
        ...put(watchfulStupa(), [0, 0, 0], 0.62),
        ...bunting([0, 0.35, 0], [-0.27, 0.1, 0.13], 8, PRAYER_FLAGS, 0.026),
        ...bunting([0, 0.35, 0], [0.25, 0.1, 0.15], 8, PRAYER_FLAGS, 0.026),
      ],
    ],
    trees: ["fir", "bush"],
    life: [cars(0xe8443a, 0xf1ead8)],
    behind: peaks(0x7f93b8, 0.46),
  },
  chinese: {
    land: GRASS,
    street: 0xe2dccd,
    house: (roll, at) => {
      if (at === 2) return downtown(boxes(CREAM, [0.1, 0.13]), [0x7fb4dc, 0xe9d2b0, 0xb7d3ea, 0xf0b89a])(roll, at);
      const [wall, roof] = [pick(roll, [0xf6ead2, 0xe4e6e8, 0xf3d6b0]), pick(roll, [0x5f7288, 0xe0a63c, 0x6b7f74])];
      const wide = between(roll, 0.12, 0.145);
      return [
        ...flatHouse(wall, [wide, 0.08, 0.1], { across: 3, up: 1, share: 0.5, colour: 0xc2443a, trim: 0xb8392f }),
        ...put(curvedRoof(roof, [wide * 1.3, 0.06, 0.16], wide * 0.72, 0.022, 4), [0, 0.084, 0]),
      ];
    },
    hearts: [() => pagoda(0xe05a45, 0x55708f, 0xffd98a), () => pagoda(0xf3ead6, 0xe0a63c, 0xd0402f, 6)],
    trees: ["elm", "cherry", "poplar"],
    life: [cars(0xe8443a, 0xf1ead8), market],
    water: 0x4aa8c0,
  },
  japanese: {
    land: 0x93d068,
    street: 0xdfe0e4,
    house: (roll, at) =>
      at === 2
        ? downtown(boxes(CREAM, [0.1, 0.13]), [0xd9dfe8, 0xb7d3ea, 0xf3e4cc])(roll, at)
        : gabled([0xfdf8ec, 0xe9d2ae, 0xb98a64], [0x55658a, 0x4a5673], [0.08, 0.105], {
            rise: 0.5,
            colour: 0xfff0c8,
            door: 0x5f4636,
          })(roll, at),
    hearts: [keep, () => pagoda(0xf0603f, 0x55658a, 0xfff5e0)],
    trees: ["cherry", "maple", "cherry"],
    life: [cars(0xf1ead8, 0x3fae5a)],
    water: 0x3aa5c4,
  },
  golden: {
    land: 0x86d05a,
    street: 0xf0dcb0,
    house: (roll) => onStilts(pick(roll, [0xc9854f, 0xb5713f, 0xf0d2a4]), pick(roll, [0xe0683a, 0x9a5a3c, 0x3f9a6a])),
    hearts: [stupa],
    trees: ["palm", "jungle", "palm"],
    life: [rickshaws(0x2f7fe0, 0xffc53d), market],
    water: 0x4fb0b8,
  },
  javanese: {
    land: 0x80cf58,
    street: 0xf0d8b0,
    house: (roll) => onStilts(pick(roll, [0xd9a066, 0xf6e2bf, 0xb5713f]), pick(roll, [0xc9623f, 0x7a5a48, 0xd9714a])),
    hearts: [meru],
    trees: ["palm", "jungle", "palm"],
    life: [rickshaws(0x3fae5a, 0xe8443a), market],
    behind: (roll) =>
      put(
        rock(
          0x5fae58,
          11,
          1 + Math.floor(70 * roll()),
          [0.27, 0],
          [0.17, 0.19, 0x74b85c],
          [0.075, 0.34, 0x9a8a80],
          [0.045, 0.4],
          [0, 0.36],
        ),
        [-0.12, 0, -0.29],
        [1.1, 1, 0.62],
      ),
    water: LAGOON,
  },
  malay: {
    land: 0x80cf58,
    street: 0xe4e0d4,
    house: (roll, at) =>
      at === 2
        ? downtown(boxes(CREAM, [0.1, 0.13]), [0x8fd0e4, 0xf3e4cc, 0xb7d3ea])(roll, at)
        : onStilts(pick(roll, [0x7fc8b8, 0xf6d08a, 0xc9854f]), pick(roll, [0xc9623f, 0x5f7f98, 0xd9714a])),
    hearts: [() => mosque(0xfdfaf2, 0xffc53d, 0x9fd8cc)],
    trees: ["palm", "kapok", "palm"],
    life: [cars(0xe8443a, 0xf1ead8), market],
    water: LAGOON,
  },
  african: {
    land: 0xb3d05a,
    soil: 0xc06a42,
    street: 0xe0a878,
    house: downtown(
      boxes(
        [0xffc65a, 0xf08a5a, 0x5fbfae, 0xf6e6c8, 0xe07a8a, 0x8fc0e8],
        [0.085, 0.12],
        { trim: WHITE },
        [0xe8443a, 0x2f7fe0, 0x3fae5a],
      ),
      [0xf0dcb8, 0x9fc6e4, 0xe0a070],
    ),
    hearts: [roundTower],
    trees: ["acacia", "jungle", "acacia"],
    life: [market, cars(0xffc53d, 0xf1ead8)],
    water: 0x45b0cc,
  },
  sahel: {
    land: 0xeec27c,
    soil: 0xbf7f4a,
    street: 0xf6dba6,
    house: clayHouse,
    hearts: [mudMosque],
    trees: ["acacia", "baobab", "shrub"],
    life: [market, animals],
  },
  australian: {
    land: 0xa9d062,
    soil: 0xc77a4c,
    street: ASPHALT,
    house: (roll, at) =>
      at === 2
        ? downtown(boxes(CREAM, [0.1, 0.13]), [0x7fb4dc, 0xb7d3ea, 0xf0d2a4])(roll, at)
        : verandah(pick(roll, [0xfdf6e6, 0xf6d9a4, 0xa9d3c4, 0xf0b89a]), pick(roll, [0xb5564a, 0x6f8fa8, 0x5f8f78])),
    hearts: [() => clockTower(0xe8c48c, 0xfdf6e6, 0x5fae94)],
    trees: ["gum", "elm", "gum"],
    life: [tram(0x3f9a6a), cars(0xe8443a, 0xf1ead8)],
    water: SEA,
  },
} satisfies Record<string, Plan>;

export type Region = keyof typeof plans;
export const REGIONS = Object.keys(plans) as Region[];
export const VARIANTS = 4;

// ---- How a town is laid out

const PLOTS: [x: number, z: number, row: number][] = [
  [-0.21, -0.34, 2],
  [0.0, -0.385, 2],
  [0.205, -0.34, 2],
  [-0.385, -0.12, 1],
  [-0.205, -0.13, 1],
  [0.35, -0.13, 1],
  [-0.355, 0.095, 0],
  [-0.17, 0.105, 0],
  [0.37, 0.095, 0],
];

/** A town as they are in this region, with its harbour if it is at the water. Every seed leads to another one. */
export function town(region: Region, seed: number, hasHarbour: boolean): Mesh {
  const plan: Plan = plans[region];
  const roll = dice(11 * seed + 3);
  const side = seed % 2 ? -1 : 1;
  const turn = <T>(options: T[]) => options[seed % options.length] as T;
  const water = hasHarbour ? (plan.water ?? RIVER) : null;
  const inPlace = [
    ...(plan.behind?.(roll) ?? []),
    ...PLOTS.filter(([, , row]) => row < 2 || !plan.behind).flatMap(([x, z, row]) =>
      put(plan.house(roll, row), [side * x, 0, z]),
    ),
    ...put(block(plan.street, [0.3, 0.004, 0.3]), [0.09 * side, 0, 0.1]),
    ...put(turn(plan.hearts)(), [0.09 * side, 0.002, -0.07], 1.08),
    ...put(turn(plan.life)(), [-0.02 * side, 0.005, 0.265], 0.92),
    ...trees(
      plan.trees,
      [0.215 * side, 0.15, 0.16],
      [-0.045 * side, 0.165, 0.13],
      [0.46 * side, 0.0, 0.17],
      [-0.44 * side, 0.19, 0.15],
    ),
    ...(water === null
      ? trees(
          plan.trees,
          [-0.24 * side, 0.38, 0.17],
          [-0.06 * side, 0.43, 0.14],
          [0.13 * side, 0.4, 0.17],
          [0.28 * side, 0.36, 0.13],
        )
      : [...trees(["boat"], [-0.15 * side, 0.4, 0.11]), ...trees(["blueBoat"], [0.12 * side, 0.425, 0.085])]),
  ];
  return [
    ...ground(plan.land, plan.soil),
    ...strip(plan.street, 0.1, 0.265),
    ...(water === null
      ? []
      : [
          ...strip(water, 0.22, 0.44, TURN, 0.007),
          ...strip(pale(water, 0.45), 0.013, 0.35, TURN, 0.009),
          ...strip(pale(water, 0.3), 0.01, 0.455, TURN, 0.009),
        ]),
    ...put(inPlace, [0, 0, 0], 1, TURN),
  ];
}

// ---- Which region a place is in

const COUNTRIES: Record<Region, string> = {
  central: "DE CZ SK PL HU AT LU BE NL SI FR EE LV LT",
  alpine: "CH LI AD",
  british: "GB IE IM JE GG",
  mediterranean: "IT ES PT GR MT CY SM VA MC HR ME AL GI",
  nordic: "NO SE FI DK IS FO AX FK",
  arctic: "GL SJ BV GS AQ",
  eastern: "RU UA BY MD RO BG RS MK GE AM KZ",
  american: "US CA BM",
  desert: "",
  latin: "MX GT HN SV NI CR PA CO VE BR PY UY AR CL CU DO PH GF GY SR",
  andean: "PE BO EC",
  island:
    "PR JM HT BZ BS BB TT AG KN DM MQ VC GP VI VG TC LC GD AW CW SX KY MS AI BQ MF BL FJ PF SB WS VU NC TO PW GU MP CK KI TV MH FM AS NU TK WF NR UM PN MU SC RE MV KM YT CV ST CX CC NF IO SH",
  maghreb: "MA DZ TN LY EH",
  arabian: "EG SA AE QA KW BH OM YE JO SY LB IL PS IQ SD DJ SO",
  turkish: "TR BA XK AZ",
  persian: "IR AF UZ TM TJ",
  steppe: "MN KG",
  north_indian: "IN",
  south_indian: "LK",
  mughal: "PK BD",
  himalayan: "NP BT",
  chinese: "CN TW HK MO KR KP VN",
  japanese: "JP",
  golden: "TH MM LA KH",
  javanese: "ID TL",
  malay: "MY BN SG",
  african: "NG GH CI CM KE UG TZ RW BI ZA ZM ZW MZ AO CD CG GA GQ CF MW BW NA LS SZ MG ET ER SS LR SL TG BJ",
  sahel: "ML NE BF TD SN GM GN GW MR",
  australian: "AU NZ PG",
};
const REGION_OF = new Map(
  REGIONS.flatMap((region) => COUNTRIES[region].split(" ").map((code): [string, Region] => [code, region])),
);

type Box = [region: Region, south: number, north: number, west: number, east: number, countries: string];
/** Where a part of a country looks different from the rest. */
const EXCEPTIONS: Box[] = [
  ["mediterranean", 41, 44.6, -2, 10, "FR"],
  ["alpine", 45.5, 47.3, 5.8, 7.9, "FR"],
  ["alpine", 46.2, 47.8, 9.4, 13.9, "AT IT DE"],
  ["arctic", 66.5, 90, -180, 180, "NO SE FI RU US CA"],
  ["arctic", 58, 90, -170, -60, "US CA"],
  ["nordic", 55, 60, -180, -125, "US CA"],
  ["alpine", 49, 54, -121, -114.6, "CA US"],
  ["island", 18, 23, -161, -154, "US"],
  ["island", 24, 25.4, -83, -80, "US"],
  ["desert", 31, 38, -117.2, -103, "US"],
  ["eastern", 55, 78, 100, 180, "RU"],
  ["steppe", 48, 55, 95, 119, "RU"],
  ["persian", 40, 46.5, 46, 81, "KZ"],
  ["south_indian", 6, 20, 72, 86, "IN"],
  ["himalayan", 30.4, 36, 73.5, 80, "IN"],
  ["himalayan", 27, 28.3, 87.9, 97, "IN"],
  ["himalayan", 27, 39, 78, 102.5, "CN"],
  ["steppe", 39, 50, 97, 120, "CN"],
  ["persian", 35, 48, 73, 96, "CN"],
  ["malay", -4, 6.5, 94, 141, "ID"],
  ["malay", 5, 7.2, 99, 103, "TH"],
  ["sahel", 10.6, 14, 3, 15, "NG CM"],
  ["sahel", 9.4, 11.2, -3, 4, "GH TG BJ"],
  ["andean", -30, -16, -70.5, -64, "AR CL"],
  ["alpine", -56, -38, -76, -68, "AR CL"],
  ["alpine", -46, -43.2, 166, 171, "NZ"],
];

/** Some places whose country is not known, or which a person has added. The nearest one says what its region is like. */
const EXAMPLES: [Region, lat: number, lng: number][] = [
  ["central", 50, 12],
  ["central", 48, 2],
  ["alpine", 46.6, 8.5],
  ["british", 53, -2],
  ["mediterranean", 42, 12.5],
  ["mediterranean", 39.5, -3],
  ["mediterranean", 38, 23.5],
  ["mediterranean", 35.1, 33.4],
  ["nordic", 61, 12],
  ["nordic", 65, -18],
  ["arctic", 72, -40],
  ["arctic", 70, -100],
  ["arctic", -75, 0],
  ["arctic", -78, 120],
  ["arctic", -75, -90],
  ["eastern", 44.8, 34],
  ["eastern", 55, 40],
  ["eastern", 58, 80],
  ["eastern", 62, 130],
  ["american", 40, -80],
  ["american", 45, -100],
  ["american", 40, -120],
  ["desert", 35, -110],
  ["latin", 20, -99],
  ["latin", 6, -73],
  ["latin", -12, -45],
  ["latin", -32, -60],
  ["andean", -14, -72],
  ["island", 18, -68],
  ["island", 25, -77],
  ["island", 21, -157],
  ["island", -17, -160],
  ["island", -10, -140],
  ["island", 5, 165],
  ["island", -18, 178],
  ["island", 0, 73],
  ["island", -20, 57],
  ["island", 0, -28],
  ["island", 35, -27],
  ["maghreb", 33, -3],
  ["maghreb", 25, -11],
  ["arabian", 31.7, 35.3],
  ["arabian", 25, 45],
  ["arabian", 10, 46],
  ["turkish", 39, 33],
  ["persian", 34, 58],
  ["steppe", 47, 105],
  ["north_indian", 25, 79],
  ["south_indian", 11, 78],
  ["mughal", 31, 72],
  ["himalayan", 30, 89],
  ["chinese", 32, 113],
  ["chinese", 37, 127],
  ["japanese", 36, 138],
  ["golden", 16, 101],
  ["javanese", -7.5, 112],
  ["malay", 2, 112],
  ["african", 2, 25],
  ["african", -25, 26],
  ["african", 7, 3],
  ["sahel", 15, 0],
  ["australian", -28, 140],
  ["australian", -41, 173],
];

/** Which kind of town a place has. */
export function regionOf({ lat, lng, countryCode }: Pick<City, "lat" | "lng" | "countryCode">): Region {
  const exception = EXCEPTIONS.find(
    ([, south, north, west, east, countries]) =>
      countryCode && countries.includes(countryCode) && lat >= south && lat <= north && lng >= west && lng <= east,
  );
  const known = exception?.[0] ?? (countryCode && REGION_OF.get(countryCode));
  if (known) return known;
  const narrow = Math.cos((lat * Math.PI) / 180);
  const far = ([, north, east]: (typeof EXAMPLES)[number]) => {
    const across = Math.abs(east - lng) % 360;
    return Math.hypot(north - lat, narrow * Math.min(across, 360 - across));
  };
  return EXAMPLES.reduce((nearest, example) => (far(example) < far(nearest) ? example : nearest))[0];
}
