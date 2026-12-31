import { ball, bar, block, type Colour, each, flat, gateway, type Mesh, put, turned } from "../kit";
import type { Vector } from "../sphere";
import {
  building,
  car,
  curvedRoof,
  DARK,
  dome,
  fourfold,
  GLASS,
  GOLD,
  GRASS,
  ground,
  row,
  STONE,
  strip,
  TURN,
  toned,
  tower,
  trees,
  twoSides,
  WHITE,
  windows,
} from "./parts";

// ---- Tokyo

const ORANGE = 0xfa6238;

/** How far from its middle the tower is at this height. */
const tokyoAt = (y: number) => 0.022 + 0.185 * (1 - y / 0.88) ** 1.75;

function tokyoTower(): Mesh {
  const corner = (y: number): Vector => [tokyoAt(y), y, tokyoAt(y)];
  const levels = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.59, 0.67, 0.74, 0.81, 0.88];
  const isWhite = (i: number) => i === 4 || i === 7;
  return [
    ...fourfold(() =>
      levels.slice(1).flatMap((y, i) => {
        const [low, high] = [corner(levels[i] as number), corner(y)];
        const thick = 0.046 - 0.036 * y;
        const mirrored = ([x, up, z]: Vector): Vector => [-x, up, z];
        const colour = isWhite(i) ? WHITE : ORANGE;
        return [
          ...bar(colour, low, high, thick),
          // Between its feet there is room to walk through.
          ...(i
            ? [...bar(colour, low, mirrored(high), 0.5 * thick), ...bar(colour, mirrored(low), high, 0.5 * thick)]
            : []),
          ...bar(colour, high, mirrored(high), 0.6 * thick),
        ];
      }),
    ),
    ...levels.slice(2).flatMap((y, i) => {
      const below = levels[i + 1] as number;
      return tower(
        isWhite(i + 1) ? 0xd5dcea : toned(ORANGE, 0.72),
        [0.9 * tokyoAt(below), below],
        [0.9 * tokyoAt(y), y],
      );
    }),
    // The house below it and its two decks
    ...building(WHITE, [0.25, 0.07, 0.2], { across: 6, up: 2, share: 0.6 }),
    ...put(tower(WHITE, [0.075, 0], [0.108, 0.018]), [0, 0.42, 0]),
    ...put(building(WHITE, [0.216, 0.056, 0.216], { across: 6, up: 1, share: 0.74, top: 0xe6ebf5 }), [0, 0.438, 0]),
    ...put(building(WHITE, [0.1, 0.04, 0.1], { across: 3, up: 1, share: 0.7 }), [0, 0.76, 0]),
    // The mast
    ...tower(
      WHITE,
      [0.018, 0.88, ORANGE],
      [0.016, 0.95, WHITE],
      [0.013, 1.01, ORANGE],
      [0.01, 1.07, WHITE],
      [0.007, 1.12],
      [0, 1.15],
    ),
  ];
}

/** Japan's highest mountain, whose snow reaches down in tongues. */
function fuji(): Mesh {
  const sides = 14;
  const ring = (i: number, radius: number, y: number): Vector => {
    const angle = (i / sides) * 2 * Math.PI;
    return [radius * Math.cos(angle), y, -radius * Math.sin(angle)];
  };
  const snow = (i: number) => (i % 2 ? ring(i, 0.62, 0.42) : ring(i, 0.46, 0.62));
  return [
    ...each(sides, (i) => [
      ...flat(0x86a6d8, ring(i, 1.1, 0), ring(i + 1, 1.1, 0), snow(i + 1), snow(i)),
      ...flat(WHITE, snow(i), snow(i + 1), ring(i + 1, 0.17, 1.02), ring(i, 0.17, 1.02)),
    ]),
    ...put(turned(0xdfe9f8, sides, [0.17, 0], [0, -0.04]), [0, 1.02, 0]),
  ];
}

const RED_LACQUER = 0xe0483a;

/** Five storeys, each a little smaller than the one below. */
const pagoda = (): Mesh => [
  ...block(STONE, [0.16, 0.02, 0.16]),
  ...each(5, (i) => {
    const wide = 0.108 - 0.01 * i;
    return put(
      [
        ...building(RED_LACQUER, [wide, 0.064, wide], { across: 3, up: 1, share: 0.52, colour: WHITE, margin: 0.03 }),
        ...put(curvedRoof(0x5d7488, [wide + 0.074, 0.03, wide + 0.074], 0.02, 0.014, 6), [0, 0.06, 0]),
      ],
      [0, 0.02 + 0.083 * i, 0],
    );
  }),
  ...put(turned(GOLD, 6, [0.008, 0], [0.012, 0.03], [0.005, 0.05], [0, 0.12]), [0, 0.445, 0]),
];

export const tokyo = (): Mesh => [
  ...ground(GRASS),
  ...put(fuji(), [-0.1, 0, -0.17], [0.33, 0.42, 0.28]),
  ...strip(0xf0e6d0, 0.11, 0.31),
  ...put(tokyoTower(), [0.13, 0, 0.02], 0.95, TURN),
  ...put(pagoda(), [-0.27, 0, 0.13], 0.98, TURN),
  ...trees(
    ["cherry"],
    [-0.42, 0.06, 0.15],
    [-0.05, 0.22, 0.15],
    [0.41, 0.15, 0.17],
    [-0.12, 0.42, 0.16],
    [0.42, -0.08, 0.14],
    [0.27, 0.37, 0.15],
  ),
];

// ---- Seoul

const TILES = 0x62788f;
const DANCHEONG = 0x3fae94;

/** The southern gate of the palace: three arches in the wall, and two roofs above it. */
function palaceGate(): Mesh {
  const granite = 0xe6dfd2;
  const hall = (wide: number, high: number, deep: number, columns: number) => [
    ...block(toned(DANCHEONG, 0.8), [wide * 0.94, high, deep * 0.8]),
    ...twoSides(
      windows(
        { across: columns - 1, up: 1, share: 0.62, colour: 0xf6e7c2 },
        [-wide * 0.47, 0.1 * high],
        [wide * 0.94, 0.75 * high],
        deep * 0.4 + 0.002,
      ),
      [],
    ),
    ...row(columns, [-wide / 2, 0, deep / 2], [wide / 2, 0, deep / 2], () =>
      turned(0xd64a3c, 6, [0.009, 0], [0.009, high]),
    ),
    ...row(3, [wide / 2, 0, -deep / 2], [wide / 2, 0, deep / 2], () => turned(0xd64a3c, 6, [0.009, 0], [0.009, high])),
    ...put(block(DANCHEONG, [wide * 1.05, 0.018, deep * 1.1]), [0, high - 0.02, 0]),
  ];
  const ridge = (wide: number, y: number) => [
    ...put(block(0xf4f1ea, [wide, 0.016, 0.02]), [0, y, 0]),
    ...row(2, [-wide / 2, y, 0], [wide / 2, y, 0], () => put(block(TILES, [0.02, 0.034, 0.024]), [0, 0, 0])),
  ];
  return [
    ...block(toned(granite, 0.9), [0.62, 0.02, 0.27], { top: granite }),
    ...put(
      [
        ...gateway(granite, [0.2, 0.15, 0.2], { wide: 0.105, high: 0.12, blind: DARK }),
        ...put(gateway(granite, [0.17, 0.15, 0.2], { wide: 0.08, high: 0.095, blind: DARK }), [-0.185, 0, 0]),
        ...put(gateway(granite, [0.17, 0.15, 0.2], { wide: 0.08, high: 0.095, blind: DARK }), [0.185, 0, 0]),
        ...put(block(toned(granite, 0.93), [0.57, 0.02, 0.22], { top: granite }), [0, 0.15, 0]),
      ],
      [0, 0.02, 0],
    ),
    ...put(
      [
        ...hall(0.44, 0.105, 0.17, 7),
        ...put(curvedRoof(TILES, [0.59, 0.06, 0.29], 0.38, 0.03), [0, 0.1, 0]),
        ...put(hall(0.34, 0.08, 0.1, 6), [0, 0.143, 0]),
        ...put(curvedRoof(TILES, [0.49, 0.1, 0.24], 0.27, 0.034), [0, 0.215, 0]),
        ...ridge(0.29, 0.31),
      ],
      [0, 0.19, 0],
    ),
  ];
}

/** The tower on the mountain in the middle of the city. */
const namsan = (): Mesh => [
  ...put(ball(0x5fb04b, 10, true), [0, 0, 0], [0.19, 0.17, 0.15]),
  ...put(ball(0x76c456, 9, true), [-0.13, 0, 0.05], [0.12, 0.1, 0.1]),
  ...put(
    turned(
      0xf2f5fb,
      12,
      ...([
        [0.02, 0],
        [0.015, 0.24],
        [0.05, 0.265, GLASS],
        [0.058, 0.3, 0xf2f5fb],
        [0.054, 0.322],
        [0.03, 0.335],
        [0.024, 0.37, 0xd7dfee],
        [0.012, 0.375, 0xf0503c],
        [0.01, 0.43, WHITE],
        [0.007, 0.49, 0xf0503c],
        [0.004, 0.55],
        [0, 0.56],
      ] as [number, number, Colour?][]),
    ),
    [0, 0.15, 0],
  ),
];

export const seoul = (): Mesh => [
  ...ground(GRASS),
  ...strip(0xf0e6d0, 0.24, 0, TURN + Math.PI / 2),
  ...put(namsan(), [0.27, 0, -0.26], 1.16),
  ...put(palaceGate(), [-0.03, 0, 0.05], 1.04, TURN),
  ...trees(
    ["fir", "spruce", "cherry"],
    [-0.4, -0.14, 0.17],
    [-0.3, -0.25, 0.15],
    [-0.42, 0.2, 0.15],
    [0.44, 0.08, 0.16],
    [0.4, 0.24, 0.14],
    [0.27, 0.38, 0.13],
  ),
];

// ---- Mumbai

const BASALT = 0xf0c06a;

/** The gate towards the sea, with its four turrets. */
function gatewayOfIndia(): Mesh {
  const trim = toned(BASALT, 0.86);
  const turret = [
    ...turned(
      BASALT,
      8,
      [0.032, 0],
      [0.03, 0.4, trim],
      [0.04, 0.405, trim],
      [0.04, 0.42, BASALT],
      [0.026, 0.42],
      [0.026, 0.455, trim],
      [0.034, 0.46],
      [0.034, 0.468],
    ),
    ...put(dome(0xf8d78e, 0.03, { drum: 0, tip: 0.8, pointed: 1.25 }), [0, 0.468, 0]),
  ];
  const wing = (side: number) =>
    put(
      [
        ...gateway(BASALT, [0.15, 0.27, 0.15], { wide: 0.08, high: 0.17, pointed: true }),
        ...put(block(trim, [0.16, 0.022, 0.165], { top: BASALT }), [0, 0.27, 0]),
        ...windows({ across: 3, up: 1, share: 0.6, colour: DARK }, [-0.055, 0.195], [0.11, 0.05], 0.078),
      ],
      [0.2 * side, 0, 0],
    );
  return [
    ...[
      ...block(trim, [0.68, 0.016, 0.3], { top: BASALT }),
      ...put(block(trim, [0.62, 0.016, 0.25], { top: BASALT }), [0, 0.016, 0]),
    ],
    ...put(
      [
        ...gateway(BASALT, [0.26, 0.36, 0.17], { wide: 0.145, high: 0.27, pointed: true }),
        ...put(block(trim, [0.28, 0.024, 0.19], { top: BASALT }), [0, 0.36, 0]),
        ...windows({ across: 7, up: 1, share: 0.55, colour: DARK }, [-0.1, 0.295], [0.2, 0.045], 0.088),
        ...put(dome(0xf8d78e, 0.085, { drum: 0.25, wall: BASALT, tip: 0.45, pointed: 0.8 }), [0, 0.384, 0]),
        ...[wing(-1), wing(1)].flat(),
        ...[-1, 1].flatMap((x) => [-1, 1].flatMap((z) => put(turret, [0.125 * x, 0, 0.08 * z]))),
      ],
      [0, 0.032, 0],
    ),
  ];
}

/** The grand hotel behind it, with its red dome. */
const palaceHotel = (): Mesh => {
  const wall = 0xf3e6d6;
  const roof = 0xd9644c;
  return [
    ...building(wall, [0.56, 0.2, 0.12], { across: 11, up: 4, share: 0.5, top: roof }),
    ...put(tower(roof, [0.06, 0], [0.036, 0.045]), [0, 0.2, 0], [4.6, 1, 1]),
    ...row(3, [-0.27, 0, 0.03], [0.27, 0, 0.03], (i) => [
      ...turned(wall, 9, [0.045, 0], [0.045, i === 1 ? 0.27 : 0.22]),
      ...put(dome(roof, i === 1 ? 0.062 : 0.046, { drum: 0, tip: 0.5, pointed: 1.2 }), [0, i === 1 ? 0.27 : 0.22, 0]),
    ]),
  ];
};

export const mumbai = (): Mesh => [
  ...ground(0xf0d9a4),
  ...strip(0x54c8f3, 0.22, 0.42),
  ...strip(WHITE, 0.012, 0.31),
  ...put(palaceHotel(), [0.06, 0, -0.26], 1, TURN),
  ...put(gatewayOfIndia(), [-0.01, 0, 0.03], 1.02, TURN),
  ...put(car(0x343c55, GOLD), [-0.28, 0, 0.14], 1.05, TURN),
  ...trees(["palm"], [0.44, 0.03, 0.2], [-0.42, -0.03, 0.18], [0.4, 0.17, 0.14]),
  // A boat on its way to the islands
  ...put(
    [
      ...block(0x2f7fe0, [0.11, 0.025, 0.045], { top: WHITE }),
      ...put(block(GOLD, [0.05, 0.022, 0.03]), [-0.01, 0.025, 0]),
    ],
    [-0.17, 0, 0.42],
    1,
    TURN,
  ),
];
