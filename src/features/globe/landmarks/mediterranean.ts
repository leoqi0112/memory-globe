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
  turned,
} from "../kit";
import type { Vector } from "../sphere";
import {
  building,
  car,
  cottage,
  DARK,
  dome,
  fourfold,
  GOLD,
  GRASS,
  ground,
  leaned,
  patch,
  rock,
  row,
  SAND,
  strip,
  TURN,
  toned,
  tower,
  trees,
  twoSides,
  WHITE,
  windows,
} from "./parts";

const TERRACOTTA = 0xe07a4c;
const TRAVERTINE = 0xf3dcb0;

// ---- Rome

/** The arena, whose outer wall has only half survived. */
function colosseum(): Mesh {
  const [count, storey] = [22, 0.082];
  const at = (i: number, size: number, y: number): Vector => {
    const [x, , z] = around(i, count, size, 0);
    return [0.33 * x, y, 0.25 * z];
  };
  // How many storeys there are at this point. The highest part stands behind and on the left.
  const storeys = (i: number) =>
    [13, 14, 15, 16, 17, 18, 19].includes(i) ? (i > 16 ? 2 : 3) : i > 19 ? 2 : i > 11 ? 4 : i > 1 ? 4 : 3;
  const shade = toned(TRAVERTINE, 0.82);
  return each(count, (i) => {
    const [high, next] = [storeys(i) * storey, storeys((i + 1) % count) * storey];
    const inner = Math.min(high, 3 * storey) * 0.82;
    const wall = flat(TRAVERTINE, at(i, 1, 0), at(i + 1, 1, 0), at(i + 1, 1, high), at(i, 1, high));
    const arches = each(storeys(i), (n) => {
      const low = n * storey + 0.01;
      const point = (share: number, y: number) => at(i + share, 1.012, low + y);
      const [rim, isSmall] = [
        flat(
          shade,
          at(i, 1.008, low + 0.066),
          at(i + 1, 1.008, low + 0.066),
          at(i + 1, 1.008, low + 0.073),
          at(i, 1.008, low + 0.073),
        ),
        n === 3,
      ];
      return [
        ...rim,
        ...(isSmall
          ? flat(DARK, point(0.38, 0.022), point(0.62, 0.022), point(0.62, 0.045), point(0.38, 0.045))
          : flat(0x7b5b4e, point(0.24, 0), point(0.76, 0), point(0.76, 0.034), point(0.5, 0.054), point(0.24, 0.034))),
      ];
    });
    return [
      ...[...wall, ...arches],
      // The rows of seats inside, and the ends of the wall where it is broken off
      ...flat(toned(TRAVERTINE, 1.04), at(i, 1, high), at(i + 1, 1, high), at(i + 1, 0.86, inner), at(i, 0.86, inner)),
      ...flat(shade, at(i, 0.86, inner), at(i + 1, 0.86, inner), at(i + 1, 0.5, 0.03), at(i, 0.5, 0.03)),
      ...(high === next
        ? []
        : sheet(
            toned(TRAVERTINE, 0.9),
            at(i + 1, 1, Math.min(high, next)),
            at(i + 1, 0.86, Math.min(high, next) * 0.82),
            at(i + 1, 0.86, Math.max(high, next) * 0.82),
            at(i + 1, 1, Math.max(high, next)),
          )),
      ...flat(SAND, at(i, 0.5, 0.03), at(i + 1, 0.5, 0.03), [0, 0.03, 0]),
    ];
  });
}

export const rome = (): Mesh => [
  ...ground(GRASS),
  ...strip(0xf0e2c4, 0.13, 0.35),
  // Saint Peter's
  ...put(
    [
      ...building(0xfaeed6, [0.3, 0.13, 0.14], { across: 7, up: 2, share: 0.5, top: 0xd9d2c4 }),
      ...put(gable(0xe6dcc8, 0xfaeed6, [0.14, 0.04, 0.15]), [0, 0.13, 0.0], 1, Math.PI / 2),
      ...put(dome(0x9fb6cf, 0.095, { drum: 0.75, wall: 0xfaeed6, pointed: 1.15, tip: 0.5 }), [0, 0.13, -0.01]),
    ],
    [0.27, 0, -0.27],
    1,
    TURN,
  ),
  ...put(colosseum(), [-0.05, 0, 0.02], 1.02),
  ...put(car(0xe8503f, WHITE), [0.1, 0.005, 0.37], 1, TURN),
  ...trees(
    ["cypress", "wideOak"],
    [0.42, 0.06, 0.2],
    [0.35, 0.2, 0.15],
    [0.45, 0.17, 0.17],
    [-0.4, 0.22, 0.14],
    [-0.44, 0.03, 0.19],
  ),
];

// ---- Athens

/** A temple whose front, with eight columns, looks at us. */
function parthenon(): Mesh {
  const marble = 0xfff3da;
  const [wide, deep, high] = [0.3, 0.5, 0.17];
  const column = () => [
    ...turned(marble, 7, [0.0135, 0], [0.0115, high - 0.012]),
    ...put(block(marble, [0.034, 0.012, 0.034]), [0, high - 0.012, 0]),
  ];
  return [
    ...each(3, (i) =>
      put(block(toned(marble, 0.88), [wide + 0.09 - 0.026 * i, 0.014, deep + 0.09 - 0.026 * i], { top: marble }), [
        0,
        0.014 * i,
        0,
      ]),
    ),
    ...put(
      [
        ...block(toned(marble, 0.72), [wide - 0.09, high, deep - 0.1]),
        ...row(8, [-wide / 2, 0, deep / 2], [wide / 2, 0, deep / 2], column),
        ...row(12, [wide / 2, 0, deep / 2 - 0.045], [wide / 2, 0, -deep / 2], column),
        ...row(11, [-wide / 2, 0, deep / 2 - 0.045], [-wide / 2, 0, -deep / 2 + 0.04], column),
        ...put(block(marble, [wide + 0.036, 0.034, deep + 0.036]), [0, high, 0]),
        ...each(9, (i) =>
          put(block(0x7fa6d8, [0.012, 0.014, 0.004]), [(i - 4) * 0.037, high + 0.014, deep / 2 + 0.019]),
        ),
        // The roof, with the triangle of the gable set back a little
        ...put(
          gable(0xf0dcb4, toned(marble, 0.8), [deep + 0.05, 0.068, wide + 0.06]),
          [0, high + 0.034, 0],
          1,
          Math.PI / 2,
        ),
      ],
      [0, 0.042, 0],
    ),
  ];
}

export const athens = (): Mesh => [
  ...ground(0xb9d06a),
  ...put(
    rock(0xcbb79a, 13, 6, [0.46, 0], [0.42, 0.1], [0.38, 0.17, 0xb8ad8e], [0.36, 0.2, 0xe6d8a4]),
    [0, 0, -0.06],
    [0.94, 1, 0.8],
  ),
  ...put(parthenon(), [-0.01, 0.19, -0.08], 0.98, -0.62),
  // The white houses at its foot
  ...put(
    each(4, (i) =>
      put(cottage(WHITE, TERRACOTTA, [0.09, 0.055, 0.075], { across: 2, up: 1, rise: 0.36 }), [
        -0.25 + 0.115 * i,
        0,
        0.02 * (i % 2),
      ]),
    ),
    [0.05, 0, 0.36],
    1,
    TURN,
  ),
  ...trees(
    ["cypress", "olive"],
    [0.4, 0.21, 0.19],
    [0.32, 0.29, 0.14],
    [-0.38, 0.23, 0.18],
    [-0.44, 0.1, 0.13],
    [0.46, 0.08, 0.13],
  ),
];

// ---- Barcelona

/** The church that has been growing since 1882. */
function sagradaFamilia(): Mesh {
  const sand = 0xe9c48a;
  const spire = (tall: number, tip: Colour, wide = 1) => {
    const radius = (y: number) => wide * 0.046 * (1 - 0.72 * (y / tall) ** 2.6);
    return [
      ...turned(
        sand,
        10,
        ...[0, 0.3, 0.55, 0.75, 0.9, 1].map((share): [number, number] => [radius(share * tall), share * tall]),
      ),
      ...put(ball(tip, 7), [0, tall + 0.016, 0], 0.024 * wide),
      ...put(turned(WHITE, 5, [0.012 * wide, 0], [0, 0.05]), [0, tall + 0.03, 0]),
      // Its many openings
      ...twoSides(
        each(7, (i) => {
          const y = tall * (0.3 + 0.085 * i);
          const [half, z] = [0.2 * radius(y), radius(y) + 0.002];
          return [-1, 1].flatMap((side) =>
            flat(
              0x9b7b55,
              [side * 1.6 * half - half, y, z * 0.94],
              [side * 1.6 * half + half, y, z * 0.94],
              [side * 1.6 * half + half, y + 0.03, z * 0.94],
              [side * 1.6 * half - half, y + 0.03, z * 0.94],
            ),
          );
        }),
      ),
    ];
  };
  return [
    ...put(
      building(sand, [0.36, 0.2, 0.32], { across: 6, up: 1, share: 0.5, colour: 0x6db7e6, top: 0xd9b57e }),
      [0, 0, -0.08],
    ),
    ...put(gable(0xc99c66, sand, [0.32, 0.1, 0.2]), [0, 0.2, -0.08], 1, Math.PI / 2),
    // The front, with three doors under steep gables
    ...each(3, (i) =>
      put(
        gateway(toned(sand, 0.96), [0.09, 0.15 + (i === 1 ? 0.05 : 0), 0.05], {
          wide: 0.052,
          high: 0.1 + (i === 1 ? 0.03 : 0),
          pointed: true,
          blind: DARK,
        }),
        [(i - 1) * 0.09, 0, 0.1],
      ),
    ),
    ...each(3, (i) =>
      put(gable(sand, sand, [0.05, 0.075, 0.09]), [(i - 1) * 0.09, i === 1 ? 0.2 : 0.15, 0.1], 1, Math.PI / 2),
    ),
    ...each(4, (i) => put(spire(i % 3 ? 0.62 : 0.52, i % 2 ? 0xe8503f : GOLD), [(i - 1.5) * 0.092, 0, 0.045])),
    ...put(spire(0.84, 0xffe08a, 1.35), [0, 0, -0.1]),
    ...each(2, (i) => put(spire(0.64, 0x54c3e6, 0.9), [i ? 0.12 : -0.12, 0, -0.13])),
  ];
}

export const barcelona = (): Mesh => [
  ...ground(GRASS),
  ...strip(0xffecb8, 0.12, 0.34, TURN, 0.004),
  ...strip(0x54c8f3, 0.2, 0.47, TURN, 0.007),
  ...put(sagradaFamilia(), [0.01, 0, -0.07], 1, TURN),
  ...put(
    [
      ...building(0xff9f6b, [0.13, 0.17, 0.11], { across: 3, up: 3, share: 0.5, top: 0x5fb9a8 }),
      ...put(turned(0x5fb9a8, 9, [0.06, 0], [0.045, 0.028], [0, 0.036]), [0, 0.17, 0], [1.1, 1, 0.9]),
    ],
    [-0.35, 0, 0.03],
    1,
    TURN,
  ),
  ...put(
    building(0xfff0cf, [0.12, 0.13, 0.11], { across: 3, up: 2, share: 0.5, top: TERRACOTTA }),
    [0.38, 0, 0.0],
    1,
    TURN,
  ),
  // Umbrellas on the beach
  ...each(3, (i) =>
    put(
      [
        ...turned(WHITE, 5, [0.004, 0], [0.004, 0.05]),
        ...put(turned([0xff5f57, 0xffc53d, 0x2f7fe0][i] as Colour, 8, [0.034, 0], [0, 0.02]), [0, 0.046, 0]),
      ],
      [-0.24 + 0.16 * i, 0, 0.26 + 0.07 * i],
    ),
  ),
  ...trees(["palm"], [-0.42, 0.17, 0.17], [0.4, 0.2, 0.18], [0.3, 0.13, 0.13]),
];

// ---- Venice

/** A palace that stands in the water. */
const palazzo = (wall: Colour, [wide, high, deep]: Vector, across: number): Mesh => {
  const arches = (width: number, z: number, count: number) =>
    each(count * 2, (n) => {
      const [i, up] = [n % count, Math.floor(n / count)];
      const [x, y] = [width * ((i + 0.5) / count - 0.5), high * (0.36 + 0.3 * up)];
      const [w, h] = [(0.26 * width) / count, 0.19 * high];
      return [
        ...flat(
          WHITE,
          [x - 1.4 * w, y - 0.006, z],
          [x + 1.4 * w, y - 0.006, z],
          [x + 1.4 * w, y + 0.74 * h, z],
          [x, y + 1.3 * h, z],
          [x - 1.4 * w, y + 0.74 * h, z],
        ),
        ...flat(
          (i + up) % 3 ? 0x5d6f9a : -0xffe08a,
          [x - w, y, z + 0.002],
          [x + w, y, z + 0.002],
          [x + w, y + 0.66 * h, z + 0.002],
          [x, y + h, z + 0.002],
          [x - w, y + 0.66 * h, z + 0.002],
        ),
      ];
    });
  return [
    ...block(wall, [wide, high, deep], { top: TERRACOTTA }),
    ...put(tower(TERRACOTTA, [0.5, 0], [0.18, 0.03], [0, 0.031]), [0, high, 0], [1.06 * wide, 1, 1.06 * deep]),
    ...put(block(WHITE, [wide * 1.02, 0.02, deep * 1.02]), [0, 0, 0]),
    ...twoSides(
      [
        ...arches(wide, deep / 2 + 0.002, across),
        ...flat(
          DARK,
          [-0.018, 0.02, deep / 2 + 0.002],
          [0.018, 0.02, deep / 2 + 0.002],
          [0.018, 0.24 * high, deep / 2 + 0.002],
          [-0.018, 0.24 * high, deep / 2 + 0.002],
        ),
      ],
      arches(deep, wide / 2 + 0.002, Math.max(Math.round((across * deep) / wide), 1)),
    ),
  ];
};

/** A black boat with a high bow, and someone who stands in it. */
const gondola = (): Mesh => {
  const hull = (x: number): [number, number] => [
    0.021 * Math.cos((x / 0.13) * 1.45),
    0.012 + 0.07 * Math.abs(x / 0.13) ** 3.2,
  ];
  return [
    ...each(8, (i) => {
      const [a, b] = [-0.13 + (0.26 * i) / 8, -0.13 + (0.26 * (i + 1)) / 8];
      const [[wide, high], [wide2, high2]] = [hull(a), hull(b)];
      return [
        ...flat(0x2b2f45, [a, 0, 0.6 * wide], [b, 0, 0.6 * wide2], [b, high2 + 0.014, wide2], [a, high + 0.014, wide]),
        ...sheet(
          0x4a4f6b,
          [a, high + 0.014, wide],
          [b, high2 + 0.014, wide2],
          [b, high2 + 0.014, -wide2],
          [a, high + 0.014, -wide],
        ),
      ];
    }),
    ...put(block(0xe8503f, [0.05, 0.022, 0.026]), [0.02, 0.016, 0]),
    ...put(turned(WHITE, 6, [0.011, 0], [0.012, 0.035], [0.006, 0.045]), [-0.07, 0.03, 0]),
    ...put(ball(0xe7b58c, 6), [-0.07, 0.084, 0], 0.011),
    ...put(turned(0xf6e2a5, 8, [0.018, 0], [0.01, 0.004], [0.009, 0.012], [0, 0.0121]), [-0.07, 0.09, 0]),
  ];
};

export const venice = (): Mesh => [
  ...ground(0x45c4c9, 0x2b8fa8),
  ...strip(0x72dcdc, 0.03, 0.12),
  ...strip(0x72dcdc, 0.025, 0.42),
  ...put(block(0xe9dcc3, [0.27, 0.022, 0.52]), [-0.27, 0, -0.1], 1, TURN),
  ...put(block(0xe9dcc3, [0.33, 0.022, 0.34]), [0.22, 0, -0.15], 1, TURN),
  ...put(
    [
      ...put(palazzo(0xf09a76, [0.2, 0.25, 0.17], 4), [-0.26, 0.02, 0.05]),
      ...put(palazzo(0xffd98a, [0.17, 0.21, 0.15], 3), [-0.2, 0.02, -0.14]),
      ...put(palazzo(0xf6c3b2, [0.21, 0.22, 0.16], 4), [0.26, 0.02, 0.0]),
      // The bell tower on St Mark's Square
      ...put(
        [
          ...tower(
            0xd9694a,
            [0.05, 0],
            [0.047, 0.44, WHITE],
            [0.052, 0.445, WHITE],
            [0.05, 0.53, 0xd9694a],
            [0.05, 0.57, 0x6fc3ae],
            [0, 0.72],
          ),
          ...twoSides(windows({ across: 3, up: 1, share: 0.55, colour: DARK }, [-0.04, 0.455], [0.08, 0.065], 0.0525)),
          ...put(turned(GOLD, 5, [0.008, 0], [0, 0.05]), [0, 0.71, 0]),
        ],
        [0.09, 0.02, -0.16],
      ),
      // A bridge over the canal
      ...each(8, (i) => {
        const at = (n: number) => 0.022 + 0.07 * Math.sin((n / 8) * Math.PI);
        const x = (n: number) => -0.17 + (0.36 * n) / 8;
        return [
          ...flat(
            0xf4ead6,
            [x(i), at(i), 0.06],
            [x(i + 1), at(i + 1), 0.06],
            [x(i + 1), at(i + 1), 0],
            [x(i), at(i), 0],
          ),
          ...flat(
            0xdccdb2,
            [x(i), at(i) - 0.026, 0.06],
            [x(i + 1), at(i + 1) - 0.026, 0.06],
            [x(i + 1), at(i + 1) + 0.014, 0.06],
            [x(i), at(i) + 0.014, 0.06],
          ),
        ];
      }),
    ],
    [0, 0, -0.03],
    1,
    TURN,
  ),
  ...put(gondola(), [-0.02, 0.004, 0.33], 1.25, -0.3),
  // The striped posts to which the boats are tied
  ...each(4, (n) =>
    put(
      each(5, (i) =>
        put(turned(i % 2 ? WHITE : ([0x2f7fe0, 0xe8503f][n % 2] as Colour), 6, [0.008, 0], [0.008, 0.026]), [
          0,
          0.026 * i,
          0,
        ]),
      ),
      [[0.18, 0.24, 0.3, 0.35][n] as number, 0, [0.31, 0.27, 0.24, 0.19][n] as number],
    ),
  ),
];

// ---- Pisa

export const pisa = (): Mesh => {
  const marble = 0xfdf6e8;
  const gallery = (y: number) => [
    ...put(turned(toned(marble, 0.72), 14, [0.066, 0], [0.066, 0.066]), [0, y, 0]),
    ...each(14, (i) => put(turned(marble, 5, [0.0062, 0], [0.0062, 0.05]), around(i, 14, 0.083, y))),
    ...put(turned(marble, 16, [0.088, 0], [0.09, 0.016], [0.066, 0.0161]), [0, y + 0.05, 0]),
  ];
  return [
    ...ground(0x86d354),
    ...strip(0xf3e6cb, 0.1, 0.33),
    // The cathedral behind the tower
    ...put(
      [
        ...cottage(marble, 0xb7bccb, [0.4, 0.15, 0.17], { across: 9, up: 1, share: 0.44, colour: 0x8b93ad, rise: 0.4 }),
        ...each(3, (i) => put(block(0xaab3c9, [0.402, 0.008, 0.172]), [0, 0.03 + 0.045 * i, 0])),
        ...put(
          cottage(marble, 0xb7bccb, [0.15, 0.15, 0.3], { across: 3, up: 1, share: 0.44, colour: 0x8b93ad, rise: 0.3 }),
          [-0.09, 0, 0.0],
        ),
        ...put(dome(0xa9b3c9, 0.075, { drum: 0.4, wall: marble, pointed: 1.3, tip: 0.4 }), [-0.09, 0.2, 0]),
      ],
      [-0.17, 0, -0.14],
      1,
      TURN,
    ),
    ...put(
      leaned(
        [
          ...turned(marble, 16, [0.092, 0], [0.09, 0.1], [0.06, 0.1001]),
          ...each(8, (i) => {
            const z = 0.0915;
            return put(
              flat(
                toned(marble, 0.78),
                [-0.012, 0.012, z],
                [0.012, 0.012, z],
                [0.012, 0.06, z],
                [0, 0.076, z],
                [-0.012, 0.06, z],
              ),
              [0, 0, 0],
              1,
              (i / 8) * 2 * Math.PI + 0.2,
            );
          }),
          ...each(6, (i) => gallery(0.1 + 0.0662 * i)),
          ...put(
            turned(marble, 14, [0.062, 0], [0.062, 0.07], [0.068, 0.072], [0.068, 0.082], [0, 0.0821]),
            [0, 0.497, 0],
          ),
          ...each(7, (i) => {
            const z = 0.0625;
            return put(
              flat(DARK, [-0.011, 0.51, z], [0.011, 0.51, z], [0.011, 0.545, z], [0, 0.556, z], [-0.011, 0.545, z]),
              [0, 0, 0],
              1,
              (i / 7) * 2 * Math.PI,
            );
          }),
          ...put(
            [
              ...turned(0xc9ccd8, 4, [0.003, 0], [0.003, 0.09]),
              ...flat(0xe8503f, [0, 0.05, 0], [0.06, 0.056, 0], [0.06, 0.086, 0], [0, 0.09, 0]),
            ],
            [0, 0.58, 0],
          ),
        ],
        0.13,
      ),
      [0.19, 0, 0.08],
      1.06,
    ),
    ...trees(
      ["cypress", "elm"],
      [0.43, -0.08, 0.2],
      [0.37, -0.22, 0.17],
      [-0.43, 0.09, 0.19],
      [-0.3, 0.22, 0.12],
      [0.45, 0.12, 0.13],
    ),
  ];
};

// ---- Santorini

export const santorini = (): Mesh => {
  const cube = (wide: number, high: number, deep: number, blue = 0x3f7fd9) => [
    ...block(WHITE, [wide, high, deep], { top: 0xf1f4fb }),
    ...flat(
      blue,
      [-0.016, 0, deep / 2 + 0.002],
      [0.016, 0, deep / 2 + 0.002],
      [0.016, 0.052, deep / 2 + 0.002],
      [-0.016, 0.052, deep / 2 + 0.002],
    ),
    ...flat(
      blue,
      [0.26 * wide, 0.04, deep / 2 + 0.002],
      [0.26 * wide + 0.02, 0.04, deep / 2 + 0.002],
      [0.26 * wide + 0.02, 0.064, deep / 2 + 0.002],
      [0.26 * wide, 0.064, deep / 2 + 0.002],
    ),
  ];
  const chapel = (radius: number) => [
    ...block(WHITE, [2.4 * radius, 1.1 * radius, 2.3 * radius]),
    ...put(dome(0x2f7be8, radius, { drum: 0.3, wall: WHITE, tip: 0.4 }), [0, 1.1 * radius, 0]),
  ];
  return [
    ...ground(0x3fb2ee, 0x2a7fd0),
    ...strip(0x7bd3f8, 0.035, 0.36),
    // The cliff: what is left of a volcano
    ...put(
      rock(0x9a5b4c, 13, 9, [0.5, 0, 0x86493f], [0.45, 0.08, 0xb06f58], [0.42, 0.15, 0xc79072], [0.4, 0.2, 0xe5d3b0]),
      [-0.015, 0, -0.12],
      [0.93, 1, 0.66],
    ),
    ...put(
      [
        ...put(cube(0.15, 0.1, 0.12), [-0.3, 0.05, 0.12]),
        ...put(cube(0.13, 0.12, 0.1), [-0.13, 0.05, 0.14]),
        ...put(cube(0.15, 0.09, 0.11), [0.05, 0.05, 0.15]),
        ...put(cube(0.12, 0.1, 0.1), [0.21, 0.05, 0.12]),
        ...put(chapel(0.075), [-0.22, 0.17, 0.02]),
        ...put(cube(0.16, 0.12, 0.12), [-0.04, 0.17, 0.02]),
        ...put(chapel(0.095), [0.15, 0.18, -0.01]),
        // The bells
        ...put(
          [
            ...gateway(WHITE, [0.09, 0.13, 0.024], { wide: 0.045, high: 0.085 }),
            ...put(ball(GOLD, 6), [0, 0.058, 0], 0.013),
            ...put(gable(WHITE, WHITE, [0.024, 0.035, 0.09]), [0, 0.13, 0], 1, Math.PI / 2),
          ],
          [0.0, 0.28, 0.02],
        ),
        // A windmill
        ...put(
          [
            ...turned(WHITE, 10, [0.05, 0], [0.042, 0.1, 0xb98a58], [0.052, 0.1], [0, 0.15]),
            ...each(8, (i) => {
              const angle = (i / 8) * 2 * Math.PI;
              const at = (far: number, turn: number): Vector => [
                far * Math.cos(angle + turn),
                0.105 + far * Math.sin(angle + turn),
                0.058,
              ];
              return sheet(0xfff1d0, at(0.014, 0), at(0.078, 0), at(0.072, 0.34));
            }),
          ],
          [-0.33, 0.19, -0.05],
        ),
      ],
      [0.02, 0, 0.03],
      1,
      -0.2,
    ),
    ...put(ball(0xe75f9c, 7, true), [0.1, 0.05, 0.23], [0.034, 0.05, 0.03]),
    ...trees(["boat"], [0.2, 0.41, 0.13]),
    ...trees(["blueBoat"], [-0.26, 0.4, 0.1]),
    ...patch(WHITE, [0.2, 0.43], [0.05, 0.012], 0.003),
  ];
};

// ---- Lisbon

export const lisbon = (): Mesh => {
  const lime = 0xf3e6c8;
  const turret = (high: number): Mesh => [
    ...turned(lime, 8, [0.017, 0], [0.017, high]),
    ...put(dome(WHITE, 0.018, { drum: 0, tip: 0.9 }), [0, high, 0]),
  ];
  /** The tower in the river, from which ships left for the Indies. */
  const belem = (): Mesh => [
    ...tower(toned(lime, 0.9), [0.105, 0], [0.1, 0.055, lime], [0.106, 0.057, lime], [0.106, 0.072], [0, 0.0721]),
    ...fourfold(() => row(7, [-0.09, 0.072, 0.1], [0.09, 0.072, 0.1], () => block(lime, [0.014, 0.014, 0.01]))),
    ...[-1, 1].flatMap((side) => put(turret(0.11), [0.098 * side, 0.02, 0.098])),
    ...put(
      [
        ...tower(lime, [0.062, 0], [0.058, 0.25, toned(lime, 0.9)], [0.064, 0.254, lime], [0.064, 0.268], [0, 0.2681]),
        ...fourfold(() => [
          ...row(5, [-0.05, 0.268, 0.058], [0.05, 0.268, 0.058], () => block(lime, [0.013, 0.014, 0.01])),
          ...put(turret(0.05), [0.058, 0.25, 0.058]),
        ]),
        ...put(
          [...block(lime, [0.05, 0.05, 0.05]), ...put(block(toned(lime, 0.92), [0.058, 0.008, 0.058]), [0, 0.05, 0])],
          [0, 0.268, -0.01],
        ),
        ...twoSides([
          ...windows({ across: 2, up: 3, share: 0.42, colour: DARK }, [-0.045, 0.05], [0.09, 0.19], 0.0605),
          ...put(block(WHITE, [0.09, 0.04, 0.02]), [0, 0.13, 0.062]),
        ]),
      ],
      [0, 0.06, -0.035],
    ),
  ];
  const tram = (): Mesh => [
    ...put(block(0xffc52e, [0.12, 0.035, 0.05]), [0, 0.014, 0]),
    ...put(
      building(0xfff3d6, [0.12, 0.032, 0.048], { across: 5, up: 1, share: 0.74, colour: 0x9fd8f2 }),
      [0, 0.049, 0],
    ),
    ...put(block(0xffc52e, [0.13, 0.01, 0.054], { narrow: 0.9 }), [0, 0.081, 0]),
    ...bar(DARK, [0, 0.09, 0], [0.03, 0.125, 0], 0.005),
    ...row(2, [-0.036, 0.012, 0.026], [0.036, 0.012, 0.026], () =>
      put(ball(DARK, 7), [0, 0, 0], [0.012, 0.012, 0.004]),
    ),
  ];
  const walls = [0xffd97a, 0xf6b0a0, 0xfdf6e6, 0xa9d3e6, 0xf9e0b0, 0xc6e0b8];
  return [
    ...ground(0xa5d45c),
    ...strip(0x3aa8dc, 0.3, 0.35, TURN, 0.006),
    ...strip(0x86d2f2, 0.012, 0.42, TURN, 0.009),
    ...strip(0xeaddc4, 0.09, 0.14),
    // The town climbs up to the castle.
    ...put(
      rock(0x8fc658, 13, 5, [0.36, 0], [0.31, 0.09, 0xa5d45c], [0.22, 0.17, 0x9acb58], [0.16, 0.21], [0, 0.215]),
      [0.05, 0, -0.26],
      [1.12, 1, 0.64],
    ),
    ...put(
      [
        ...each(14, (i) => {
          const [n, level] = i < 6 ? [i, 0] : i < 11 ? [i - 6, 1] : [i - 11, 2];
          const count = [6, 5, 3][level] as number;
          const x = (n - (count - 1) / 2) * 0.122 + 0.02;
          return put(
            [
              ...building(walls[(i * 5) % 6] as Colour, [0.105, 0.1, 0.085], {
                across: 3,
                up: 2,
                share: 0.46,
                colour: 0x6a94b8,
              }),
              ...put(gable(i % 3 ? 0xe07a4c : 0xd2694a, walls[(i * 5) % 6] as Colour, [0.11, 0.038, 0.1]), [0, 0.1, 0]),
            ],
            [x, [0.0, 0.08, 0.16][level] as number, [0.045, -0.085, -0.185][level] as number],
          );
        }),
        ...put(
          [
            ...block(0xd9c29a, [0.22, 0.07, 0.09]),
            ...row(8, [-0.1, 0.07, 0.04], [0.1, 0.07, 0.04], () => block(0xd9c29a, [0.014, 0.014, 0.01])),
            ...[-1, 1].flatMap((side) =>
              put(
                [
                  ...block(0xe2cda6, [0.05, 0.11, 0.05]),
                  ...row(3, [-0.018, 0.11, 0.02], [0.018, 0.11, 0.02], () => block(0xe2cda6, [0.011, 0.013, 0.01])),
                ],
                [0.095 * side, 0, 0.02],
              ),
            ),
          ],
          [0.02, 0.19, -0.26],
        ),
      ],
      [0.04, 0, 0],
      1,
      TURN,
    ),
    ...put(tram(), [-0.02, 0.005, 0.165], 1.1, TURN),
    ...put(belem(), [-0.3, 0.0, 0.18], 1.02, TURN),
    ...trees(["boat"], [0.13, 0.41, 0.13]),
    ...trees(["cypress", "olive"], [0.44, 0.02, 0.15], [-0.4, -0.12, 0.16], [0.39, -0.2, 0.15]),
  ];
};

// ---- Madrid

export const madrid = (): Mesh => {
  const granite = 0xf3ead6;
  /** Three arches between two smaller doors, and a crown of stone above them. */
  const alcala = (): Mesh => [
    ...block(toned(granite, 0.86), [0.58, 0.014, 0.13]),
    ...put(
      [
        ...each(3, (i) =>
          put(gateway(granite, [0.115, 0.2, 0.09], { wide: 0.068, high: 0.15 }), [0.115 * (i - 1), 0, 0]),
        ),
        ...[-1, 1].flatMap((side) =>
          put(gateway(granite, [0.09, 0.17, 0.08], { wide: 0.042, high: 0.095 }), [0.2175 * side, 0, 0]),
        ),
        ...each(6, (i) =>
          put(turned(WHITE, 6, [0.0085, 0], [0.0075, 0.17], [0.011, 0.176], [0.011, 0.182]), [
            [-0.262, -0.173, -0.0575, 0.0575, 0.173, 0.262][i] as number,
            0,
            0.048,
          ]),
        ),
        ...put(block(toned(granite, 0.92), [0.36, 0.014, 0.105]), [0, 0.2, 0]),
        ...[-1, 1].flatMap((side) => put(block(toned(granite, 0.92), [0.1, 0.012, 0.095]), [0.2175 * side, 0.17, 0])),
        ...put(
          [
            ...block(granite, [0.13, 0.05, 0.08]),
            ...put(gable(toned(granite, 0.9), granite, [0.085, 0.035, 0.14]), [0, 0.05, 0], 1, Math.PI / 2),
          ],
          [0, 0.214, 0],
        ),
        ...each(4, (i) =>
          put(turned(granite, 6, [0.012, 0], [0.008, 0.03], [0.012, 0.04], [0, 0.055]), [
            [-0.16, -0.1, 0.1, 0.16][i] as number,
            0.214,
            0.02,
          ]),
        ),
      ],
      [0, 0.014, 0],
    ),
  ];
  /** The house at the corner of two streets, with a dark dome full of gold. */
  const metropolis = (): Mesh => [
    ...building(0xf7ecd2, [0.15, 0.27, 0.13], { across: 4, up: 5, share: 0.5, top: 0xe2d6bc }),
    ...put(block(WHITE, [0.16, 0.01, 0.14]), [0, 0.2, 0]),
    ...put(
      [
        ...turned(0xf7ecd2, 14, [0.066, 0], [0.066, 0.29, WHITE], [0.072, 0.294, WHITE], [0.072, 0.304]),
        ...each(7, (i) =>
          put(turned(WHITE, 5, [0.007, 0], [0.006, 0.08]), [
            0.068 * Math.cos(0.45 * i - 0.1),
            0.205,
            0.068 * Math.sin(0.45 * i - 0.1),
          ]),
        ),
        ...put(dome(0x3b4260, 0.064, { drum: 0, pointed: 1.15, tip: 0 }), [0, 0.304, 0]),
        ...each(10, (i) =>
          put(bar(GOLD, [0, 0.306, 0.066], [0, 0.366, 0.031], 0.008), [0, 0, 0], 1, (i / 5) * Math.PI),
        ),
        ...put(
          [
            ...turned(GOLD, 7, [0.016, 0], [0.012, 0.02], [0.006, 0.045], [0, 0.07]),
            ...sheet(GOLD, [0.004, 0.035, 0], [0.05, 0.075, 0], [0.03, 0.03, 0]),
            ...sheet(GOLD, [-0.004, 0.035, 0], [-0.05, 0.075, 0], [-0.03, 0.03, 0]),
          ],
          [0, 0.374, 0],
        ),
      ],
      [0.075, 0, 0.055],
    ),
  ];
  const flats = (wall: Colour, high: number): Mesh =>
    building(wall, [0.13, high, 0.12], {
      across: 4,
      up: Math.round(high / 0.055),
      share: 0.46,
      colour: 0x6a94b8,
      top: 0xd98263,
    });
  return [
    ...ground(0xa5d45c),
    ...strip(0xd9dde8, 0.17, 0.25),
    ...strip(0xe9ddc4, 0.1, 0, TURN + Math.PI / 2, 0.006),
    ...put(
      [
        ...put(flats(0xf6c79a, 0.24), [-0.35, 0, -0.17]),
        ...put(flats(0xfbe6c0, 0.3), [-0.2, 0, -0.27]),
        ...put(flats(0xf3b088, 0.26), [0.32, 0, -0.2]),
        ...put(metropolis(), [0.05, 0, -0.24], 1.18),
      ],
      [0, 0, 0],
      1,
      TURN,
    ),
    ...put(alcala(), [-0.02, 0, 0.03], 1.18, TURN),
    ...put(
      [...put(car(WHITE, 0xe8443a), [-0.2, 0, 0]), ...put(car(0x3d6fb8, WHITE), [0.17, 0, 0.03])],
      [0, 0.005, 0.27],
      0.95,
      TURN,
    ),
    ...trees(["wideOak"], [0.42, 0.13, 0.17]),
    ...trees(["cypress", "olive"], [-0.44, 0.08, 0.17], [-0.12, 0.44, 0.13], [0.2, 0.42, 0.13], [0.45, -0.06, 0.16]),
  ];
};

// ---- Florence

export const florence = (): Mesh => {
  const [marble, green, tiles] = [0xfdf8ec, 0x6f9a86, 0xe06a3f];
  /** Eight sides of tiles between eight ribs of marble, as nobody had ever built before. */
  const duomo = (): Mesh => {
    const at = (i: number, up: number): Vector => {
      const [angle, far] = [((i + 0.5) / 8) * 2 * Math.PI, 0.125 * Math.cos(up * 1.36) ** 0.92];
      return [far * Math.cos(angle), 0.2 * Math.sin(up * 1.36) * 1.02, -far * Math.sin(angle)];
    };
    return [
      ...faceted(
        marble,
        8,
        [0.13, 0],
        [0.13, 0.1, green],
        [0.131, 0.101, green],
        [0.131, 0.112, marble],
        [0.126, 0.113],
      ),
      ...put(
        [
          ...each(8, (i) =>
            each(6, (n) => [
              ...flat(tiles, at(i, n / 6), at(i + 1, n / 6), at(i + 1, (n + 1) / 6), at(i, (n + 1) / 6)),
              ...bar(marble, at(i, n / 6), at(i, (n + 1) / 6), 0.011),
            ]),
          ),
          ...put(
            [
              ...turned(marble, 8, [0.034, 0], [0.026, 0.012], [0.024, 0.055], [0.03, 0.058], [0, 0.1]),
              ...put(ball(GOLD, 7), [0, 0.108, 0], 0.013),
              ...bar(GOLD, [0, 0.11, 0], [0, 0.145, 0], 0.005),
            ],
            [0, 0.198, 0],
          ),
        ],
        [0, 0.112, 0],
      ),
    ];
  };
  const stripes = (wide: number, high: number, count: number, z: number): Mesh => [
    ...each(count, (i) =>
      put(block(i % 2 ? 0xe8a89a : green, [wide, 0.006, 0.003]), [0, (high * (i + 1)) / (count + 1), z]),
    ),
    ...row(3, [-0.46 * wide, 0, z], [0.46 * wide, 0, z], () => block(green, [0.006, high, 0.003])),
  ];
  const nave = (): Mesh => [
    ...block(marble, [0.17, 0.17, 0.28]),
    ...put(gable(tiles, marble, [0.29, 0.07, 0.185]), [0, 0.17, 0], 1, Math.PI / 2),
    ...stripes(0.16, 0.17, 4, 0.141),
    ...put(
      [
        ...stripes(0.27, 0.17, 4, 0.086),
        ...windows({ across: 4, up: 1, share: 0.34, colour: DARK }, [-0.13, 0.05], [0.26, 0.1], 0.0885),
      ],
      [0, 0, 0],
      1,
      Math.PI / 2,
    ),
    ...put(ball(0x4f7fb8, 9), [0, 0.17, 0.146], [0.024, 0.024, 0.004]),
    ...each(3, (i) =>
      flat(
        0x7a4f3a,
        [-0.056 + 0.056 * i - 0.014, 0, 0.1435],
        [-0.056 + 0.056 * i + 0.014, 0, 0.1435],
        [-0.056 + 0.056 * i + 0.014, 0.045, 0.1435],
        [-0.056 + 0.056 * i, 0.066, 0.1435],
        [-0.056 + 0.056 * i - 0.014, 0.045, 0.1435],
      ),
    ),
  ];
  const belfry = (): Mesh => [
    ...tower(marble, [0.043, 0], [0.043, 0.46, 0xe8a89a], [0.05, 0.466, marble], [0.05, 0.482, tiles], [0, 0.5]),
    ...twoSides([
      ...each(5, (i) => put(block(i % 2 ? 0xe8a89a : green, [0.09, 0.008, 0.004]), [0, 0.07 + 0.092 * i, 0.043])),
      ...row(2, [-0.039, 0, 0.043], [0.039, 0, 0.043], () => block(green, [0.008, 0.46, 0.004])),
      ...each(3, (i) =>
        put(windows({ across: 2, up: 1, share: 0.5, colour: DARK }, [-0.03, 0], [0.06, 0.065], 0.0452), [
          0,
          [0.18, 0.272, 0.36][i] as number,
          0,
        ]),
      ),
    ]),
  ];
  return [
    ...ground(0xb5d45e),
    ...patch(0xeadfcc, [0, 0.06], [0.42, 0.32]),
    ...put(
      [
        ...put(duomo(), [0.06, 0.06, -0.2], 1.14),
        ...put(block(marble, [0.3, 0.1, 0.2]), [0.06, 0, -0.2]),
        ...put(nave(), [0.06, 0, 0.01]),
        ...put(belfry(), [0.21, 0, 0.11], 1.02),
        // The baptistery
        ...put(
          [
            ...faceted(
              marble,
              8,
              [0.085, 0],
              [0.085, 0.1, green],
              [0.089, 0.103, green],
              [0.089, 0.11, 0xf3ead6],
              [0, 0.17],
            ),
            ...each(8, (i) =>
              put(
                [
                  ...stripes(0.05, 0.1, 2, 0.0795),
                  ...flat(
                    GOLD,
                    [-0.012, 0, 0.0825],
                    [0.012, 0, 0.0825],
                    [0.012, 0.045, 0.0825],
                    [-0.012, 0.045, 0.0825],
                  ),
                ],
                [0, 0, 0],
                1,
                (i / 8) * 2 * Math.PI,
              ),
            ),
          ],
          [-0.1, 0, 0.26],
          1.05,
        ),
        ...each(4, (i) =>
          put(
            [
              ...building([0xffe3b3, 0xf9d27c, 0xffc48f, 0xfff0d4][i] as Colour, [0.13, 0.11 + 0.02 * (i % 2), 0.11], {
                across: 3,
                up: 2,
                share: 0.44,
                colour: 0x5f9a7c,
              }),
              ...put(gable(0xd9714a, [0xffe3b3, 0xf9d27c, 0xffc48f, 0xfff0d4][i] as Colour, [0.135, 0.04, 0.125]), [
                0,
                0.11 + 0.02 * (i % 2),
                0,
              ]),
            ],
            [[-0.33, -0.19, -0.34, 0.37][i] as number, 0, [-0.15, -0.24, 0.03, -0.09][i] as number],
          ),
        ),
      ],
      [0, 0, 0],
      1,
      TURN,
    ),
    ...trees(
      ["cypress", "olive", "cypress"],
      [-0.45, 0.13, 0.19],
      [0.43, 0.14, 0.14],
      [0.3, 0.32, 0.17],
      [0.16, 0.42, 0.13],
      [-0.3, 0.33, 0.12],
    ),
  ];
};
