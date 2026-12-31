import {
  around,
  ball,
  bar,
  block,
  type Colour,
  each,
  faceted,
  flat,
  gable,
  gateway,
  type Mesh,
  put,
  sheet,
  surface,
  turned,
} from "../kit";
import type { Vector } from "../sphere";
import {
  building,
  bunting,
  camel,
  DARK,
  dome,
  fourfold,
  GLASS,
  GOLD,
  GRASS,
  ground,
  patch,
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
  twoSides,
  WHITE,
  windows,
} from "./parts";
import { arches, PRAYER_FLAGS, watchfulStupa } from "./town-parts";

// ---- Singapore

export const singapore = (): Mesh => {
  /** A tree of steel, with plants on its trunk. */
  const supertree = (high: number, colour: Colour): Mesh => [
    ...turned(0x7a5ab8, 9, [0.03, 0], [0.017, 0.3 * high], [0.018, 0.72 * high], [0.05, 0.92 * high]),
    ...each(14, (i) => {
      const [low, up] = [around(i, 14, 0.02, 0.66 * high), around(i + 0.5, 14, 0.088, high)];
      return [
        ...bar(colour, low, up, 0.007),
        ...bar(colour, around(i, 14, 0.056, 0.9 * high), around(i + 1, 14, 0.056, 0.9 * high), 0.005),
      ];
    }),
    ...each(3, (i) =>
      put(ball(0x5fb04b, 6), around(i * 4 + 1, 12, 0.016, high * (0.2 + 0.14 * i)), [0.018, 0.02, 0.018]),
    ),
  ];
  /** Half a lion and half a fish, which spits water into the bay. */
  const merlion = (): Mesh => {
    const stone = 0xf7f5ee;
    const z = 0.036;
    return [
      ...turned(0xd3dae8, 14, [0.075, 0], [0.07, 0.02], [0, 0.0201]),
      ...turned(stone, 10, [0.05, 0.02], [0.056, 0.05], [0.044, 0.11], [0.034, 0.16]),
      ...each(3, (i) =>
        put(turned(0xd9deea, 10, [0.054 - 0.005 * i, 0], [0.049 - 0.005 * i, 0.012]), [0, 0.05 + 0.034 * i, 0]),
      ),
      ...sheet(stone, [-0.04, 0.05, -0.03], [-0.095, 0.09, -0.05], [-0.075, 0.115, -0.045], [-0.03, 0.1, -0.03]),
      ...put(ball(0xd8d5ca, 9), [0, 0.188, -0.014], [0.06, 0.062, 0.042]),
      ...put(ball(stone, 9), [0, 0.19, 0.008], [0.04, 0.042, 0.038]),
      ...put(block(stone, [0.036, 0.026, 0.03]), [0, 0.165, z]),
      ...[-1, 1].flatMap((side) => put(block(DARK, [0.009, 0.009, 0.004]), [0.016 * side, 0.2, z + 0.009])),
      ...[-1, 1].flatMap((side) => put(ball(stone, 5), [0.034 * side, 0.226, 0], 0.012)),
      ...each(5, (i) => {
        const at = (n: number): Vector => [0, 0.172 + 0.012 * n - 0.0092 * n * n, 0.064 + 0.021 * n];
        return bar(0xc4f0fd, at(i), at(i + 1), 0.013);
      }),
      ...put(ball(WHITE, 7), [0, 0.004, 0.166], [0.028, 0.008, 0.02]),
    ];
  };
  const hotel = (x: number): Mesh =>
    put(
      [
        ...[-1, 1].flatMap((side) => {
          // Two slabs that lean on each other
          const [low, up] = [0.05 * side, 0.012 * side];
          const half = 0.017;
          const corners = (z: number, y: number): [Vector, Vector] => [
            [-0.055, y, z],
            [0.055, y, z],
          ];
          const [front, back] = [half, -half];
          const quad = (colour: Colour, a: [Vector, Vector], b: [Vector, Vector]) =>
            flat(colour, a[0], a[1], b[1], b[0]);
          return [
            ...quad(0x9fc6e4, corners(low + front, 0), corners(up + front, 0.4)),
            ...quad(
              0x9fc6e4,
              corners(low + back, 0).toReversed() as [Vector, Vector],
              corners(up + back, 0.4).toReversed() as [Vector, Vector],
            ),
            ...flat(
              0xe8edf6,
              [0.055, 0, low + front],
              [0.055, 0, low + back],
              [0.055, 0.4, up + back],
              [0.055, 0.4, up + front],
            ),
            ...flat(
              0xe8edf6,
              [-0.055, 0, low + back],
              [-0.055, 0, low + front],
              [-0.055, 0.4, up + front],
              [-0.055, 0.4, up + back],
            ),
          ];
        }),
        ...each(9, (i) => {
          const y = 0.03 + 0.04 * i;
          return put(block(WHITE, [0.114, 0.01, 0.004]), [0, y, 0.067 - (0.038 * y) / 0.4 + 0.001]);
        }),
      ],
      [x, 0, 0],
    );
  return [
    ...ground(GRASS),
    ...strip(0x35b6e4, 0.4, 0.32, TURN, 0.006),
    ...strip(0x86dcf6, 0.018, 0.38, TURN, 0.008),
    ...strip(0xe9edf5, 0.03, 0.115),
    ...put(
      [
        ...each(3, (i) => hotel(-0.15 + 0.15 * i)),
        // A ship seems to have run aground on top of them.
        ...each(12, (i) => {
          const at = (n: number, y: number, side: number): Vector => {
            const share = (n / 12) * 2 - 1;
            const wide = 0.05 * Math.max(1 - Math.abs(share) ** 3.2, 0.04) ** 0.6;
            return [0.27 * share + 0.02, y + 0.012 * share * share, side * wide];
          };
          const [a, b] = [i, i + 1];
          return [
            ...flat(0xf4f1ea, at(a, 0.4, 0.7), at(b, 0.4, 0.7), at(b, 0.432, 1), at(a, 0.432, 1)),
            ...flat(0xf4f1ea, at(b, 0.4, -0.7), at(a, 0.4, -0.7), at(a, 0.432, -1), at(b, 0.432, -1)),
            ...flat(0x7ed0ea, at(a, 0.432, 1), at(b, 0.432, 1), at(b, 0.432, -1), at(a, 0.432, -1)),
          ];
        }),
        ...each(6, (i) => put(ball(0x5fb04b, 5), [-0.16 + 0.075 * i, 0.448, -0.012], [0.016, 0.018, 0.014])),
      ],
      [0.06, 0, -0.15],
      1.1,
      TURN,
    ),
    ...put(supertree(0.3, 0xf07ab0), [-0.37, 0, -0.06], 1.02),
    ...put(supertree(0.22, 0xff9f5c), [-0.29, 0, 0.07], 0.95),
    ...put(supertree(0.24, 0xa78bf0), [-0.42, 0, 0.09], 0.9),
    ...put(merlion(), [0.25, 0.006, 0.15], 1.12, 0.12),
    ...trees(["palm", "jungle"], [0.44, -0.04, 0.17], [0.35, -0.22, 0.16], [-0.2, -0.3, 0.16]),
    ...trees(["boat"], [-0.12, 0.37, 0.11]),
  ];
};

// ---- Bangkok

const tukTuk = (): Mesh => [
  ...put(block(0x2f7fe0, [0.095, 0.028, 0.05], { top: 0x2f6bc9 }), [0, 0.014, 0]),
  ...put(block(0xe8443a, [0.028, 0.03, 0.044]), [-0.026, 0.042, 0]),
  ...[-1, 1].flatMap((z) => [
    ...bar(GOLD, [-0.044, 0.04, 0.021 * z], [-0.044, 0.09, 0.021 * z], 0.005),
    ...bar(GOLD, [0.03, 0.04, 0.021 * z], [0.024, 0.09, 0.021 * z], 0.005),
  ]),
  ...put(block(0xffc53d, [0.098, 0.011, 0.056], { narrow: 0.88 }), [-0.008, 0.088, 0]),
  ...[
    [-0.03, 0.024],
    [-0.03, -0.024],
    [0.042, 0],
  ].flatMap(([x, z]) => put(ball(DARK, 7), [x as number, 0.014, z as number], [0.014, 0.014, 0.005])),
];

export const bangkok = (): Mesh => {
  const [red, green] = [0xe8602f, 0x2f9a6a];
  /** A temple hall: three roofs, one over the other, with golden points. */
  const hall = (): Mesh => [
    ...block(0xf3ead8, [0.3, 0.024, 0.42]),
    ...put(building(WHITE, [0.2, 0.13, 0.34], { across: 3, up: 1, share: 0.4, colour: 0xc98f2a }), [0, 0.024, 0]),
    ...row(4, [-0.1, 0.024, 0.19], [0.1, 0.024, 0.19], () => turned(GOLD, 7, [0.009, 0], [0.008, 0.13])),
    ...each(3, (i) => {
      const [wide, long, y, rise] = [0.27 - 0.05 * i, 0.44 - 0.1 * i, 0.135 + 0.046 * i, 0.16 - 0.012 * i];
      return [
        ...put(gable(green, 0xc2362e, [long, rise, wide]), [0, y, 0], 1, Math.PI / 2),
        ...put(gable(red, 0xc2362e, [long + 0.004, rise * 0.86, wide * 0.8]), [0, y + 0.026, 0], 1, Math.PI / 2),
        // The golden edge of the gable, and the horn at its top
        ...[-1, 1].flatMap((side) =>
          bar(GOLD, [(side * wide) / 2, y, long / 2 + 0.004], [0, y + rise, long / 2 + 0.004], 0.011),
        ),
        ...bar(GOLD, [0, y + rise - 0.006, long / 2], [0, y + rise + 0.05, long / 2 + 0.022], 0.009),
        ...put(
          turned(GOLD, 8, [0.03, 0], [0.03, 0.004], [0, 0.0041]),
          [0, y + 0.03, long / 2 + 0.006],
          [1, 1, 0.1],
        ).map((part) => part),
      ];
    }),
  ];
  const chedi = (): Mesh => [
    ...each(3, (i) =>
      put(tower(GOLD, [0.13 - 0.018 * i, 0], [0.126 - 0.018 * i, 0.028], [0, 0.0281]), [0, 0.028 * i, 0]),
    ),
    ...put(
      turned(
        GOLD,
        16,
        [0.094, 0],
        [0.098, 0.02],
        [0.086, 0.034],
        [0.088, 0.05],
        [0.082, 0.1],
        [0.06, 0.155],
        [0.036, 0.18],
        [0.036, 0.2],
        [0.03, 0.202],
        [0.026, 0.25],
        [0.028, 0.256],
        [0.02, 0.3],
        [0.022, 0.306],
        [0.013, 0.36],
        [0.006, 0.44],
        [0, 0.52],
      ),
      [0, 0.084, 0],
    ),
  ];
  return [
    ...ground(GRASS),
    ...strip(0xd9dde8, 0.11, 0.35),
    ...patch(0xf0e6d0, [0, -0.02], [0.46, 0.33]),
    ...put(chedi(), [-0.25, 0, -0.1], 1.12, TURN),
    ...put(hall(), [0.1, 0, -0.07], 1.06, -0.62),
    // Guardians on both sides, and a spirit house
    ...put(
      [
        ...turned(0xf3ead8, 6, [0.012, 0], [0.012, 0.07]),
        ...put(block(GOLD, [0.06, 0.01, 0.06]), [0, 0.07, 0]),
        ...put(block(WHITE, [0.036, 0.028, 0.036]), [0, 0.08, 0]),
        ...put(gable(red, GOLD, [0.052, 0.034, 0.05]), [0, 0.108, 0], 1, Math.PI / 2),
      ],
      [-0.2, 0, 0.19],
      1.1,
      TURN,
    ),
    ...put(tukTuk(), [0.02, 0.005, 0.38], 1.3, TURN),
    ...trees(
      ["palm", "jungle"],
      [0.44, 0.03, 0.22],
      [-0.44, 0.06, 0.18],
      [0.39, -0.2, 0.18],
      [0.41, 0.2, 0.13],
      [-0.36, 0.19, 0.12],
    ),
  ];
};

// ---- Kuala Lumpur

export const kualaLumpur = (): Mesh => {
  const steel = 0xc8d6e6;
  const petronas = (): Mesh => [
    ...turned(
      steel,
      16,
      [0.082, 0],
      [0.082, 0.4, 0xe9f0f8],
      [0.074, 0.405],
      [0.074, 0.52, 0xe9f0f8],
      [0.062, 0.525],
      [0.06, 0.6, 0xe9f0f8],
      [0.046, 0.606],
      [0.042, 0.66, 0xe9f0f8],
      [0.028, 0.668],
      [0.02, 0.71],
      [0.008, 0.73],
      [0.006, 0.82],
      [0.011, 0.826],
      [0.008, 0.838],
      [0, 0.88],
    ),
    ...each(8, (i) =>
      put(
        block(0xdfe8f3, [0.02, 0.4, 0.012]),
        around(i + 0.5, 8, 0.08, 0),
        1,
        ((i + 0.5) / 8) * 2 * Math.PI + Math.PI / 2,
      ),
    ),
    ...each(12, (i) => put(turned(0x6f93b8, 16, [0.0835, 0], [0.0835, 0.013]), [0, 0.02 + 0.032 * i, 0])),
    ...each(3, (i) => put(turned(0x6f93b8, 16, [0.0752, 0], [0.0752, 0.013]), [0, 0.424 + 0.032 * i, 0])),
  ];
  return [
    ...ground(GRASS),
    ...patch(0x45c0ea, [0.02, 0.31], [0.24, 0.1], 0.006),
    ...patch(0x86dcf6, [-0.04, 0.33], [0.1, 0.014], 0.008),
    ...strip(0xe9e2d2, 0.24, -0.02),
    ...put(
      [
        ...[-1, 1].flatMap((side) => put(petronas(), [0.115 * side, 0, 0])),
        // The bridge between the two towers
        ...put(block(0xe9f0f8, [0.15, 0.03, 0.03], { top: WHITE }), [0, 0.33, 0.01]),
        ...put(block(GLASS, [0.15, 0.012, 0.032]), [0, 0.339, 0.01]),
        ...[-1, 1].flatMap((side) => bar(0xe9f0f8, [0.052 * side, 0.24, 0.02], [0, 0.33, 0.012], 0.009)),
        ...building(0xe9f0f8, [0.3, 0.06, 0.2], { across: 9, up: 1, share: 0.6 }),
      ],
      [0.02, 0, -0.1],
      1.02,
      TURN,
    ),
    // The tower on the hill
    ...put(
      [
        ...put(rock(0x4fa04e, 10, 6, [0.13, 0], [0.09, 0.06, 0x64b555], [0, 0.1]), [0, 0, 0]),
        ...put(
          turned(
            0xf0eadf,
            9,
            [0.018, 0],
            [0.011, 0.26],
            [0.042, 0.29, 0xd86a5a],
            [0.046, 0.32, 0xf0eadf],
            [0.03, 0.34],
            [0.01, 0.36],
            [0.006, 0.44, 0xe8443a],
            [0, 0.5],
          ),
          [0, 0.07, 0],
        ),
      ],
      [-0.33, 0, -0.17],
    ),
    ...put(building(0xf2b98a, [0.1, 0.18, 0.1], { across: 3, up: 4, share: 0.6, top: WHITE }), [0.38, 0, 0.0], 1, TURN),
    ...trees(
      ["palm", "kapok", "jungle"],
      [-0.4, 0.1, 0.2],
      [0.42, 0.16, 0.15],
      [0.32, 0.24, 0.17],
      [-0.28, 0.24, 0.17],
      [0.34, -0.26, 0.16],
      [-0.45, -0.02, 0.14],
    ),
  ];
};

// ---- Angkor

export const angkor = (): Mesh => {
  const stone = 0xbfa98c;
  /** Shaped like the bud of a lotus. */
  const bud = (high: number, wide: number): Mesh => [
    ...each(6, (i) => {
      const share = i / 6;
      const size = (n: number) => wide * (1 - (n / 6) ** 1.9 * 0.86);
      return turned(
        i % 2 ? toned(stone, 1.06) : stone,
        9,
        [size(i) * 1.08, high * share],
        [size(i + 0.7), high * (share + 0.135)],
        [size(i + 1) * 0.94, high * (share + 0.1667)],
      );
    }),
    ...put(turned(stone, 6, [0.2 * wide, 0], [0.24 * wide, 0.05 * high], [0, 0.16 * high]), [0, high, 0]),
  ];
  const gallery = (wide: number, deep: number, high: number) => [
    ...block(toned(stone, 0.9), [wide, high, deep], { top: toned(stone, 0.86) }),
    ...windows(
      { across: Math.round(wide / 0.034), up: 1, share: 0.5, colour: DARK },
      [-wide / 2 + 0.01, 0.2 * high],
      [wide - 0.02, 0.6 * high],
      deep / 2 + 0.002,
    ).map((part, i) => (i % 7 === 6 ? DARK : part)),
    ...put(gable(toned(stone, 0.8), stone, [wide * 1.01, 0.022, 0.05]), [0, high, deep / 2 - 0.02]),
  ];
  return [
    ...ground(GRASS),
    ...patch(0x3f9fc0, [0, 0.31], [0.38, 0.13], 0.006),
    ...patch(0x86c9dc, [0.1, 0.35], [0.12, 0.012], 0.008),
    ...each(5, (i) =>
      put(
        [
          ...patch(0x5fb04b, [0, 0], [0.022, 0.014], 0.004),
          ...put(ball(0xf28ab8, 5, true), [0, 0.004, 0], [0.01, 0.014, 0.01]),
        ],
        [-0.22 + 0.1 * i, 0.006, 0.28 + 0.045 * (i % 3)],
      ),
    ),
    ...put(
      [
        ...gallery(0.72, 0.4, 0.05),
        ...put(gallery(0.5, 0.3, 0.06), [0, 0.05, 0]),
        ...put(block(toned(stone, 0.92), [0.34, 0.07, 0.22], { top: stone, narrow: 0.84 }), [0, 0.11, 0]),
        // The stairs that lead up in the middle
        ...each(6, (i) =>
          put(block(i % 2 ? stone : toned(stone, 1.1), [0.07, 0.03 * (6 - i), 0.02]), [0, 0, 0.115 + 0.02 * i]),
        ),
        ...put(bud(0.3, 0.058), [0, 0.18, 0]),
        ...[-1, 1].flatMap((x) => [-1, 1].flatMap((z) => put(bud(0.2, 0.044), [0.13 * x, 0.16, 0.085 * z]))),
        ...[-1, 1].flatMap((x) => put(bud(0.13, 0.034), [0.32 * x, 0.05, 0.16])),
      ],
      [0, 0, -0.09],
      1,
      -0.22,
    ),
    ...trees(
      ["palm", "jungle", "kapok"],
      [-0.43, 0.02, 0.24],
      [0.44, 0.06, 0.18],
      [0.36, -0.29, 0.24],
      [-0.34, -0.31, 0.22],
      [-0.41, 0.2, 0.15],
      [0.42, 0.2, 0.18],
    ),
  ];
};

// ---- Agra

export const agra = (): Mesh => {
  const marble = 0xfffaf0;
  const [shade, inlay] = [toned(marble, 0.86), 0x9fb0cc];
  const minaret = (): Mesh => [
    ...turned(
      marble,
      10,
      [0.026, 0],
      [0.024, 0.13, shade],
      [0.032, 0.134, marble],
      [0.032, 0.142],
      [0.022, 0.143],
      [0.02, 0.25, shade],
      [0.028, 0.254, marble],
      [0.028, 0.262],
      [0.019, 0.263],
      [0.018, 0.34, shade],
      [0.026, 0.344, marble],
      [0.026, 0.352],
      [0, 0.3521],
    ),
    ...put(dome(marble, 0.018, { drum: 1.2, wall: marble, pointed: 1.2, tip: 0.7 }), [0, 0.35, 0]),
  ];
  const arch = (x: number, y: number, wide: number, high: number, z: number, colour: Colour) =>
    flat(
      colour,
      [x - wide / 2, y, z],
      [x + wide / 2, y, z],
      [x + wide / 2, y + 0.62 * high, z],
      [x + 0.28 * wide, y + 0.86 * high, z],
      [x, y + high, z],
      [x - 0.28 * wide, y + 0.86 * high, z],
      [x - wide / 2, y + 0.62 * high, z],
    );
  const side = (z: number) => [
    // One large niche between four small ones
    ...put(block(marble, [0.13, 0.225, 0.02]), [0, 0, z]),
    ...arch(0, 0.008, 0.096, 0.18, z + 0.011, inlay),
    ...arch(0, 0.008, 0.078, 0.155, z + 0.013, shade),
    ...arch(0, 0.008, 0.034, 0.075, z + 0.015, DARK),
    ...[-1, 1].flatMap((x) =>
      [0, 1].flatMap((up) => [
        ...arch(0.105 * x, 0.012 + 0.09 * up, 0.044, 0.078, z + 0.0055, inlay),
        ...arch(0.105 * x, 0.012 + 0.09 * up, 0.034, 0.062, z + 0.0075, shade),
      ]),
    ),
  ];
  return [
    ...ground(0x86cf56),
    ...strip(0xe8b28a, 0.22, 0, TURN + Math.PI / 2),
    ...strip(0x3fb2de, 0.075, 0, TURN + Math.PI / 2, 0.009),
    ...put(
      [
        ...block(toned(marble, 0.88), [0.74, 0.045, 0.5], { top: marble }),
        ...each(15, (i) => arch((i - 7) * 0.047, 0.004, 0.026, 0.034, 0.252, inlay)),
        ...put(
          [
            ...block(marble, [0.29, 0.19, 0.29]),
            ...twoSides(side(0.146)),
            ...put(block(shade, [0.3, 0.01, 0.3], { top: marble }), [0, 0.19, 0]),
            ...put(
              turned(marble, 18, [0.092, 0], [0.09, 0.06, inlay], [0.092, 0.061, inlay], [0.092, 0.07]),
              [0, 0.2, 0],
            ),
            ...put(
              turned(
                marble,
                18,
                [0.09, 0],
                [0.104, 0.035],
                [0.108, 0.07],
                [0.098, 0.115],
                [0.07, 0.158],
                [0.032, 0.192],
                [0.01, 0.212],
                [0, 0.216],
              ),
              [0, 0.268, 0],
            ),
            ...put(
              turned(GOLD, 6, [0.011, 0], [0.005, 0.014], [0.011, 0.026], [0.003, 0.038], [0, 0.08]),
              [0, 0.476, 0],
            ),
            ...fourfold(() =>
              put(
                [
                  ...each(6, (i) => put(turned(marble, 5, [0.005, 0], [0.005, 0.045]), around(i, 6, 0.03, 0))),
                  ...put(turned(shade, 10, [0.04, 0], [0.04, 0.007], [0.034, 0.0071]), [0, 0.045, 0]),
                  ...put(dome(marble, 0.033, { drum: 0.15, wall: marble, pointed: 1.15, tip: 0.6 }), [0, 0.05, 0]),
                ],
                [0.1, 0.2, 0.1],
              ),
            ),
          ],
          [0, 0.045, 0],
        ),
        ...[-1, 1].flatMap((x) => [-1, 1].flatMap((z) => put(minaret(), [0.32 * x, 0.045, 0.2 * z]))),
      ],
      [0, 0, -0.13],
      1.04,
      TURN,
    ),
    // Rows of cypresses beside the water
    ...put(
      trees(
        ["cypress"],
        ...([0, 1, 2].flatMap((i) => [
          [-0.14, 0.2 + 0.095 * i, 0.13],
          [0.14, 0.2 + 0.095 * i, 0.13],
        ]) as [number, number, number][]),
      ),
      [0, 0, 0],
      1,
      TURN,
    ),
    ...trees(["jungle", "oak"], [-0.44, 0.13, 0.15], [0.42, 0.2, 0.16], [-0.32, 0.3, 0.13], [0.46, 0.05, 0.12]),
  ];
};

// ---- Kathmandu

export const kathmandu = (): Mesh => {
  const peak = (seed: number, wide: number, high: number) =>
    rock(
      0x7f93b8,
      9,
      seed,
      [wide, 0],
      [0.64 * wide, 0.4 * high, 0xdfe8f6],
      [0.32 * wide, 0.7 * high, WHITE],
      [0, high],
    );
  const top: Vector = [0.02, 0.6, 0.02];
  return [
    ...ground(0xa9cf62),
    ...[
      ...put(peak(4, 0.23, 0.42), [-0.25, 0, -0.25]),
      ...put(peak(9, 0.24, 0.52), [0.0, 0, -0.32]),
      ...put(peak(15, 0.22, 0.44), [0.25, 0, -0.26]),
    ],
    ...patch(0xe9d9c0, [0.02, 0.06], [0.4, 0.32]),
    ...put(watchfulStupa(), [0.02, 0, 0.04], 1.1, TURN),
    // Prayer flags from the top to the ground
    ...bunting(top, [-0.42, 0.03, 0.2], 11, PRAYER_FLAGS),
    ...bunting(top, [0.45, 0.03, 0.17], 11, PRAYER_FLAGS),
    ...bunting(top, [0.17, 0.02, 0.45], 10, PRAYER_FLAGS),
    ...bunting(top, [-0.19, 0.02, 0.44], 10, PRAYER_FLAGS),
    ...trees(["fir", "bush"], [-0.44, 0.0, 0.16], [0.45, 0.02, 0.17], [-0.3, 0.33, 0.12]),
  ];
};

// ---- Dubai

export const dubai = (): Mesh => {
  const glass = 0x9fc3df;
  /** Every tier of the tower is smaller, and one of its three wings ends. */
  const burj = (): Mesh => [
    ...each(9, (i) => {
      const [low, up] = [0.098 * i, 0.098 * (i + 1)];
      const core = 0.034 - 0.0026 * i;
      return [
        ...put(turned(glass, 8, [core, 0], [core, 0.098, WHITE], [0, 0.0981]), [0, low, 0]),
        ...each(3, (n) => {
          const long = Math.max(0.105 - 0.0125 * (i + n / 3), 0);
          if (long < core * 0.7) return [];
          return put(
            [...block(n % 2 ? 0x8fb6d6 : 0xb3d0e6, [long, up - low, 0.032 - 0.0018 * i], { top: WHITE })].map(
              (part, at) => (at % 7 === 0 ? part + long / 2 : part),
            ),
            [0, low, 0],
            1,
            0.4 + (n / 3) * 2 * Math.PI,
          );
        }),
      ];
    }),
    ...put(turned(0xd7e4f0, 7, [0.012, 0], [0.007, 0.09], [0.003, 0.16], [0, 0.24]), [0, 0.882, 0]),
  ];
  /** The hotel that looks like a sail. */
  const sail = (): Mesh => {
    const at = (up: number): Vector => [0.105 * Math.cos(up * 1.45) ** 0.9, 0.4 * up, 0];
    return [
      ...each(10, (i) => {
        const [[x, y], [x2, y2]] = [at(i / 10), at((i + 1) / 10)];
        return [
          ...sheet(WHITE, [0, y, 0.022], [x * 0.7, y, 0.03], [x2 * 0.7, y2, 0.03], [0, y2, 0.022]),
          ...sheet(0xe6edf6, [x * 0.7, y, 0.03], [x, y, 0], [x2, y2, 0], [x2 * 0.7, y2, 0.03]),
          ...bar(0x3f8fd0, [x, y, 0], [x2, y2, 0], 0.012),
          ...(i % 2 ? bar(0x6db7e6, [0.004, y, 0.026], [x * 0.68, y, 0.032], 0.006) : []),
        ];
      }),
      ...bar(0x5a7ba8, [-0.004, 0, 0.01], [-0.004, 0.46, 0.01], 0.013),
      ...put(turned(WHITE, 12, [0.024, 0], [0.028, 0.006], [0, 0.0061]), [0.01, 0.31, 0.036]),
    ];
  };
  return [
    ...ground(SAND, 0xcf9a55),
    ...strip(0x35c6dc, 0.3, 0.39, TURN, 0.006),
    ...strip(WHITE, 0.012, 0.237, TURN, 0.008),
    ...strip(0x9be8f2, 0.018, 0.4, TURN, 0.008),
    ...strip(0xd9dde8, 0.06, 0.12),
    ...put(burj(), [-0.06, 0, -0.14], 1.0),
    ...[
      [-0.27, -0.12, 0.26, 0x86b0d2],
      [0.16, -0.24, 0.34, 0x7fa8cc],
      [0.28, -0.13, 0.27, 0xe9d9b8],
      [-0.2, -0.29, 0.22, 0xf0e2c4],
      [0.4, -0.02, 0.18, 0x8fc0de],
    ].flatMap(([x, z, high, colour]) =>
      put(
        [
          ...building(colour as Colour, [0.092, high as number, 0.085], {
            across: 3,
            up: Math.round((high as number) / 0.045),
            share: 0.66,
            colour: 0xd9eef8,
            top: WHITE,
          }),
          ...put(tower(WHITE, [0.012, 0], [0, 0.06]), [0, high as number, 0]),
        ],
        [x as number, 0, z as number],
        1,
        TURN,
      ),
    ),
    ...put(
      [...turned(0xf0dcae, 14, [0.12, 0], [0.11, 0.012], [0, 0.0121]), ...put(sail(), [-0.045, 0.012, 0], 1.02, -0.3)],
      [0.27, 0.004, 0.19],
    ),
    ...trees(["datePalm"], [-0.42, 0.06, 0.19], [-0.32, 0.12, 0.17], [-0.12, 0.13, 0.14], [0.06, 0.05, 0.14]),
    ...put(camel(), [0.06, 0, 0.22], 0.85, -0.25),
    ...trees(["boat"], [-0.08, 0.38, 0.12]),
  ];
};

// ---- Petra

export const petra = (): Mesh => {
  const [rose, light] = [0xd98a68, 0xf2ae88];
  const column = (high: number, radius = 0.0125): Mesh => [
    ...turned(
      light,
      8,
      [radius * 1.3, 0],
      [radius, 0.01],
      [radius * 0.9, high - 0.016],
      [radius * 1.5, high - 0.004],
      [radius * 1.5, high],
    ),
  ];
  return [
    ...ground(0xf0c08a, 0xb9744c),
    // The cliff from which it has been cut
    ...put(
      rock(
        rose,
        13,
        7,
        [0.36, 0, 0xc9785a],
        [0.35, 0.18, 0xe09a74],
        [0.33, 0.36, rose],
        [0.29, 0.5, 0xe8a880],
        [0.24, 0.57],
      ),
      [0, 0, -0.2],
      [1.08, 1, 0.6],
    ),
    ...put(
      rock(0xc9785a, 9, 3, [0.13, 0], [0.12, 0.22, 0xe09a74], [0.08, 0.36], [0, 0.4]),
      [-0.36, 0, 0.04],
      [0.8, 1, 0.8],
    ),
    ...put(
      rock(0xc9785a, 9, 12, [0.13, 0], [0.12, 0.2, 0xe09a74], [0.08, 0.32], [0, 0.36]),
      [0.37, 0, 0.03],
      [0.8, 1, 0.8],
    ),
    ...put(
      [
        ...put(block(toned(rose, 0.8), [0.4, 0.5, 0.05]), [0, 0, -0.035]),
        ...put(block(light, [0.42, 0.018, 0.1]), [0, 0, 0]),
        ...row(6, [-0.17, 0.018, 0.02], [0.17, 0.018, 0.02], () => column(0.2)),
        ...flat(
          0x5b3a3c,
          [-0.036, 0.018, -0.008],
          [0.036, 0.018, -0.008],
          [0.036, 0.16, -0.008],
          [-0.036, 0.16, -0.008],
        ),
        ...put(block(light, [0.4, 0.026, 0.07]), [0, 0.218, 0]),
        ...put(gable(toned(light, 0.9), light, [0.075, 0.05, 0.21]), [0, 0.244, 0], 1, Math.PI / 2),
        // The upper floor: a round temple between two halves of a gable
        ...put(
          [
            ...turned(
              toned(light, 0.92),
              12,
              [0.044, 0],
              [0.044, 0.12, light],
              [0.056, 0.122, light],
              [0.052, 0.134],
              [0, 0.18],
            ),
            ...each(6, (i) => put(column(0.12, 0.007), around(i, 10, 0.05, 0))),
            ...each(5, (i) => put(column(0.12, 0.007), around(-i, 10, 0.05, 0))),
            ...put(turned(light, 7, [0.01, 0], [0.018, 0.018], [0.01, 0.04], [0, 0.044]), [0, 0.176, 0]),
          ],
          [0, 0.275, 0.004],
        ),
        ...[-1, 1].flatMap((side) => [
          ...put(block(toned(light, 0.88), [0.09, 0.12, 0.03]), [0.145 * side, 0.275, 0]),
          ...[0.108, 0.182].flatMap((x) => put(column(0.12, 0.009), [x * side, 0.275, 0.022])),
          ...put(block(light, [0.1, 0.014, 0.05]), [0.145 * side, 0.395, 0.006]),
          ...sheet(light, [0.096 * side, 0.409, 0.02], [0.196 * side, 0.409, 0.02], [0.096 * side, 0.455, 0.02]),
        ]),
      ],
      [0, 0, 0.03],
      1.12,
      -0.1,
    ),
    ...put(camel(), [-0.17, 0, 0.29], 1.15, -0.25),
    ...put(
      [...block(0xe8443a, [0.11, 0.004, 0.06]), ...put(block(GOLD, [0.09, 0.005, 0.014]), [0, 0, 0])],
      [0.14, 0.002, 0.28],
      1,
      0.3,
    ),
    ...trees(["redStones", "shrub"], [0.31, 0.27, 0.13], [-0.34, 0.24, 0.12], [0.03, 0.43, 0.1], [0.4, 0.17, 0.1]),
  ];
};

// ---- Delhi

const RED_STONE = 0xd9664c;
/** A small dome on four posts, as on every roof of the Mughals. */
const chhatri = (wall: Colour, cap: Colour): Mesh => [
  ...[-1, 1].flatMap((x) => [-1, 1].flatMap((z) => put(block(wall, [0.006, 0.026, 0.006]), [0.013 * x, 0, 0.013 * z]))),
  ...put(block(wall, [0.042, 0.005, 0.042]), [0, 0.026, 0]),
  ...put(dome(cap, 0.017, { drum: 0, pointed: 1.1, tip: 0.8 }), [0, 0.031, 0]),
];

type Leaf = [foot: Point, belly: Point, tip: Point];
type Point = [far: number, high: number];

/** A house of prayer like a flower that is about to open, with nine leaves in each of its three rings. */
function lotus(): Mesh {
  const [marble, shade] = [0xfffdf8, 0xd5dcec];
  /**
   * One of the leaves: how far from the middle and how high it is at its foot, half way up and at its tip. It is just so wide
   * that it touches its neighbours at the foot, and becomes pointed from there on.
   */
  const leaf = (angle: number, outline: Leaf, isOpen: boolean): Mesh => {
    const at = (right: number, up: number): Vector => {
      const part = (i: 0 | 1) =>
        (1 - up) ** 2 * outline[0][i] + 2 * up * (1 - up) * outline[1][i] + up ** 2 * outline[2][i];
      const across = 2 * right - 1;
      const side = across * 0.355 * part(0) * (1 - up ** 2.2) ** 0.75;
      const out = part(0) * (1 + 0.13 * (1 - Math.abs(across)));
      return [out * Math.cos(angle) - side * Math.sin(angle), part(1), -out * Math.sin(angle) - side * Math.cos(angle)];
    };
    return [...surface(marble, 2, 5, at), ...(isOpen ? surface(shade, 2, 5, (right, up) => at(1 - right, up)) : [])];
  };
  const ring = (turn: number, isOpen: boolean, ...outline: Leaf) =>
    each(9, (i) => leaf(((i + turn) / 9) * 2 * Math.PI, outline, isOpen));
  return [
    ...turned(0xe6ddca, 27, [0.225, 0], [0.225, 0.012], [0, 0.0121]),
    ...each(9, (i) =>
      put(turned(0x5fc8e4, 14, [1, 0], [1, 1], [0, 1.0001]), around(i + 0.5, 9, 0.168, 0.012), [0.046, 0.003, 0.046]),
    ),
    ...put(
      [
        ...ring(0, true, [0.115, 0], [0.135, 0.045], [0.2, 0.08]),
        ...ring(0.5, true, [0.112, 0], [0.16, 0.1], [0.115, 0.185]),
        ...ring(0, false, [0.095, 0.03], [0.122, 0.17], [0.03, 0.25]),
        ...turned(0xffe9a8, 9, [0.075, 0.02], [0.07, 0.12], [0.02, 0.21], [0, 0.22]),
      ],
      [0, 0.012, 0],
    ),
  ];
}

export const delhi = (): Mesh => {
  /** The tallest minaret of bricks in the world, with a balcony on every floor. */
  const qutubMinar = (): Mesh => {
    const floors: [low: number, high: number, wide: number, narrow: number, colour: Colour][] = [
      [0, 0.17, 0.056, 0.045, 0xd9764c],
      [0.186, 0.31, 0.042, 0.035, 0xe08a5a],
      [0.326, 0.42, 0.032, 0.026, 0xd9764c],
      [0.435, 0.51, 0.024, 0.02, 0xfbf3e4],
      [0.522, 0.58, 0.018, 0.013, 0xe08a5a],
    ];
    return floors.flatMap(([low, high, wide, narrow, colour]) => [
      ...turned(
        colour,
        14,
        [wide, low],
        [narrow, high, 0xf3c79a],
        [narrow * 1.42, high + 0.006],
        [narrow * 1.42, high + 0.016],
        [0, high + 0.0161],
      ),
      ...each(14, (i) => bar(toned(colour, 1.14), around(i, 14, wide, low), around(i, 14, narrow, high), 0.18 * wide)),
      ...put(
        turned(toned(colour, 0.8), 14, [1, 0], [1, 1]),
        [0, low + 0.45 * (high - low), 0],
        [(wide + narrow) / 2 + 0.004, 0.008, (wide + narrow) / 2 + 0.004],
      ),
    ]);
  };
  const redFort = (): Mesh => [
    ...put(block(RED_STONE, [0.62, 0.105, 0.045], { top: 0xe88a68 }), [0, 0, -0.01]),
    ...row(21, [-0.3, 0.105, 0.008], [0.3, 0.105, 0.008], () =>
      put(ball(RED_STONE, 5, true), [0, 0, 0], [0.011, 0.018, 0.006]),
    ),
    ...put(block(0xf3c79a, [0.624, 0.006, 0.047]), [0, 0.085, -0.01]),
    ...arches(9, 0.6, 0.02, 0.05, 0.0135, 0xb9503c, 0.5),
    ...put(gateway(RED_STONE, [0.13, 0.19, 0.075], { wide: 0.062, high: 0.12, pointed: true }), [0, 0, 0.01]),
    ...put(block(0xf3c79a, [0.134, 0.006, 0.079]), [0, 0.165, 0.01]),
    ...row(5, [-0.044, 0.19, 0.03], [0.044, 0.19, 0.03], () =>
      dome(WHITE, 0.0115, { drum: 0.3, wall: RED_STONE, tip: 0.7 }),
    ),
    ...[-1, 1].flatMap((side) =>
      put(
        [
          ...faceted(
            RED_STONE,
            8,
            [0.034, 0],
            [0.032, 0.21, 0xf3c79a],
            [0.037, 0.213, 0xf3c79a],
            [0.037, 0.221],
            [0, 0.2211],
          ),
          ...arches(1, 0.036, 0.07, 0.055, 0.0325, 0xb9503c, 0.7),
          ...put(chhatri(RED_STONE, WHITE), [0, 0.221, 0], 1.25),
        ],
        [0.082 * side, 0, 0.022],
      ),
    ),
    ...[-0.31, 0.31].flatMap((x) =>
      put(
        [
          ...faceted(RED_STONE, 8, [0.036, 0], [0.034, 0.12, 0xf3c79a], [0.039, 0.123], [0.039, 0.13], [0, 0.1301]),
          ...put(chhatri(RED_STONE, WHITE), [0, 0.13, 0], 1.2),
        ],
        [x, 0, 0],
      ),
    ),
  ];
  return [
    ...ground(0xa8d25a),
    ...strip(0xe9d2a8, 0.13, 0.335, TURN),
    ...put(redFort(), [-0.02, 0, -0.18], 1.1, TURN),
    ...put(qutubMinar(), [0.3, 0, -0.17], 1.12),
    ...put(lotus(), [-0.1, 0, 0.13], 0.98),
    ...put(rickshaw(0x3fae5a, 0xffd23f), [0.12, 0.005, 0.32], 1.05, TURN),
    ...put(rickshaw(0x3fae5a, 0xffd23f), [0.3, 0.005, 0.27], 1.05, TURN),
    ...trees(
      ["oak", "wideOak", "palm"],
      [0.36, 0.08, 0.17],
      [0.27, 0.09, 0.13],
      [-0.43, 0.02, 0.18],
      [0.45, -0.03, 0.15],
      [-0.2, 0.41, 0.12],
    ),
  ];
};

// ---- Jaipur

/** An elephant with a bright cloth, that walks to the right. */
const elephant = (cloth: Colour): Mesh => {
  const skin = 0x9a9fb4;
  return [
    ...put(ball(skin, 10), [0, 0.088, 0], [0.062, 0.044, 0.04]),
    ...[-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z) => put(turned(toned(skin, 0.94), 7, [0.0135, 0], [0.0125, 0.07]), [0.034 * x, 0, 0.018 * z])),
    ),
    ...put(ball(skin, 8), [0.07, 0.108, 0], [0.031, 0.033, 0.027]),
    ...bar(skin, [0.092, 0.104, 0], [0.11, 0.062, 0], 0.018),
    ...bar(skin, [0.109, 0.066, 0], [0.114, 0.03, 0], 0.014),
    ...bar(skin, [0.113, 0.032, 0], [0.13, 0.024, 0], 0.011),
    ...[-1, 1].flatMap((side) => [
      ...put(ball(toned(skin, 1.08), 7), [0.054, 0.108, 0.031 * side], [0.023, 0.028, 0.006]),
      ...bar(WHITE, [0.09, 0.09, 0.015 * side], [0.116, 0.08, 0.019 * side], 0.007),
    ]),
    ...put(ball(cloth, 10, true), [-0.002, 0.092, 0], [0.043, 0.046, 0.044]),
    ...put(turned(GOLD, 10, [1, 0], [1, 1]), [-0.002, 0.089, 0], [0.0435, 0.006, 0.0445]),
    ...put(ball(cloth, 6, true), [0.076, 0.128, 0], [0.02, 0.016, 0.018]),
    // A seat under a roof
    ...put(
      [
        ...block(GOLD, [0.046, 0.012, 0.036]),
        ...[-1, 1].flatMap((x) =>
          [-1, 1].flatMap((z) => put(block(GOLD, [0.004, 0.036, 0.004]), [0.019 * x, 0.012, 0.014 * z])),
        ),
        ...put(tower(cloth, [0.028, 0], [0.012, 0.018], [0, 0.028]), [0, 0.048, 0]),
      ],
      [-0.004, 0.136, 0],
    ),
  ];
};

export const jaipur = (): Mesh => {
  const [pink, trim] = [0xf08f74, 0xfff1e2];
  /** One of the many bays from which the ladies of the court could look at the street without being seen. */
  const bay = (high: number): Mesh => [
    ...faceted(pink, 8, [0.031, 0], [0.031, high, trim], [0.035, high + 0.002, trim], [0.035, high + 0.008]),
    ...each(3, (i) =>
      put(
        [
          ...arches(1, 0.0125, 0.24 * high, 0.55 * high, 0.0292, 0x9a4038, 0.86),
          ...put(block(trim, [0.022, 0.003, 0.003]), [0, 0.16 * high, 0.029]),
        ],
        [0, 0, 0],
        1,
        ((i - 1) * Math.PI) / 4,
      ),
    ),
    ...put(ball(pink, 8, true), [0, high + 0.008, 0], [0.026, 0.022, 0.026]),
    ...bar(GOLD, [0, high + 0.028, 0], [0, high + 0.044, 0], 0.005),
  ];
  const hawaMahal = (): Mesh => {
    const floors = [9, 9, 7, 5, 3];
    const high = 0.078;
    return [
      ...floors.flatMap((count, n) => [
        ...put(block(pink, [0.066 * count, high, 0.075 - 0.008 * n], { top: toned(pink, 1.08) }), [
          0,
          high * n,
          -0.028,
        ]),
        ...put(block(trim, [0.066 * count + 0.006, 0.005, 0.08 - 0.008 * n]), [0, high * (n + 1) - 0.005, -0.028]),
        // On the lowest two floors every other one is only a window.
        ...row(
          count,
          [-0.033 * (count - 1), high * n, 0.012 - 0.003 * n],
          [0.033 * (count - 1), high * n, 0.012 - 0.003 * n],
          (i) =>
            n < 2 && i % 2
              ? [
                  ...arches(1, 0.034, 0.018, 0.045, 0.0015, 0x9a4038, 0.8),
                  ...put(block(trim, [0.036, 0.004, 0.004]), [0, 0.014, 0.002]),
                ]
              : put(bay(0.72 * high), [0, 0.004, 0]),
        ),
      ]),
      ...row(3, [-0.066, high * 5, -0.028], [0.066, high * 5, -0.028], (i) =>
        put(dome(pink, 0.03, { drum: 0.4, wall: pink, pointed: 0.9, tip: 0.9 }), [0, 0, 0], i === 1 ? 1.25 : 0.95),
      ),
      ...put(
        gateway(pink, [0.075, 0.09, 0.03], { wide: 0.036, high: 0.062, pointed: true, blind: 0x9a4038 }),
        [0, 0, 0.03],
      ),
    ];
  };
  return [
    ...ground(0xf0cd8a, 0xc58a5c),
    ...strip(0xe8b890, 0.17, 0.2),
    // Amber Fort watches from its hill.
    ...put(
      rock(0xc6a468, 11, 6, [0.27, 0, 0xa9b45c], [0.2, 0.12, 0xc6a468], [0.12, 0.23, 0xa9b45c], [0, 0.25]),
      [-0.27, 0, -0.23],
      [0.85, 1, 0.65],
    ),
    ...put(
      [
        ...block(0xf3cf9a, [0.17, 0.05, 0.05]),
        ...row(6, [-0.07, 0.05, 0.02], [0.07, 0.05, 0.02], () => block(0xf3cf9a, [0.013, 0.012, 0.009])),
        ...[-0.075, 0.03].flatMap((x) =>
          put(
            [...block(0xf9dcae, [0.04, 0.075, 0.05]), ...put(chhatri(0xf9dcae, 0xf9dcae), [0, 0.075, 0])],
            [x, 0, 0.004],
          ),
        ),
      ],
      [-0.29, 0.21, -0.22],
      1.1,
      TURN,
    ),
    ...put(hawaMahal(), [0.06, 0, -0.07], 1.02, TURN),
    ...put(elephant(0xe0348a), [-0.16, 0.005, 0.18], 1.25, TURN),
    ...put(
      [...stall(0xffa32c, 0xe8443a), ...put(stall(0x7f5fe0, 0xffd23f), [0.125, 0, 0])],
      [0.17, 0.005, 0.32],
      1.02,
      TURN,
    ),
    ...put(rickshaw(0xffc53d, 0x3fae5a), [0.27, 0.005, 0.155], 1, TURN),
    ...bunting([-0.42, 0.21, 0.1], [-0.13, 0.25, 0.02], 9, [0xe0348a, GOLD, 0x3fae5a, 0xff8a3c], 0.028),
    ...trees(
      ["palm", "acacia", "shrub"],
      [-0.43, 0.09, 0.2],
      [0.44, -0.02, 0.17],
      [-0.05, 0.42, 0.1],
      [-0.33, 0.31, 0.14],
    ),
  ];
};
