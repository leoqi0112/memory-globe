import { around, ball, bar, block, type Colour, each, flat, gable, type Mesh, put, sheet, turned } from "../kit";
import type { Vector } from "../sphere";
import {
  building,
  curvedRoof,
  DARK,
  dome,
  fourfold,
  GOLD,
  onion,
  row,
  toned,
  tower,
  twoSides,
  WHITE,
  windows,
} from "./parts";

// What the towns of a region are known for. Each stands in the middle of a town, about 0.6 high.

type Panes = { across?: number; up?: number; share?: number; colour?: Colour };

/** Doors and windows with a pointed arch, side by side on a wall that faces us. */
export const arches = (
  count: number,
  wide: number,
  low: number,
  high: number,
  z: number,
  colour = DARK,
  share = 0.5,
): Mesh =>
  each(count, (i) => {
    const step = wide / count;
    const [x, half] = [(i + 0.5) * step - wide / 2, (share * step) / 2];
    return flat(
      colour,
      [x - half, low, z],
      [x + half, low, z],
      [x + half, low + 0.7 * high, z],
      [x, low + high, z],
      [x - half, low + 0.7 * high, z],
    );
  });

/** A clock on a wall that faces us. */
export const clock = (radius: number, y: number, z: number): Mesh => {
  const disc = (colour: Colour, size: number, ahead: number) =>
    flat(
      colour,
      ...Array.from(
        { length: 12 },
        (_, i): Vector => [size * Math.cos((i / 6) * Math.PI), y + size * Math.sin((i / 6) * Math.PI), z + ahead],
      ),
    );
  return [
    ...disc(DARK, radius * 1.2, 0),
    ...disc(-0xfff3cf, radius, 0.001),
    ...flat(
      DARK,
      [-0.1 * radius, y, z + 0.002],
      [0.1 * radius, y, z + 0.002],
      [0.1 * radius, y + 0.8 * radius, z + 0.002],
      [-0.1 * radius, y + 0.8 * radius, z + 0.002],
    ),
    ...flat(
      DARK,
      [0, y - 0.1 * radius, z + 0.002],
      [0.6 * radius, y - 0.1 * radius, z + 0.002],
      [0.6 * radius, y + 0.1 * radius, z + 0.002],
      [0, y + 0.1 * radius, z + 0.002],
    ),
  ];
};

/** A house with a pitched roof. It shows us its long side, or its gable if it is turned. */
export function house(
  wall: Colour,
  roof: Colour,
  [wide, high, deep]: Vector,
  {
    rise = 0.8,
    isTurned = false,
    door = 0,
    chimney = 0,
    across = 3,
    up = 2,
    share = 0.5,
    colour,
  }: Panes & { rise?: number; isTurned?: boolean; door?: Colour; chimney?: Colour } = {},
): Mesh {
  const ridge = isTurned
    ? gable(roof, wall, [1.04 * deep, rise * wide, 1.16 * wide])
    : gable(roof, wall, [1.02 * wide, rise * deep, 1.16 * deep]);
  const top = rise * (isTurned ? wide : deep);
  return [
    ...building(wall, [wide, high, deep], { across, up, share, ...(colour === undefined ? {} : { colour }) }),
    ...put(ridge, [0, high, 0], 1, isTurned ? Math.PI / 2 : 0),
    ...(door
      ? flat(
          door,
          [-0.014, 0, deep / 2 + 0.004],
          [0.014, 0, deep / 2 + 0.004],
          [0.014, 0.046, deep / 2 + 0.004],
          [-0.014, 0.046, deep / 2 + 0.004],
        )
      : []),
    ...(chimney
      ? put(block(chimney, [0.022, 0.055, 0.022]), [
          isTurned ? -0.26 * wide : 0.3 * wide,
          high + 0.4 * top,
          isTurned ? 0.1 * deep : -0.1 * deep,
        ])
      : []),
  ];
}

/** A house with a flat roof and a low wall around it. */
export function flatHouse(
  wall: Colour,
  [wide, high, deep]: Vector,
  {
    trim = toned(wall, 1.1),
    awning = 0,
    door = 0,
    across = 3,
    up = 2,
    share = 0.46,
    colour,
  }: Panes & { trim?: Colour; awning?: Colour; door?: Colour } = {},
): Mesh {
  const z = deep / 2;
  return [
    ...building(wall, [wide, high, deep], {
      across,
      up,
      share,
      top: toned(wall, 0.92),
      ...(colour === undefined ? {} : { colour }),
    }),
    ...put(block(trim, [1.05 * wide, 0.012, 1.05 * deep]), [0, high, 0]),
    ...(door
      ? flat(door, [-0.013, 0, z + 0.004], [0.013, 0, z + 0.004], [0.013, 0.045, z + 0.004], [-0.013, 0.045, z + 0.004])
      : []),
    ...(awning
      ? sheet(
          awning,
          [-0.42 * wide, 0.052, z + 0.036],
          [0.42 * wide, 0.052, z + 0.036],
          [0.42 * wide, 0.07, z + 0.001],
          [-0.42 * wide, 0.07, z + 0.001],
        )
      : []),
  ];
}

// ---- Europe

/** A church whose tower stands in front. */
export function church(wall: Colour, roof: Colour, spire: Colour, { high = 0.3, tip = 0.32 } = {}): Mesh {
  return [
    ...put(
      [
        ...block(wall, [0.15, 0.15, 0.25]),
        ...put(gable(roof, wall, [0.26, 0.12, 0.175]), [0, 0.15, 0], 1, Math.PI / 2),
        ...put(arches(4, 0.22, 0.03, 0.09, 0.0765), [0, 0, 0], 1, Math.PI / 2),
        ...row(5, [0.076, 0, 0.115], [0.076, 0, -0.115], () => block(toned(wall, 0.94), [0.014, 0.12, 0.012])),
      ],
      [0, 0, -0.05],
    ),
    ...put(
      [
        ...tower(
          wall,
          [0.05, 0],
          [0.047, high, toned(wall, 0.9)],
          [0.054, high + 0.006, toned(wall, 0.9)],
          [0.054, high + 0.018, spire],
          [0, high + 0.018 + tip],
        ),
        ...twoSides([...arches(2, 0.066, high - 0.09, 0.065, 0.0485), ...clock(0.021, high - 0.125, 0.0486)]),
        ...arches(1, 0.05, 0, 0.075, 0.0508, 0x8b5a3c, 0.8),
        ...bar(GOLD, [0, high + 0.01 + tip, 0], [0, high + 0.075 + tip, 0], 0.007),
        ...bar(GOLD, [-0.016, high + 0.055 + tip, 0], [0.016, high + 0.055 + tip, 0], 0.007),
      ],
      [0, 0, 0.09],
    ),
  ];
}

/** A town hall with a clock tower. */
export const townHall = (wall: Colour, roof: Colour, cap: Colour): Mesh => [
  ...building(wall, [0.27, 0.15, 0.15], { across: 7, up: 2, share: 0.5 }),
  ...put(gable(roof, wall, [0.275, 0.09, 0.17]), [0, 0.15, 0]),
  ...arches(5, 0.25, 0, 0.055, 0.0775, toned(wall, 0.6), 0.6),
  ...put(
    [
      ...tower(
        wall,
        [0.042, 0],
        [0.04, 0.36, toned(wall, 0.9)],
        [0.048, 0.366, WHITE],
        [0.048, 0.38, cap],
        [0.034, 0.41, cap],
        [0.02, 0.45, WHITE],
        [0.02, 0.48, cap],
        [0, 0.58],
      ),
      ...twoSides([...clock(0.024, 0.315, 0.0412), ...arches(1, 0.05, 0.2, 0.06, 0.0412)]),
      ...put(ball(GOLD, 6), [0, 0.585, 0], 0.009),
    ],
    [0, 0, 0.055],
  ),
];

/** An Italian church with a dome, and its bell tower beside it. */
export const campanile = (wall: Colour, brick: Colour): Mesh => {
  const roof = 0xd9714a;
  return [
    ...put(
      [
        ...block(wall, [0.15, 0.15, 0.2]),
        ...put(gable(roof, wall, [0.205, 0.05, 0.165]), [0, 0.15, 0], 1, Math.PI / 2),
        ...arches(1, 0.05, 0, 0.08, 0.101, 0x7a5a48, 0.8),
        ...put(ball(0x9fc6e4, 8), [0, 0.13, 0.1], [0.018, 0.018, 0.003]),
        ...put(arches(3, 0.17, 0.04, 0.07, 0.076), [0, 0, 0], 1, Math.PI / 2),
        ...put(dome(roof, 0.065, { drum: 0.7, wall, pointed: 1.12, tip: 0.8 }), [0, 0.165, -0.045]),
      ],
      [0.055, 0, -0.01],
    ),
    ...put(
      [
        ...tower(
          brick,
          [0.038, 0],
          [0.037, 0.42, WHITE],
          [0.043, 0.426, WHITE],
          [0.043, 0.438, brick],
          [0.035, 0.44],
          [0.035, 0.5, WHITE],
          [0.042, 0.505, roof],
          [0, 0.6],
        ),
        ...twoSides([
          ...arches(2, 0.056, 0.445, 0.045, 0.036),
          ...arches(1, 0.03, 0.32, 0.06, 0.038),
          ...arches(1, 0.03, 0.18, 0.06, 0.0385),
        ]),
      ],
      [-0.09, 0, 0.03],
    ),
  ];
};

/** An Orthodox church with five golden or coloured domes. */
export const onionChurch = (wall: Colour, domes: [Colour, Colour]): Mesh => [
  ...block(toned(wall, 0.94), [0.25, 0.02, 0.22]),
  ...put(block(wall, [0.21, 0.16, 0.18]), [0, 0.02, 0]),
  ...twoSides(
    [...arches(3, 0.19, 0.06, 0.09, 0.0915), ...arches(3, 0.21, 0.165, 0.045, 0.0905, toned(wall, 0.92), 1)],
    [...arches(3, 0.16, 0.06, 0.09, 0.1065), ...arches(3, 0.18, 0.165, 0.045, 0.1055, toned(wall, 0.92), 1)],
  ),
  ...put(tower(toned(domes[0], 0.8), [0.108, 0], [0.04, 0.05]), [0, 0.18, 0], [1, 1, 0.86]),
  ...put(
    [
      ...turned(wall, 10, [0.04, 0], [0.04, 0.1]),
      ...put(onion(domes, 0.056), [0, 0.1, 0]),
      ...each(6, (i) => put(arches(1, 0.02, 0.02, 0.06, 0.04), [0, 0, 0], 1, (i / 6) * 2 * Math.PI)),
    ],
    [0, 0.2, 0],
  ),
  ...[-1, 1].flatMap((x) =>
    [-1, 1].flatMap((z) =>
      put(
        [...turned(wall, 8, [0.022, 0], [0.022, 0.075]), ...put(onion(domes, 0.032, 10), [0, 0.075, 0])],
        [0.074 * x, 0.18, 0.06 * z],
      ),
    ),
  ),
];

// ---- The Islamic world

const minaret = (wall: Colour, cap: Colour, high: number): Mesh => [
  ...turned(
    wall,
    9,
    [0.019, 0],
    [0.016, 0.62 * high, toned(wall, 0.86)],
    [0.027, 0.65 * high, WHITE],
    [0.027, 0.67 * high, wall],
    [0.013, 0.675 * high],
    [0.012, 0.86 * high, toned(wall, 0.86)],
    [0.019, 0.88 * high, cap],
    [0.014, 0.92 * high],
    [0, high],
  ),
  ...bar(GOLD, [0, high - 0.005, 0], [0, high + 0.035, 0], 0.006),
];

/** A mosque with a large dome and two minarets. */
export const mosque = (wall: Colour, colour: Colour, portal: Colour): Mesh => [
  ...block(toned(wall, 0.94), [0.3, 0.016, 0.24]),
  ...put(block(wall, [0.25, 0.12, 0.2]), [0, 0.016, 0]),
  ...twoSides(
    arches(5, 0.24, 0.03, 0.08, 0.1015, toned(wall, 0.62)),
    arches(4, 0.19, 0.03, 0.08, 0.1265, toned(wall, 0.62)),
  ),
  ...put(
    [...block(portal, [0.09, 0.17, 0.03]), ...arches(1, 0.074, 0, 0.14, 0.016, toned(portal, 0.55), 0.86)],
    [0, 0.01, 0.1],
  ),
  ...put(tower(wall, [0.09, 0], [0.09, 0.03]), [0, 0.136, -0.01]),
  ...put(dome(colour, 0.082, { drum: 0.42, wall, pointed: 1.16, tip: 0.7 }), [0, 0.166, -0.01]),
  ...fourfold(() => put(dome(colour, 0.026, { drum: 0.4, wall, pointed: 1.1, tip: 0.8 }), [0.092, 0.136, 0.074])),
  ...[-1, 1].flatMap((side) => put(minaret(wall, colour, 0.5), [0.15 * side, 0, 0.09])),
];

/** The square towers of the Maghreb, with green tiles below. */
export const squareMinaret = (wall: Colour): Mesh => [
  ...tower(
    wall,
    [0.055, 0],
    [0.053, 0.36, 0x3fa48c],
    [0.0535, 0.361, 0x3fa48c],
    [0.0535, 0.385, wall],
    [0.053, 0.386],
    [0.053, 0.41],
  ),
  ...fourfold(() => each(3, (i) => put(block(wall, [0.02, 0.022, 0.014]), [(i - 1) * 0.041, 0.41, 0.046]))),
  ...put(tower(wall, [0.028, 0], [0.028, 0.1, 0x3fa48c], [0.029, 0.101, 0x3fa48c], [0.029, 0.115]), [0, 0.41, 0]),
  ...put(dome(wall, 0.026, { drum: 0, tip: 0 }), [0, 0.525, 0]),
  ...each(3, (i) => put(ball(GOLD, 6), [0, 0.558 + 0.018 * i, 0], 0.009 - 0.002 * i)),
  ...twoSides([
    ...arches(1, 0.07, 0.24, 0.09, 0.0545, toned(wall, 0.6), 0.6),
    ...arches(2, 0.09, 0.11, 0.07, 0.0548, toned(wall, 0.6), 0.5),
  ]),
  // The hall beside it has a roof of green tiles.
  ...put(
    [
      ...block(WHITE, [0.17, 0.09, 0.17]),
      ...arches(3, 0.16, 0, 0.065, 0.0855, 0x8b5a3c, 0.6),
      ...put(tower(0x3fa48c, [0.092, 0], [0, 0.07]), [0, 0.09, 0]),
    ],
    [0.15, 0, 0.0],
  ),
];

/** A mosque of clay, with beams that stick out of its walls. */
export const mudMosque = (): Mesh => {
  const clay = 0xd9a066;
  const spike = (high: number, half: number): Mesh => [
    ...tower(
      clay,
      [half, 0],
      [half * 0.86, 0.72 * high],
      [half * 0.62, 0.82 * high],
      [half * 0.5, 0.92 * high],
      [0, high],
    ),
    ...each(4, (i) =>
      twoSides(
        row(
          3,
          [-0.55 * half, 0.24 * high + 0.13 * high * i, 0.9 * half],
          [0.55 * half, 0.24 * high + 0.13 * high * i, 0.9 * half],
          () => bar(0x7a5236, [0, 0, 0], [0, 0, 0.022], 0.007),
        ),
      ),
    ),
    ...put(ball(WHITE, 5), [0, high, 0], [0.01, 0.014, 0.01]),
  ];
  return [
    ...put(block(clay, [0.36, 0.15, 0.17], { narrow: 0.97 }), [0, 0, -0.05]),
    ...row(9, [-0.17, 0, 0.035], [0.17, 0, 0.035], () => tower(toned(clay, 1.06), [0.013, 0], [0.011, 0.16], [0, 0.2])),
    ...put(
      row(4, [-0.06, 0, 0.18], [0.06, 0, 0.18], () => tower(toned(clay, 1.06), [0.013, 0], [0.011, 0.16], [0, 0.2])),
      [0, 0, 0.05],
      1,
      Math.PI / 2,
    ),
    ...put(spike(0.38, 0.046), [-0.12, 0, 0.03]),
    ...put(spike(0.5, 0.052), [0, 0, 0.03]),
    ...put(spike(0.38, 0.046), [0.12, 0, 0.03]),
    ...arches(1, 0.05, 0, 0.09, 0.0835, 0x6b4630, 0.8),
  ];
};

// ---- South Asia

/** The tower above the gate of a temple in the south of India. */
export const gopuram = (): Mesh => {
  const colours = [0xf0b23c, 0x4fb3a5, 0xe8627a, 0x5f8fe0, 0xf28b4b, 0x9a6fd0];
  const half = (i: number) => 0.105 - 0.0105 * i;
  return [
    ...block(0xd9c4a0, [0.25, 0.1, 0.19]),
    ...arches(1, 0.08, 0, 0.085, 0.0965, DARK, 0.8),
    ...put(
      [
        ...each(7, (i) => [
          ...put(
            tower(colours[i % 6] as Colour, [half(i), 0], [half(i) - 0.006, 0.044]),
            [0, 0.056 * i, 0],
            [1.12, 1, 0.8],
          ),
          ...put(
            tower(toned(0xf6e2b5, 1), [half(i) + 0.004, 0], [half(i) + 0.004, 0.012]),
            [0, 0.056 * i + 0.044, 0],
            [1.12, 1, 0.8],
          ),
          // Little figures on every floor
          ...twoSides(
            row(7 - Math.floor(i / 2), [-half(i), 0.056 * i, 0.8 * half(i)], [half(i), 0.056 * i, 0.8 * half(i)], (n) =>
              block(colours[(i + 2 * n + 1) % 6] as Colour, [0.013, 0.036, 0.013]),
            ),
            row(
              5 - Math.floor(i / 2),
              [-0.7 * half(i), 0.056 * i, 1.12 * half(i)],
              [0.7 * half(i), 0.056 * i, 1.12 * half(i)],
              (n) => block(colours[(i + 2 * n) % 6] as Colour, [0.013, 0.036, 0.013]),
            ),
          ),
        ]),
        // The round roof, with golden pots on its ridge
        ...each(6, (i) => {
          const at = (n: number): [number, number] => [
            0.034 * Math.cos((n / 6) * Math.PI),
            0.392 + 0.05 * Math.sin((n / 6) * Math.PI),
          ];
          const [[z, y], [z2, y2]] = [at(i), at(i + 1)];
          return flat(0xf0b23c, [-0.055, y, z], [0.055, y, z], [0.055, y2, z2], [-0.055, y2, z2]);
        }),
        ...[-1, 1].flatMap((side) =>
          flat(
            0xe8627a,
            ...Array.from(
              { length: 7 },
              (_, n): Vector => [
                0.055 * side,
                0.392 + 0.05 * Math.sin((n / 6) * Math.PI),
                side * -0.034 * Math.cos((n / 6) * Math.PI) * -1,
              ],
            ),
          ),
        ),
        ...row(4, [-0.042, 0.44, 0], [0.042, 0.44, 0], () =>
          turned(GOLD, 6, [0.006, 0], [0.009, 0.01], [0.003, 0.02], [0, 0.036]),
        ),
      ],
      [0, 0.1, 0],
    ),
  ];
};

/** A temple from the north of India, whose tower is curved. A flag flies above it. */
export const shikhara = (stone: Colour): Mesh => {
  const spire = (high: number, wide: number): Mesh => [
    ...each(7, (i) => {
      const size = (n: number) => wide * (1 - 0.72 * (n / 7) ** 1.8);
      return tower(
        i % 2 ? toned(stone, 1.06) : stone,
        [size(i), (high * i) / 7],
        [size(i + 1) * 1.02, (high * (i + 1)) / 7],
        [0, (high * (i + 1)) / 7 + 0.0001],
      );
    }),
    ...put(
      turned(
        toned(stone, 1.1),
        10,
        [0.24 * wide, 0],
        [0.42 * wide, 0.03 * high],
        [0.24 * wide, 0.07 * high],
        [0.1 * wide, 0.08 * high],
      ),
      [0, high, 0],
    ),
    ...put(turned(GOLD, 6, [0.1 * wide, 0], [0.16 * wide, 0.05 * high], [0, 0.14 * high]), [0, 1.07 * high, 0]),
  ];
  return [
    ...block(toned(stone, 0.88), [0.2, 0.04, 0.34], { top: toned(stone, 1.05) }),
    ...put(spire(0.42, 0.075), [0, 0.04, -0.07]),
    ...fourfold(() => put(spire(0.2, 0.03), [0.062, 0.04, 0.062])).map((part, i) => (i % 7 === 2 ? part - 0.07 : part)),
    ...put(
      [
        ...block(stone, [0.13, 0.075, 0.13]),
        ...put(tower(toned(stone, 1.06), [0.075, 0], [0.05, 0.03], [0.05, 0.032], [0, 0.08]), [0, 0.075, 0]),
        ...twoSides(arches(2, 0.11, 0.004, 0.06, 0.0665)),
      ],
      [0, 0.04, 0.09],
    ),
    ...bar(0x8b6a4c, [0, 0.5, -0.07], [0, 0.61, -0.07], 0.006),
    ...sheet(0xff8a2c, [0, 0.61, -0.07], [0, 0.56, -0.07], [0.075, 0.578, -0.07]),
  ];
};

/** A mosque of the Mughals: red stone and three white domes with stripes. */
export const mughalMosque = (): Mesh => {
  const red = 0xd0654c;
  const bulb = (radius: number): Mesh => [
    ...turned(
      WHITE,
      14,
      [0.72 * radius, 0],
      [0.72 * radius, 0.4 * radius],
      [radius, 0.95 * radius],
      [0.92 * radius, 1.35 * radius],
      [0.5 * radius, 1.85 * radius],
      [0.12 * radius, 2.15 * radius],
      [0, 2.2 * radius],
    ),
    ...put(turned(GOLD, 6, [0.08 * radius, 0], [0.16 * radius, 0.2 * radius], [0, 0.7 * radius]), [
      0,
      2.12 * radius,
      0,
    ]),
  ];
  return [
    ...block(toned(red, 0.86), [0.36, 0.035, 0.24], { top: 0xf0c7a8 }),
    ...put(
      [
        ...block(red, [0.3, 0.11, 0.13]),
        ...arches(7, 0.29, 0, 0.09, 0.0665, 0xf6e6d6, 0.72),
        ...arches(7, 0.29, 0, 0.076, 0.068, 0x7a3a34, 0.5),
        ...put(
          [
            ...block(red, [0.09, 0.17, 0.03]),
            ...arches(1, 0.075, 0, 0.145, 0.0155, 0xf6e6d6, 0.9),
            ...arches(1, 0.055, 0, 0.12, 0.017, 0x7a3a34, 0.9),
          ],
          [0, 0, 0.066],
        ),
        ...put(bulb(0.05), [0, 0.11, -0.01]),
        ...[-1, 1].flatMap((side) => put(bulb(0.038), [0.095 * side, 0.11, -0.01])),
        ...[-1, 1].flatMap((side) =>
          put(
            [
              ...each(5, (i) =>
                turned(i % 2 ? WHITE : red, 9, [0.02 - 0.001 * i, 0.075 * i], [0.019 - 0.001 * i, 0.075 * (i + 1)]),
              ),
              ...put(
                turned(
                  red,
                  9,
                  [0.024, 0],
                  [0.024, 0.008, WHITE],
                  [0.013, 0.009, WHITE],
                  [0.013, 0.035],
                  [0.02, 0.036],
                  [0.014, 0.055],
                  [0, 0.075],
                ),
                [0, 0.375, 0],
              ),
            ],
            [0.165 * side, 0, 0.05],
          ),
        ),
      ],
      [0, 0.035, -0.03],
    ),
  ];
};

// ---- East and South-East Asia

/** A tower with a roof over every floor. */
export const pagoda = (wall: Colour, roof: Colour, trim: Colour, floors = 5): Mesh => {
  const step = 0.45 / floors;
  return [
    ...block(0xd8cfbe, [0.24, 0.03, 0.24], { top: 0xeae2d2 }),
    ...each(floors, (i) => {
      const wide = 0.15 - (0.065 * i) / (floors - 1);
      return put(
        [
          ...block(wall, [wide, 0.6 * step, wide]),
          ...twoSides([
            ...arches(3, wide * 0.9, 0.004, 0.42 * step, wide / 2 + 0.001, i % 2 ? -0xffdf9a : DARK, 0.5),
            ...row(4, [-wide / 2, 0, wide / 2], [wide / 2, 0, wide / 2], () => block(trim, [0.009, 0.6 * step, 0.009])),
          ]),
          ...put(curvedRoof(roof, [wide * 1.75, 0.62 * step, wide * 1.75], i === floors - 1 ? 0 : 0.012, 0.018, 6), [
            0,
            0.52 * step,
            0,
          ]),
        ],
        [0, 0.03 + step * i, 0],
      );
    }),
    ...put(
      [
        ...turned(GOLD, 7, [0.014, 0], [0.008, 0.02], [0.006, 0.12], [0, 0.17]),
        ...each(4, (i) =>
          put(turned(GOLD, 9, [0.019 - 0.002 * i, 0], [0.019 - 0.002 * i, 0.006]), [0, 0.04 + 0.022 * i, 0]),
        ),
      ],
      [0, 0.03 + 0.45 + 0.1 * step, 0],
    ),
  ];
};

/** The keep of a Japanese castle, on walls of rough stone. */
export const keep = (): Mesh => {
  const roof = 0x56698c;
  const floor = (wide: number, deep: number, y: number, high: number, over: number, ridge: number): Mesh => [
    ...put(
      [
        ...block(WHITE, [wide, high, deep]),
        ...twoSides(
          windows(
            { across: 5, up: 1, share: 0.42, colour: DARK },
            [-0.42 * wide, 0.22 * high],
            [0.84 * wide, 0.62 * high],
            deep / 2 + 0.002,
          ),
          windows(
            { across: 4, up: 1, share: 0.42, colour: DARK },
            [-0.42 * deep, 0.22 * high],
            [0.84 * deep, 0.62 * high],
            wide / 2 + 0.002,
          ),
        ),
      ],
      [0, y, 0],
    ),
    ...put(curvedRoof(roof, [wide * 1.42, over, deep * 1.46], ridge, 0.02, 6), [0, y + high * 0.96, 0]),
  ];
  return [
    ...tower(0xa89f93, [0.15, 0], [0.115, 0.1, 0xc2b9ac], [0, 0.1001]),
    ...floor(0.21, 0.18, 0.1, 0.075, 0.06, 0.09),
    ...put(gable(roof, WHITE, [0.1, 0.05, 0.085]), [0, 0.185, 0.085], 1, Math.PI / 2),
    ...floor(0.16, 0.135, 0.205, 0.07, 0.055, 0.07),
    ...floor(0.115, 0.1, 0.305, 0.07, 0.085, 0.085),
    ...[-1, 1].flatMap((side) => [...bar(GOLD, [0.04 * side, 0.45, 0], [0.05 * side, 0.485, 0], 0.012)]),
  ];
};

/** A golden stupa with small ones around it. */
export const stupa = (base = WHITE): Mesh => {
  const bell = (size: number): Mesh =>
    put(
      turned(
        GOLD,
        14,
        [0.1, 0],
        [0.104, 0.02],
        [0.092, 0.035],
        [0.09, 0.09],
        [0.072, 0.15],
        [0.042, 0.19],
        [0.044, 0.2],
        [0.032, 0.23],
        [0.034, 0.24],
        [0.022, 0.29],
        [0.024, 0.3],
        [0.012, 0.36],
        [0.016, 0.385],
        [0, 0.47],
      ),
      [0, 0, 0],
      size,
    );
  return [
    ...each(3, (i) =>
      put(
        tower(
          i % 2 ? base : toned(base, 0.94),
          [0.16 - 0.022 * i, 0],
          [0.156 - 0.022 * i, 0.036, i === 2 ? GOLD : base],
          [0, 0.0361],
        ),
        [0, 0.036 * i, 0],
      ),
    ),
    ...put(bell(1), [0, 0.108, 0]),
    ...fourfold(() => put(bell(0.34), [0.125, 0.036, 0.125])),
    ...each(6, (i) =>
      put(block(i % 2 ? base : toned(base, 0.84), [0.05, 0.018 * (6 - i), 0.013]), [0, 0, 0.122 + 0.013 * i]),
    ),
  ];
};

/** A white stupa of the Himalaya, whose eyes look into all directions. */
export const watchfulStupa = (): Mesh => [
  // Square terraces, the white dome, and the tower with the eyes
  ...each(3, (i) =>
    put(tower(WHITE, [0.27 - 0.045 * i, 0], [0.27 - 0.045 * i, 0.036, 0xf1ead8], [0, 0.0361]), [0, 0.036 * i, 0]),
  ),
  ...put(
    turned(
      WHITE,
      22,
      [0.185, 0],
      [0.19, 0.03, 0xffd98a],
      [0.19, 0.036, WHITE],
      [0.182, 0.07],
      [0.155, 0.115],
      [0.11, 0.15],
      [0.05, 0.17],
      [0, 0.172],
    ),
    [0, 0.105, 0],
  ),
  ...put(
    [
      ...block(GOLD, [0.088, 0.07, 0.088]),
      ...twoSides([
        ...[-1, 1].flatMap((side) => [
          ...flat(
            WHITE,
            [0.02 * side - 0.014, 0.036, 0.045],
            [0.02 * side, 0.026, 0.045],
            [0.02 * side + 0.014, 0.036, 0.045],
            [0.02 * side, 0.045, 0.045],
          ),
          ...flat(
            0x2b3350,
            [0.02 * side - 0.0055, 0.031, 0.046],
            [0.02 * side + 0.0055, 0.031, 0.046],
            [0.02 * side + 0.0055, 0.041, 0.046],
            [0.02 * side - 0.0055, 0.041, 0.046],
          ),
          ...bar(0xe8443a, [0.02 * side - 0.016, 0.052, 0.045], [0.02 * side + 0.016, 0.054, 0.045], 0.005),
        ]),
        ...flat(0xe8443a, [-0.003, 0.014, 0.046], [0.005, 0.014, 0.046], [0.002, 0.03, 0.046], [-0.002, 0.03, 0.046]),
      ]),
      ...put(block(0xe8602f, [0.11, 0.014, 0.11], { top: GOLD }), [0, 0.07, 0]),
      ...each(9, (i) =>
        put(
          tower(i % 2 ? GOLD : toned(GOLD, 0.86), [0.043 - 0.0042 * i, 0], [0.0415 - 0.0042 * i, 0.0145], [0, 0.0146]),
          [0, 0.084 + 0.0145 * i, 0],
        ),
      ),
      ...put(turned(GOLD, 12, [0.03, 0], [0.036, 0.008], [0.012, 0.016], [0.014, 0.034], [0, 0.056]), [0, 0.214, 0]),
    ],
    [0, 0.27, 0],
  ),
];
/** The flags that people hang up there. */
export const PRAYER_FLAGS = [0x2f7fe0, WHITE, 0xe8443a, 0x49b06a, GOLD];

/** A shrine from Bali or Java: thatched roofs, one above the other. */
export const meru = (): Mesh => [
  ...block(0xb5654a, [0.22, 0.05, 0.22], { top: 0xd8b48c }),
  ...put(block(0xc7a27a, [0.16, 0.05, 0.16]), [0, 0.05, 0]),
  ...each(6, (i) => {
    const wide = 0.12 - 0.014 * i;
    return put(
      [
        ...block(i % 2 ? 0xc9443a : 0xb5382f, [wide * 0.62, 0.04, wide * 0.62]),
        ...put(tower(GOLD, [wide * 0.4, 0], [wide * 0.4, 0.007]), [0, 0.032, 0]),
        ...put(
          tower(0x6b5444, [wide * 0.98, 0, 0x51403a], [wide, 0.012, 0x6b5444], [wide * 0.36, 0.05], [0, 0.0501]),
          [0, 0.036, 0],
        ),
      ],
      [0, 0.1 + 0.075 * i, 0],
    );
  }),
  ...put(turned(GOLD, 6, [0.012, 0], [0.018, 0.014], [0, 0.06]), [0, 0.555, 0]),
  // The gate looks as if somebody had split it in two.
  ...[-1, 1].flatMap((side) =>
    put(
      each(4, (i) =>
        put(block(i % 2 ? 0xd8b48c : 0xb5654a, [0.052 - 0.011 * i, 0.044, 0.05 - 0.008 * i]), [
          -side * (0.026 - 0.0055 * i) * -1,
          0.044 * i,
          0,
        ]),
      ),
      [0.052 * side + 0.0, 0, 0.17],
    ),
  ),
];

// ---- The New World and Africa

/** A church from colonial times, with two towers. */
export const twinTowers = (wall: Colour, trim: Colour, caps: Colour): Mesh => [
  ...block(toned(trim, 0.9), [0.29, 0.02, 0.24]),
  ...put(block(wall, [0.19, 0.17, 0.2]), [0, 0.02, -0.02]),
  ...put(arches(3, 0.17, 0.06, 0.08, 0.0965), [0, 0, -0.02], 1, Math.PI / 2),
  ...put(dome(caps, 0.066, { drum: 0.55, wall, pointed: 1.05, tip: 0.7 }), [0, 0.19, -0.05]),
  ...put(
    [
      ...block(wall, [0.14, 0.2, 0.03]),
      ...flat(
        wall,
        [-0.07, 0.2, 0.015],
        [0.07, 0.2, 0.015],
        [0.045, 0.235, 0.015],
        [0, 0.25, 0.015],
        [-0.045, 0.235, 0.015],
      ),
      ...arches(1, 0.05, 0, 0.09, 0.0165, 0x8b5a3c, 0.9),
      ...put(ball(0x9fc6e4, 8), [0, 0.15, 0.016], [0.018, 0.018, 0.003]),
      ...each(2, (i) => put(block(trim, [0.142, 0.009, 0.006]), [0, 0.105 + 0.086 * i, 0.016])),
    ],
    [0, 0.02, 0.085],
  ),
  ...[-1, 1].flatMap((side) =>
    put(
      [
        ...tower(
          wall,
          [0.035, 0],
          [0.035, 0.24, trim],
          [0.04, 0.245, trim],
          [0.04, 0.256, wall],
          [0.03, 0.257],
          [0.03, 0.33, trim],
          [0.035, 0.334, trim],
          [0.035, 0.343, caps],
          [0.024, 0.36],
          [0.02, 0.4],
          [0, 0.43],
        ),
        ...twoSides([
          ...arches(1, 0.045, 0.264, 0.055, 0.0305, DARK, 0.7),
          ...arches(1, 0.036, 0.13, 0.055, 0.0355, DARK, 0.7),
        ]),
        ...bar(GOLD, [0, 0.42, 0], [0, 0.475, 0], 0.006),
        ...bar(GOLD, [-0.013, 0.458, 0], [0.013, 0.458, 0], 0.006),
      ],
      [0.1 * side, 0.02, 0.075],
    ),
  ),
];

/** A skyscraper of the thirties, which grows narrower towards its spire. */
export const decoTower = (wall: Colour, crown: Colour): Mesh => {
  const tier = (half: number, low: number, high: number, across: number) => [
    ...put(block(wall, [2 * half, high - low, 2 * half], { top: toned(wall, 1.08) }), [0, low, 0]),
    ...twoSides(
      windows(
        { across, up: Math.round((high - low) / 0.04), share: 0.56, colour: 0x7f9cc4 },
        [-half * 0.88, low + 0.012],
        [half * 1.76, high - low - 0.024],
        half + 0.002,
      ),
    ),
  ];
  return [
    ...tier(0.085, 0, 0.2, 5),
    ...tier(0.066, 0.2, 0.42, 4),
    ...tier(0.045, 0.42, 0.54, 3),
    ...put(
      tower(crown, [0.036, 0], [0.026, 0.05], [0.016, 0.09], [0.006, 0.11], [0.004, 0.19], [0, 0.2]),
      [0, 0.54, 0],
    ),
  ];
};

/** A tower of glass whose roof slopes, and one beside it. */
export const glassTowers = (): Mesh => {
  const sloped = (glass: Colour, [w, d]: [number, number], low: number, high: number): Mesh => {
    const [x, z] = [w / 2, d / 2];
    const lines = (count: number, wide: number, at: number) =>
      each(count, (i) =>
        flat(
          0xd4ecf8,
          [-wide / 2, 0.04 + 0.05 * i, at],
          [wide / 2, 0.04 + 0.05 * i, at],
          [wide / 2, 0.05 + 0.05 * i, at],
          [-wide / 2, 0.05 + 0.05 * i, at],
        ),
      );
    const count = Math.floor((low - 0.03) / 0.05);
    return [
      ...flat(glass, [-x, 0, z], [x, 0, z], [x, low, z], [-x, high, z]),
      ...flat(toned(glass, 0.9), [x, 0, z], [x, 0, -z], [x, low, -z], [x, low, z]),
      ...flat(glass, [x, 0, -z], [-x, 0, -z], [-x, high, -z], [x, low, -z]),
      ...flat(glass, [-x, 0, -z], [-x, 0, z], [-x, high, z], [-x, high, -z]),
      ...flat(WHITE, [-x, high, z], [x, low, z], [x, low, -z], [-x, high, -z]),
      ...lines(count, w, z + 0.002),
      ...put(lines(count, d, x + 0.002), [0, 0, 0], 1, Math.PI / 2),
    ];
  };
  return [
    ...put(sloped(0x4f9ad0, [0.12, 0.11], 0.46, 0.58), [-0.03, 0, -0.03]),
    ...put(sloped(0x7fc4dc, [0.09, 0.09], 0.35, 0.3), [0.09, 0, 0.03]),
  ];
};

/** An office tower as in Nairobi, with a round top, and a hall like a closed flower. */
export const roundTower = (): Mesh => {
  const clay = 0xe09a64;
  return [
    ...turned(
      clay,
      16,
      [0.06, 0],
      [0.06, 0.44, toned(clay, 0.8)],
      [0.08, 0.455, clay],
      [0.086, 0.49, toned(clay, 1.1)],
      [0.062, 0.5, clay],
      [0.03, 0.501],
      [0.03, 0.53],
      [0, 0.531],
    ),
    ...each(12, (i) => put(turned(0x5a6b8c, 16, [0.0612, 0], [0.0612, 0.014]), [0, 0.02 + 0.034 * i, 0])),
    ...each(8, (i) => put(block(toned(clay, 1.1), [0.011, 0.44, 0.011]), around(i + 0.5, 8, 0.061, 0))),
    ...put(turned(0x5a6b8c, 16, [0.085, 0], [0.0875, 0.012]), [0, 0.466, 0]),
    ...put(turned(toned(clay, 1.08), 10, [0.072, 0], [0.078, 0.03, clay], [0.045, 0.1], [0, 0.17]), [0.15, 0, 0.05]),
    ...bar(0xe8443a, [0, 0.53, 0], [0, 0.62, 0], 0.007),
  ];
};

/** A lighthouse on its rock. */
export const lighthouse = (stripe: Colour): Mesh => [
  ...turned(0xb9ab98, 11, [0.105, 0], [0.09, 0.03], [0, 0.0301]),
  ...put(
    [
      ...turned(
        WHITE,
        14,
        [0.054, 0],
        [0.048, 0.1, stripe],
        [0.0465, 0.101, stripe],
        [0.041, 0.2, WHITE],
        [0.041, 0.201, WHITE],
        [0.036, 0.29, stripe],
        [0.0355, 0.291, stripe],
        [0.032, 0.36, DARK],
        [0.048, 0.366, DARK],
        [0.048, 0.374, WHITE],
        [0.024, 0.375, -0xffe48a],
        [0.024, 0.43, stripe],
        [0.034, 0.432, stripe],
        [0, 0.48],
      ),
      ...each(9, (i) => bar(WHITE, around(i, 9, 0.046, 0.374), around(i, 9, 0.046, 0.396), 0.005)),
      ...arches(1, 0.04, 0, 0.06, 0.055, 0x8b5a3c, 0.7),
      ...put(house(WHITE, stripe, [0.12, 0.07, 0.09], { across: 2, up: 1, rise: 0.6 }), [0.12, -0.02, 0.0]),
    ],
    [-0.02, 0.03, 0],
  ),
];

/** A clock tower as in many towns that the British built. */
export const clockTower = (wall: Colour, trim: Colour, cap: Colour): Mesh => [
  ...tower(trim, [0.085, 0], [0.08, 0.03], [0, 0.0301]),
  ...tower(
    wall,
    [0.052, 0.03],
    [0.05, 0.36, trim],
    [0.058, 0.366, trim],
    [0.058, 0.38, wall],
    [0.046, 0.381],
    [0.046, 0.46, trim],
    [0.053, 0.466, trim],
    [0.053, 0.476, cap],
    [0.02, 0.56],
    [0.006, 0.59],
    [0, 0.66],
  ),
  ...fourfold(() => [
    ...put(block(trim, [0.014, 0.33, 0.014]), [0.048, 0.03, 0.048]),
    ...put(turned(trim, 5, [0.009, 0], [0, 0.05]), [0.047, 0.476, 0.047]),
  ]),
  ...twoSides([
    ...clock(0.03, 0.315, 0.0515),
    ...arches(2, 0.072, 0.39, 0.06, 0.0465),
    ...arches(1, 0.05, 0.14, 0.1, 0.0515, DARK, 0.6),
    ...arches(1, 0.05, 0.03, 0.08, 0.0525, 0x8b5a3c, 0.8),
  ]),
];

/** A church of clay bricks, as in New Mexico. */
export const adobeChurch = (): Mesh => {
  const clay = 0xdf9d72;
  return [
    ...put(block(clay, [0.17, 0.15, 0.24], { narrow: 0.96 }), [0, 0, -0.04]),
    ...[-1, 1].flatMap((side) =>
      put(
        [
          ...tower(clay, [0.045, 0], [0.038, 0.24], [0.036, 0.3], [0, 0.301]),
          ...twoSides(arches(1, 0.04, 0.215, 0.055, 0.0395, DARK, 0.7)),
          ...bar(WHITE, [0, 0.3, 0], [0, 0.37, 0], 0.009),
          ...bar(WHITE, [-0.02, 0.348, 0], [0.02, 0.348, 0], 0.009),
        ],
        [0.085 * side, 0, 0.08],
      ),
    ),
    ...put(
      [
        ...block(clay, [0.1, 0.18, 0.05]),
        ...arches(1, 0.06, 0, 0.09, 0.026, 0x3f8f9c, 0.8),
        ...row(4, [-0.036, 0.13, 0.025], [0.036, 0.13, 0.025], () => bar(0x8b5a3c, [0, 0, 0], [0, 0, 0.02], 0.009)),
        ...arches(1, 0.04, 0.145, 0.03, 0.026, DARK, 0.7),
      ],
      [0, 0, 0.075],
    ),
    ...put(
      row(5, [-0.08, 0.12, 0.084], [0.08, 0.12, 0.084], () => bar(0x8b5a3c, [0, 0, 0], [0, 0, 0.022], 0.009)),
      [0, 0, -0.05],
      1,
      Math.PI / 2,
    ),
  ];
};
