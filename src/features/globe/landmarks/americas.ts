import { ball, bar, block, type Colour, each, faceted, flat, type Mesh, put, sheet, turned } from "../kit";
import type { Vector } from "../sphere";
import {
  building,
  car,
  DARK,
  dome,
  fourfold,
  GOLD,
  GRASS,
  ground,
  patch,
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

// ---- New York

const COPPER = 0x86d3b3;

function liberty(): Mesh {
  const folds = toned(COPPER, 0.9);
  const statue = [
    ...faceted(COPPER, 12, [0.092, 0], [0.088, 0.07], [0.07, 0.24], [0.074, 0.32], [0.034, 0.365]),
    // Her robe falls in folds.
    ...each(4, (i) =>
      bar(folds, [-0.06 + 0.036 * i, 0.0, 0.082 - 0.012 * Math.abs(i - 1.5)], [-0.03 + 0.024 * i, 0.24, 0.066], 0.016),
    ),
    ...bar(folds, [-0.062, 0.31, 0.03], [0.05, 0.16, 0.066], 0.026),
    ...put(ball(COPPER, 9), [0, 0.4, 0.004], [0.035, 0.043, 0.036]),
    ...turned(COPPER, 10, [0.037, 0.418], [0.042, 0.436], [0, 0.4361]),
    ...each(7, (i) => {
      const angle = (0.1 + (0.8 * i) / 6) * Math.PI;
      const at = (far: number): Vector => [far * Math.cos(angle), 0.425 + far * Math.sin(angle), 0.006];
      return bar(COPPER, at(0.03), at(0.09), 0.011);
    }),
    // One arm holds the torch, the other one the tablet.
    ...bar(COPPER, [-0.052, 0.325, 0], [-0.098, 0.5, 0.012], 0.036),
    ...put(turned(COPPER, 8, [0.012, 0], [0.03, 0.028], [0.03, 0.036], [0, 0.0361]), [-0.1, 0.5, 0.012]),
    ...put(turned(-0xffc53d, 7, [0.02, 0], [0.026, 0.024], [0, 0.076]), [-0.1, 0.534, 0.012]),
    ...bar(COPPER, [0.055, 0.32, 0], [0.09, 0.235, 0.03], 0.034),
    ...put(block(toned(COPPER, 1.06), [0.05, 0.088, 0.018]), [0.074, 0.18, 0.066], 1, 0.35),
  ];
  return [
    // The old fort has the shape of a star.
    ...each(8, (i) => {
      const at = (n: number, y: number): Vector => {
        const [angle, radius] = [((n + 0.5) / 16) * 2 * Math.PI, n % 2 ? 0.235 : 0.175];
        return [radius * Math.cos(angle), y, -radius * Math.sin(angle)];
      };
      const [a, b, c] = [2 * i, 2 * i + 1, 2 * i + 2];
      return [
        ...[
          ...flat(toned(STONE, 0.9), at(a, 0), at(b, 0), at(b, 0.04), at(a, 0.04)),
          ...flat(toned(STONE, 0.9), at(b, 0), at(c, 0), at(c, 0.04), at(b, 0.04)),
        ],
        ...flat(0x9bd46b, [0, 0.0401, 0], at(a, 0.04), at(b, 0.04), at(c, 0.04)),
      ];
    }),
    ...put(
      tower(
        STONE,
        [0.115, 0],
        [0.105, 0.05, toned(STONE, 0.88)],
        [0.092, 0.055, STONE],
        [0.08, 0.21, toned(STONE, 0.88)],
        [0.097, 0.222, STONE],
        [0.097, 0.245],
        [0, 0.2451],
      ),
      [0, 0.04, 0],
    ),
    ...put(
      twoSides(windows({ across: 3, up: 1, share: 0.55, colour: DARK }, [-0.055, 0.12], [0.11, 0.06], 0.0885)),
      [0, 0.04, 0],
    ),
    ...put(statue, [0, 0.285, 0], 1.08),
  ];
}

const empireState = (): Mesh => {
  const wall = 0xe9d8ba;
  const part = (y: number, wide: number, high: number, deep: number, across: number, up: number) =>
    put(building(wall, [wide, high, deep], { across, up, share: 0.5, colour: 0x7f93b8 }), [0, y, 0]);
  return [
    ...[...part(0, 0.2, 0.13, 0.16, 6, 3), ...part(0.13, 0.15, 0.27, 0.12, 5, 7), ...part(0.4, 0.11, 0.1, 0.09, 4, 3)],
    ...put(tower(0xd3dcea, [0.03, 0], [0.024, 0.05], [0.012, 0.07], [0.008, 0.13], [0, 0.2]), [0, 0.5, 0]),
  ];
};

export const newYork = (): Mesh => [
  ...ground(GRASS),
  ...strip(0xcdd3dd, 0.11, 0.35),
  ...put(empireState(), [0.2, 0, -0.2], 1.0, TURN),
  ...put(
    [
      ...building(0xb9cde6, [0.12, 0.44, 0.11], { across: 4, up: 9, share: 0.6, colour: 0x5f9fd8, top: 0xdfe8f5 }),
      ...put(tower(0xdfe8f5, [0.05, 0], [0.04, 0.05], [0.026, 0.09], [0.01, 0.13], [0, 0.26]), [0, 0.44, 0]),
    ],
    [-0.27, 0, -0.24],
    0.94,
    TURN,
  ),
  ...put(
    building(0x7cc3ee, [0.1, 0.33, 0.1], { across: 3, up: 8, share: 0.72, colour: 0xa9def8, top: 0xcfe9f8 }),
    [0.4, 0, -0.03],
    1,
    TURN,
  ),
  ...put(
    building(0xc9714f, [0.12, 0.2, 0.11], { across: 3, up: 4, share: 0.5, colour: 0xf6ead6, top: 0xa85a40 }),
    [-0.41, 0, -0.03],
    1,
    TURN,
  ),
  ...put(
    [
      ...turned(0x8a5f45, 8, [0.024, 0.03], [0.024, 0.07, 0x6d6f86], [0.028, 0.07], [0, 0.1]),
      ...each(3, (i) => bar(DARK, [0.02 * (i - 1), 0, 0], [0.02 * (i - 1), 0.032, 0], 0.006)),
    ],
    [-0.41, 0.2, -0.03],
  ),
  ...put(liberty(), [-0.02, 0, 0.05], 0.98, -0.16),
  ...put(car(0xffc53d, WHITE), [0.19, 0.005, 0.37], 1.05, TURN),
  ...trees(["elm", "oak"], [0.36, 0.17, 0.15], [-0.33, 0.18, 0.15], [0.45, 0.13, 0.12]),
];

// ---- Mexico City

/** The golden angel on her column. */
function angel(): Mesh {
  const marble = 0xf6efe0;
  const step = (y: number, radius: number, high = 0.026) =>
    turned(toned(marble, 0.92), 20, [radius, y], [radius, y + high, marble], [0, y + high + 0.0001]);
  // Each wing has three layers of feathers, the longest ones behind.
  const wing = (side: number) =>
    [
      [0.165, 0.205, 0.9],
      [0.13, 0.16, 1],
      [0.09, 0.115, 1.1],
    ].flatMap(([far, high, light], i) => {
      const at = (x: number, y: number): Vector => [side * x, 0.07 + y, -0.03 + 0.008 * i - 0.12 * x];
      const [tip, long] = [far as number, high as number];
      return sheet(
        toned(GOLD, light as number),
        ...[at(0, 0.055), at(0.35 * tip, 0.72 * long + 0.02), at(0.8 * tip, long), at(tip, 0.94 * long)],
        ...[at(0.94 * tip, 0.62 * long), at(0.66 * tip, 0.3 * long), at(0.2 * tip, 0)],
      );
    });
  return [
    ...[...step(0, 0.25), ...step(0.026, 0.205), ...step(0.052, 0.16)],
    ...put(block(marble, [0.15, 0.12, 0.15]), [0, 0.078, 0]),
    ...put(block(toned(marble, 0.9), [0.17, 0.018, 0.17], { top: marble }), [0, 0.198, 0]),
    ...fourfold(() =>
      put(
        [
          ...turned(0x5d7d74, 7, [0.022, 0], [0.018, 0.045], [0.008, 0.055]),
          ...put(ball(0x5d7d74, 6), [0, 0.066, 0], 0.014),
        ],
        [0.09, 0.078, 0.09],
      ),
    ),
    ...put(
      turned(
        marble,
        12,
        [0.05, 0, 0xe0c46a],
        [0.052, 0.02, marble],
        [0.038, 0.03],
        [0.034, 0.44, GOLD],
        [0.056, 0.47],
        [0.056, 0.49],
        [0, 0.4901],
      ),
      [0, 0.216, 0],
    ),
    ...each(3, (i) => put(turned(0xe0c46a, 12, [0.041, 0], [0.041, 0.012]), [0, 0.32 + 0.1 * i, 0])),
    ...put(
      [
        ...faceted(GOLD, 9, [0.036, 0], [0.034, 0.05], [0.022, 0.11], [0.026, 0.15], [0.01, 0.17]),
        ...put(ball(GOLD, 7), [0, 0.192, 0], [0.018, 0.022, 0.018]),
        ...[...wing(-1), ...wing(1)],
        // In one hand she lifts a wreath.
        ...bar(GOLD, [0.022, 0.145, 0], [0.056, 0.245, 0.01], 0.013),
        ...each(8, (i) => {
          const at = (n: number): Vector => [
            0.06 + 0.022 * Math.cos((n * Math.PI) / 4),
            0.268 + 0.022 * Math.sin((n * Math.PI) / 4),
            0.01,
          ];
          return bar(GOLD, at(i), at(i + 1), 0.009);
        }),
      ],
      [0, 0.706, 0],
      1.12,
    ),
  ];
}

/** The Palace of Fine Arts, whose dome looks as if it was on fire. */
const fineArts = (): Mesh => {
  const marble = 0xfaf3e6;
  return [
    ...building(marble, [0.5, 0.13, 0.22], { across: 9, up: 2, share: 0.5 }),
    ...put(building(marble, [0.26, 0.1, 0.18], { across: 5, up: 1, share: 0.55 }), [0, 0.13, 0]),
    ...row(2, [-0.2, 0.13, 0.03], [0.2, 0.13, 0.03], () => dome(0xf59a3a, 0.05, { drum: 0.3, wall: marble, tip: 0.5 })),
    ...put(dome(0xf59a3a, 0.112, { drum: 0.3, wall: marble, tip: 0.55, pointed: 0.95 }), [0, 0.23, 0]),
    ...each(8, (i) => {
      const angle = ((i + 0.5) / 8) * 2 * Math.PI;
      const at = (up: number): Vector => [
        0.115 * Math.cos(up) * Math.cos(angle),
        0.264 + 0.109 * Math.sin(up),
        0.115 * Math.cos(up) * Math.sin(angle),
      ];
      return each(4, (n) => bar(0xffd873, at((n / 4) * 1.45), at(((n + 1) / 4) * 1.45), 0.012));
    }),
  ];
};

export const mexicoCity = (): Mesh => [
  ...ground(GRASS),
  ...strip(0xdcdfe6, 0.13, 0.31),
  ...patch(0xf3e6cb, [0.1, 0.1], [0.31, 0.31], 0.007),
  ...put(fineArts(), [-0.12, 0, -0.2], 1.08, TURN),
  ...put(angel(), [0.1, 0.004, 0.1], 0.98, TURN),
  // Jacarandas bloom in spring.
  ...trees(["cherry"], [-0.38, 0.12, 0.17], [0.42, -0.1, 0.18], [-0.26, 0.3, 0.15], [0.44, 0.1, 0.14]).map((part, i) =>
    i % 7 === 6 ? purple(part) : part,
  ),
  ...put(car(0xe64f8a, WHITE), [-0.13, 0.005, 0.38], 1, TURN),
];

/** The colours of a cherry tree, as a jacaranda has them. */
function purple(colour: Colour): Colour {
  const [red, green, blue] = [colour >> 16, (colour >> 8) & 255, colour & 255];
  return red > 200
    ? (Math.round(red * 0.72) << 16) | (Math.round(green * 0.78) << 8) | Math.min(Math.round(blue * 1.14), 255)
    : colour;
}

// ---- Buenos Aires

/** One of the houses at the old harbour, whose walls are of painted tin. */
function tinHouse(wall: Colour, second: Colour, shutters: Colour, [wide, high, deep]: Vector): Mesh {
  const lines = (width: number, z: number) =>
    each(Math.round(width / 0.026), (i) => {
      const x = -width / 2 + 0.013 + 0.026 * i;
      return flat(toned(wall, 0.88), [x - 0.004, 0, z], [x + 0.004, 0, z], [x + 0.004, high, z], [x - 0.004, high, z]);
    });
  const openings = (width: number, z: number, count: number) =>
    each(count, (i) => {
      const x = width * ((i + 0.5) / count - 0.5);
      const [w, h] = [0.017, 0.3 * high];
      const pane = (colour: Colour, from: number, to: number, low: number, at: number) =>
        flat(colour, [from, low, at], [to, low, at], [to, low + h, at], [from, low + h, at]);
      return [
        ...[
          ...pane(shutters, x - 2.1 * w, x + 2.1 * w, 0.58 * high, z + 0.002),
          ...pane(DARK, x - w, x + w, 0.58 * high, z + 0.004),
        ],
        ...pane(second, x - 1.5 * w, x + 1.5 * w, 0.06 * high, z + 0.002),
      ];
    });
  return [
    ...block(wall, [wide, high, deep], { top: toned(second, 1.05) }),
    ...[...lines(wide, deep / 2 + 0.001), ...put(lines(deep, wide / 2 + 0.001), [0, 0, 0], 1, Math.PI / 2)],
    ...[
      ...openings(wide, deep / 2, Math.round(wide / 0.075)),
      ...put(openings(deep, wide / 2, 1), [0, 0, 0], 1, Math.PI / 2),
    ],
    // A balcony and the edge of the roof
    ...put(block(second, [wide * 1.03, 0.014, 0.04]), [0, 0.48 * high, deep / 2 + 0.02]),
    ...put(block(second, [wide * 1.05, 0.016, deep * 1.08]), [0, high, 0]),
  ];
}

const obelisk = (): Mesh => {
  const white = 0xfaf6ee;
  return [
    ...[
      ...block(0xdcd6c8, [0.32, 0.018, 0.32], { top: 0xefe9dc }),
      ...put(block(0xdcd6c8, [0.24, 0.018, 0.24], { top: 0xefe9dc }), [0, 0.018, 0]),
    ],
    ...tower(white, [0.058, 0.036], [0.043, 0.93], [0, 1.02]),
    ...put(
      twoSides(windows({ across: 1, up: 1, share: 0.5, colour: DARK }, [-0.016, 0.84], [0.032, 0.08], 0.0465)),
      [0, 0, 0],
    ),
    ...put(
      twoSides(windows({ across: 1, up: 1, share: 0.5, colour: DARK }, [-0.022, 0.03], [0.044, 0.11], 0.0585)),
      [0, 0, 0],
    ),
  ];
};

export const buenosAires = (): Mesh => [
  ...ground(GRASS),
  ...strip(0xdcdfe6, 0.13, 0.33),
  ...put(
    [
      ...put(tinHouse(0xffc53d, 0xe8503f, 0x2f7fe0, [0.15, 0.24, 0.13]), [-0.29, 0, 0]),
      ...put(tinHouse(0x3f93f0, 0xffd35c, 0xff8a4c, [0.16, 0.3, 0.13]), [-0.13, 0, 0]),
      ...put(tinHouse(0xee5a47, 0x49c07a, 0xffd35c, [0.14, 0.22, 0.13]), [0.02, 0, 0]),
      ...put(tinHouse(0x4fc487, 0xff8ab5, 0xf6f0e2, [0.15, 0.27, 0.13]), [0.17, 0, 0]),
      ...put(tinHouse(0xff9550, 0x3f93f0, 0xfff1cc, [0.13, 0.2, 0.13]), [0.31, 0, 0]),
    ],
    [0.01, 0, -0.17],
    1.12,
    TURN,
  ),
  ...put(obelisk(), [0.08, 0, 0.1], 0.94, TURN),
  ...trees(["cherry", "elm"], [-0.4, 0.13, 0.15], [0.42, 0.1, 0.17], [-0.28, 0.23, 0.13]).map((part, i) =>
    i % 7 === 6 ? purple(part) : part,
  ),
  ...put(car(0x343c55, GOLD), [-0.15, 0.005, 0.38], 1, TURN),
];
