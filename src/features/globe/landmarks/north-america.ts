import { ball, bar, block, type Colour, each, flat, gable, type Mesh, put, sheet, turned } from "../kit";
import type { Vector } from "../sphere";
import {
  building,
  car,
  cottage,
  DARK,
  dome,
  GLASS,
  GOLD,
  GRASS,
  ground,
  rock,
  row,
  strip,
  TURN,
  toned,
  tower,
  trees,
  WHITE,
  windows,
} from "./parts";

/** A mountain with snow on it. */
const snowy = (colour: Colour, seed: number, wide: number, high: number): Mesh =>
  rock(colour, 9, seed, [wide, 0], [0.62 * wide, 0.42 * high], [0.34 * wide, 0.7 * high, WHITE], [0, high]);

// ---- Vancouver

export const vancouver = (): Mesh => {
  const glassTower = (wide: number, high: number, colour: Colour) => [
    ...building(colour, [wide, high, wide * 0.9], {
      across: 3,
      up: Math.round(high / 0.045),
      share: 0.76,
      colour: 0xc2ecf4,
      top: WHITE,
    }),
    ...put(block(WHITE, [wide * 0.5, 0.02, wide * 0.45]), [0, high, 0]),
  ];
  return [
    ...ground(GRASS),
    ...put(snowy(0x6f8fb5, 3, 0.25, 0.44), [-0.24, 0, -0.22]),
    ...put(snowy(0x5f7fa8, 8, 0.24, 0.52), [0.03, 0, -0.3]),
    ...put(snowy(0x6f8fb5, 14, 0.22, 0.4), [0.27, 0, -0.24]),
    ...trees(
      ["fir", "spruce"],
      [-0.42, -0.1, 0.19],
      [-0.34, -0.03, 0.17],
      [0.4, -0.12, 0.2],
      [0.46, -0.02, 0.17],
      [-0.45, 0.02, 0.15],
    ),
    ...strip(0x47bdf0, 0.34, 0.37, TURN, 0.006),
    ...strip(0x86d9f8, 0.022, 0.42, TURN, 0.008),
    ...put(
      [
        ...put(glassTower(0.085, 0.3, 0x6cc3cf), [-0.17, 0, -0.03]),
        ...put(glassTower(0.095, 0.37, 0x5aa9cf), [-0.05, 0, -0.07]),
        ...put(glassTower(0.08, 0.26, 0x7fd0c8), [0.06, 0, -0.02]),
        ...put(glassTower(0.088, 0.33, 0x65b5d8), [0.17, 0, -0.06]),
        // The pier whose roof looks like sails
        ...put(
          [
            ...block(0xe8edf6, [0.4, 0.045, 0.12], { top: 0xd3dbe9 }),
            ...windows({ across: 13, up: 1, share: 0.6, colour: GLASS }, [-0.19, 0.008], [0.38, 0.03], 0.062),
            ...each(5, (i) => {
              const [x, w, d] = [-0.152 + 0.076 * i, 0.04, 0.056];
              const [top, low] = [0.165, 0.052];
              const corners: Vector[] = [
                [x - w, low, d],
                [x + w, low, d],
                [x + w, low, -d],
                [x - w, low, -d],
              ];
              return corners.flatMap((corner, n) => {
                const next = corners[(n + 1) % 4] as Vector;
                const middle: Vector = [(corner[0] + next[0]) / 2, 0.085, (corner[2] + next[2]) / 2];
                const inner: Vector = [x + (middle[0] - x) * 0.42, 0.105, middle[2] * 0.42];
                return [
                  ...sheet(WHITE, corner, inner, [x, top, 0]),
                  ...sheet(WHITE, inner, next, [x, top, 0]),
                  ...sheet(0xe6ecf8, corner, middle, inner),
                  ...sheet(0xe6ecf8, middle, next, inner),
                ];
              });
            }),
          ],
          [0.02, 0.004, 0.17],
        ),
      ],
      [0, 0, 0],
      1.05,
      TURN,
    ),
    // A seaplane, which has just come down
    ...put(
      [
        ...put(ball(0xffc53d, 8), [0, 0.045, 0], [0.066, 0.018, 0.016]),
        ...put(block(0xe8503f, [0.034, 0.006, 0.18]), [0.012, 0.062, 0]),
        ...put(block(0xe8503f, [0.02, 0.005, 0.06]), [-0.058, 0.052, 0]),
        ...sheet(0xe8503f, [-0.068, 0.05, 0], [-0.044, 0.05, 0], [-0.06, 0.09, 0]),
        ...[-1, 1].flatMap((side) => [
          ...put(ball(WHITE, 6), [0.004, 0.012, 0.03 * side], [0.054, 0.01, 0.009]),
          ...bar(DARK, [0.01, 0.016, 0.03 * side], [0.01, 0.045, 0.01 * side], 0.005),
        ]),
      ],
      [-0.27, 0.004, 0.33],
      1.1,
      0.15,
    ),
    // A totem pole
    ...put(
      [
        ...each(4, (i) =>
          put(
            [
              ...block([0xe8503f, 0x2fa08e, 0xffc53d, 0x3b4a78][i] as Colour, [0.036, 0.048, 0.036]),
              ...[-1, 1].flatMap((side) => put(block(WHITE, [0.01, 0.01, 0.003]), [0.008 * side, 0.028, 0.019])),
              ...put(block(DARK, [0.02, 0.006, 0.003]), [0, 0.012, 0.019]),
            ],
            [0, 0.048 * i, 0],
          ),
        ),
        ...sheet(0xe8503f, [0, 0.15, 0.006], [0.07, 0.172, 0.006], [0.066, 0.2, 0.006], [0, 0.185, 0.006]),
        ...sheet(0xe8503f, [0, 0.15, 0.006], [-0.07, 0.172, 0.006], [-0.066, 0.2, 0.006], [0, 0.185, 0.006]),
        ...put(block(GOLD, [0.012, 0.012, 0.03]), [0, 0.168, 0.026]),
      ],
      [0.36, 0, 0.1],
      1.1,
      -0.2,
    ),
  ];
};

// ---- Miami and the Florida Keys

/** A hotel of the thirties, with rounded corners and a sign that rises above it. */
function decoHotel(wall: Colour, trim: Colour, wide: number, high: number): Mesh {
  const z = 0.062;
  const floors = Math.round(high / 0.07);
  return [
    ...building(wall, [wide, high, 0.12], {
      across: 2 * Math.round(wide / 0.09),
      up: floors,
      share: 0.46,
      colour: 0x5fc6dd,
      top: WHITE,
    }),
    ...each(floors, (i) => put(block(trim, [wide * 1.03, 0.009, 0.026]), [0, ((i + 1) * high) / floors - 0.012, z])),
    ...put(block(WHITE, [0.044, high + 0.07, 0.026]), [0, 0, z]),
    ...put(block(trim, [0.02, high + 0.1, 0.034]), [0, 0, z]),
    ...put(block(WHITE, [wide * 0.5, 0.026, 0.1]), [0, high, 0]),
    ...put(block(-0xff8fc0, [0.026, 0.05, 0.005]), [0, high + 0.012, z + 0.018]),
  ];
}

const beachHut = (): Mesh => [
  ...[-1, 1].flatMap((x) =>
    [-1, 1].flatMap((z) => bar(WHITE, [0.032 * x, 0, 0.026 * z], [0.028 * x, 0.045, 0.024 * z], 0.007)),
  ),
  ...put(block(0xffd35c, [0.09, 0.008, 0.075]), [0, 0.042, 0]),
  ...put(block(0x3cc8cf, [0.062, 0.045, 0.05], { top: WHITE }), [-0.004, 0.05, -0.008]),
  ...put(flat(WHITE, [-0.018, 0.012, 0], [0.01, 0.012, 0], [0.01, 0.032, 0], [-0.018, 0.032, 0]), [0, 0.05, 0.0185]),
  ...put(gable(0xff6f91, 0x3cc8cf, [0.078, 0.026, 0.07]), [-0.004, 0.095, -0.006]),
  ...bar(WHITE, [0.034, 0.045, 0.03], [0.07, 0, 0.05], 0.008),
];

export const miami = (): Mesh => [
  ...ground(0xffe7ad, 0xd3a566),
  ...strip(0x8ed45c, 0.42, -0.31, TURN, 0.003),
  ...strip(0xd9dde8, 0.1, -0.04),
  ...strip(0x3fd0e0, 0.2, 0.45, TURN, 0.006),
  ...strip(WHITE, 0.012, 0.345, TURN, 0.008),
  // Downtown
  ...put(
    building(0x8fd3ef, [0.1, 0.42, 0.09], { across: 3, up: 9, share: 0.74, colour: 0xcdf0fb, top: WHITE }),
    [0.18, 0, -0.33],
    1,
    TURN,
  ),
  ...put(
    building(0xf7f3ea, [0.11, 0.33, 0.09], { across: 3, up: 7, share: 0.6, top: 0x3cc8cf }),
    [0.02, 0, -0.38],
    1,
    TURN,
  ),
  ...put(
    [
      ...put(decoHotel(0xffb3c7, 0x3cc8cf, 0.19, 0.21), [-0.25, 0, 0]),
      ...put(decoHotel(0xfff1cf, 0xfb8c4a, 0.17, 0.26), [-0.05, 0, 0]),
      ...put(decoHotel(0xa7e8dc, 0xff8fc0, 0.19, 0.2), [0.15, 0, 0]),
    ],
    [0.0, 0, -0.16],
    1.08,
    TURN,
  ),
  ...put(car(0xff6f91, WHITE, 0.02), [-0.04, 0.005, 0.0], 1.05, TURN),
  ...put(beachHut(), [-0.12, 0, 0.24], 1.25, -0.2),
  // A towel and an umbrella
  ...put(
    [
      ...block(0xfb8c4a, [0.07, 0.004, 0.032]),
      ...put(
        [
          ...turned(WHITE, 5, [0.004, 0], [0.004, 0.07]),
          ...put(turned(0xff5f57, 8, [0.045, 0], [0, 0.026]), [0, 0.062, 0]),
        ],
        [-0.03, 0, -0.03],
      ),
    ],
    [0.14, 0, 0.26],
    1.1,
    TURN,
  ),
  ...trees(["palm"], [0.43, -0.12, 0.24], [0.34, 0.1, 0.2], [-0.43, 0.1, 0.22], [-0.3, 0.3, 0.16], [0.42, 0.2, 0.15]),
];

export const keyWest = (): Mesh => {
  const buoy = turned(
    0x20263a,
    18,
    [0.13, 0, 0xe8443a],
    [0.13, 0.07, 0xffd23f],
    [0.127, 0.085, 0x20263a],
    [0.12, 0.13, 0xffd23f],
    [0.117, 0.145, 0xe8443a],
    [0.104, 0.215, 0xffd23f],
    [0.1, 0.23, 0x20263a],
    [0.078, 0.285, 0xe8443a],
    [0.05, 0.33],
    [0.05, 0.36, 0xc2362e],
    [0.03, 0.385],
    [0, 0.386],
  );
  const house = (wall: Colour): Mesh => [
    ...cottage(wall, 0xcfd6e4, [0.2, 0.13, 0.13], { across: 4, up: 2, share: 0.5, colour: 0x4f8a78, rise: 0.5 }),
    // The porch on both floors
    ...each(2, (floor) => [
      ...put(block(WHITE, [0.2, 0.007, 0.045]), [0, 0.062 * (floor + 1), 0.085]),
      ...row(5, [-0.095, 0.062 * floor, 0.104], [0.095, 0.062 * floor, 0.104], () =>
        block(WHITE, [0.006, 0.062, 0.006]),
      ),
      ...bar(WHITE, [-0.1, 0.062 * floor + 0.024, 0.104], [0.1, 0.062 * floor + 0.024, 0.104], 0.005),
    ]),
  ];
  return [
    ...ground(0x8ed45c, 0xd3a566),
    ...strip(0xffecb8, 0.14, 0.32, TURN, 0.004),
    ...strip(0x3fd0e0, 0.22, 0.46, TURN, 0.007),
    ...strip(WHITE, 0.012, 0.345, TURN, 0.008),
    ...put(house(0xffd9e2), [-0.24, 0, -0.17], 1.2, TURN),
    ...put(house(0xfff3c4), [0.25, 0, -0.24], 1.1, TURN),
    ...put(block(0xe9e2d2, [0.34, 0.012, 0.3]), [0.04, 0, 0.11], 1, TURN),
    ...put(buoy, [0.04, 0.012, 0.1], 1.12),
    ...trees(["palm"], [-0.42, 0.06, 0.24], [0.4, 0.04, 0.24], [0.05, -0.34, 0.24], [-0.32, 0.21, 0.17]),
    ...trees(["boat"], [-0.12, 0.44, 0.12]),
    ...put(car(0x3cc8cf, WHITE, 0.024), [-0.18, 0, 0.13], 0.95, TURN),
  ];
};

// ---- San Francisco

export const sanFrancisco = (): Mesh => {
  const orange = 0xf0563a;
  const [span, deck, tall] = [0.24, 0.13, 0.46];
  /** The cables hang between the towers and lead down to the ground beyond them. */
  const cable = (x: number) => {
    const far = Math.abs(x);
    return far <= span
      ? deck + 0.03 + (tall - deck - 0.045) * (far / span) ** 2
      : tall - 0.015 - ((far - span) / 0.27) * (tall - deck - 0.02);
  };
  const bridge = [
    ...put(block(orange, [1.02, 0.016, 0.085], { top: 0x8c93a8 }), [0, deck, 0]),
    ...[-1, 1].flatMap((side) => [
      ...each(22, (i) => {
        const [a, b] = [-0.51 + (1.02 * i) / 22, -0.51 + (1.02 * (i + 1)) / 22];
        const z = 0.04 * side;
        return [
          ...bar(orange, [a, cable(a), z], [b, cable(b), z], 0.01),
          ...(cable(b) - deck > 0.04 ? bar(toned(orange, 1.12), [b, deck, z], [b, cable(b), z], 0.0045) : []),
        ];
      }),
      ...[-1, 1].flatMap((end) =>
        put(
          tower(
            orange,
            [0.02, 0],
            [0.017, 0.24],
            [0.014, 0.25],
            [0.013, 0.37],
            [0.011, 0.375],
            [0.011, tall],
            [0, tall + 0.001],
          ),
          [span * end, 0, 0.04 * side],
        ),
      ),
    ]),
    ...[-1, 1].flatMap((end) => [
      ...[0.045, 0.24, 0.335, 0.43].flatMap((y) => put(block(orange, [0.024, 0.03, 0.06]), [span * end, y, 0])),
      ...put(block(0xb9bfce, [0.075, 0.03, 0.14]), [span * end, 0, 0]),
    ]),
  ];
  const painted = (wall: Colour, trim: Colour): Mesh => [
    ...building(wall, [0.1, 0.15, 0.1], { across: 2, up: 2, share: 0.42, colour: 0xe6f3fa }),
    ...put(gable(toned(trim, 0.9), wall, [0.106, 0.075, 0.106]), [0, 0.15, 0], 1, Math.PI / 2),
    ...each(3, (i) => put(block(i === 1 ? WHITE : trim, [0.106, 0.008, 0.014]), [0, 0.004 + 0.072 * i, 0.052])),
    ...put(block(trim, [0.05, 0.128, 0.022], { narrow: 0.96 }), [-0.02, 0.008, 0.055]),
    ...windows({ across: 2, up: 2, share: 0.6, colour: 0xe6f3fa }, [-0.042, 0.014], [0.044, 0.12], 0.0675),
    ...flat(
      trim,
      [-0.012, 0.17, 0.056],
      [0.012, 0.17, 0.056],
      [0.012, 0.19, 0.056],
      [0, 0.202, 0.056],
      [-0.012, 0.19, 0.056],
    ),
  ];
  return [
    ...ground(0x43bdee, 0x2a7fd0),
    ...strip(0x86d9f8, 0.025, 0.0, 0.1),
    ...put(
      rock(0xa7b85a, 10, 5, [0.19, 0, 0x8d9f52], [0.13, 0.1, 0xa7c95f], [0, 0.17]),
      [-0.36, 0, -0.17],
      [0.7, 1, 0.9],
    ),
    ...put(
      rock(0xa7b85a, 10, 12, [0.18, 0, 0x8d9f52], [0.12, 0.09, 0xa7c95f], [0, 0.15]),
      [0.38, 0, -0.17],
      [0.66, 1, 0.9],
    ),
    ...put(bridge, [0, 0, -0.16], [0.86, 1.05, 1], 0.08),
    // The fog that comes in from the ocean
    ...[
      [-0.2, 0.05, -0.06, 0.09],
      [-0.1, 0.035, -0.04, 0.07],
      [0.26, 0.045, -0.05, 0.08],
    ].flatMap(([x, y, z, wide]) =>
      put(ball(WHITE, 9), [x, y, z] as Vector, [wide as number, 0.4 * (wide as number), 0.6 * (wide as number)]),
    ),
    // The city in front
    ...put(rock(GRASS, 18, 2, [0.5, 0, 0xb98a5c], [0.49, 0.02, GRASS], [0.47, 0.026]), [0.0, 0, 0.27], [0.86, 1, 0.42]),
    ...put(
      each(5, (i) =>
        put(
          painted(
            [0xf6c9b0, 0x9fd3e8, 0xfff0c0, 0xc6b2e8, 0xb5dfb0][i] as Colour,
            [0xc7604c, 0x3f78b8, 0xe09a3c, 0x7a5cc0, 0x4f9a62][i] as Colour,
          ),
          [-0.24 + 0.12 * i, 0, 0.006 * i],
        ),
      ),
      [-0.02, 0.02, 0.24],
      1,
      -0.18,
    ),
    ...put(
      [
        ...building(0xc8443a, [0.11, 0.05, 0.05], { across: 4, up: 1, share: 0.6, colour: 0xffe9b0, top: 0xf6e2a5 }),
        ...put(block(0xf6e2a5, [0.12, 0.008, 0.06]), [0, 0.05, 0]),
      ],
      [-0.1, 0.028, 0.39],
      1,
      -0.18,
    ),
    ...trees(["cypress", "elm"], [0.34, 0.27, 0.13], [-0.37, 0.27, 0.12]),
  ];
};

// ---- Toronto

export const toronto = (): Mesh => [
  ...ground(GRASS),
  ...strip(0x47bdf0, 0.2, 0.44, TURN, 0.006),
  ...strip(0xcdd3dd, 0.1, 0.25),
  ...put(
    building(0x6fb2e0, [0.12, 0.38, 0.11], { across: 4, up: 8, share: 0.72, colour: 0xb9e2f6, top: WHITE }),
    [0.21, 0, -0.29],
    1,
    TURN,
  ),
  ...put(
    building(0x3f4a68, [0.12, 0.44, 0.11], { across: 4, up: 10, share: 0.6, colour: 0x7f93b8, top: 0x56628a }),
    [0.05, 0, -0.34],
    1,
    TURN,
  ),
  ...put(
    building(0xf3cd8b, [0.11, 0.33, 0.1], { across: 3, up: 7, share: 0.66, colour: 0xfff0c0, top: 0xe0b468 }),
    [0.36, 0, -0.17],
    1,
    TURN,
  ),
  ...put(
    building(0xc9714f, [0.13, 0.17, 0.1], { across: 4, up: 3, share: 0.5, colour: 0xf6ead6 }),
    [-0.39, 0, -0.1],
    1,
    TURN,
  ),
  // The tower
  ...put(
    [
      // Three fins hold it up. They grow narrower towards the top.
      ...each(3, (i) =>
        put(
          [
            ...sheet(0xd7dfec, [0.01, 0, 0.007], [0.07, 0, 0.004], [0.014, 0.5, 0.004]),
            ...sheet(0xc3cee2, [0.01, 0, -0.007], [0.07, 0, -0.004], [0.014, 0.5, -0.004]),
            ...flat(WHITE, [0.07, 0, 0.004], [0.07, 0, -0.004], [0.014, 0.5, -0.004], [0.014, 0.5, 0.004]),
          ],
          [0, 0, 0],
          1,
          0.5 + (i / 3) * 2 * Math.PI,
        ),
      ),
      ...turned(
        0xe4eaf4,
        10,
        [0.034, 0],
        [0.022, 0.2],
        [0.017, 0.62],
        [0.05, 0.645, 0x9fb0cc],
        [0.068, 0.665, WHITE],
        [0.068, 0.685, 0xe8443a],
        [0.066, 0.7, WHITE],
        [0.05, 0.72],
        [0.03, 0.735],
        [0.014, 0.74],
        [0.012, 0.82, 0x9fb0cc],
        [0.02, 0.828, WHITE],
        [0.02, 0.844],
        [0.01, 0.86],
        [0.008, 0.92, 0xe8443a],
        [0.005, 0.98, WHITE],
        [0.003, 1.04],
        [0, 1.05],
      ),
    ],
    [-0.15, 0, -0.14],
    1.02,
  ),
  // The stadium with the round roof
  ...put(
    [
      ...turned(
        0xe9edf5,
        18,
        [0.15, 0],
        [0.152, 0.05, WHITE],
        [0.142, 0.055, WHITE],
        [0.125, 0.095],
        [0.09, 0.125],
        [0.045, 0.142],
        [0, 0.147],
      ),
      ...each(3, (i) => put(turned(0xb8c4da, 18, [0.1525, 0], [0.1525, 0.006]), [0, 0.014 + 0.013 * i, 0])),
      ...each(5, (i) => {
        const x = -0.09 + 0.045 * i;
        const over = (z: number): Vector => [x, 0.003 + 0.147 * Math.max(1 - (x * x + z * z) / 0.0225, 0) ** 0.55, z];
        return each(6, (n) => bar(0xc5d0e4, over(-0.105 + 0.035 * n), over(-0.07 + 0.035 * n), 0.005));
      }),
    ],
    [0.14, 0, 0.05],
    1.04,
    TURN,
  ),
  // A streetcar
  ...put(
    [
      ...building(0xe8443a, [0.19, 0.055, 0.05], { across: 6, up: 1, share: 0.7, colour: 0xdff1fa, top: WHITE }),
      ...put(block(0x2b3350, [0.18, 0.01, 0.046]), [0, -0.004, 0]),
    ],
    [-0.1, 0.012, 0.26],
    1.05,
    TURN,
  ),
  ...trees(
    ["maple", "redMaple"],
    [-0.32, 0.1, 0.17],
    [-0.43, 0.1, 0.15],
    [0.42, 0.1, 0.18],
    [0.33, 0.2, 0.14],
    [-0.24, -0.03, 0.13],
  ),
  ...trees(["boat"], [0.02, 0.45, 0.11]),
];

// ---- Washington

export const washington = (): Mesh => {
  const white = 0xfcfaf4;
  const wing = (x: number) =>
    put(
      [
        ...building(white, [0.19, 0.105, 0.17], { across: 6, up: 2, share: 0.42, top: 0xdfe3ec }),
        ...row(6, [-0.075, 0.03, 0.09], [0.075, 0.03, 0.09], () => turned(WHITE, 6, [0.006, 0], [0.0055, 0.068])),
        ...put(gable(0xe7eaf2, white, [0.04, 0.026, 0.1]), [0, 0.105, 0.08], 1, Math.PI / 2),
      ],
      [x, 0, 0],
    );
  return [
    ...ground(GRASS),
    ...strip(0xf0e6d0, 0.2, 0, TURN + Math.PI / 2),
    ...strip(0x47bdf0, 0.09, 0, TURN + Math.PI / 2, 0.008),
    ...put(
      [
        ...block(0xe6e2d8, [0.72, 0.024, 0.3], { top: 0xf6f3ea }),
        ...put(
          [
            ...[...wing(-0.24), ...wing(0.24)],
            ...building(white, [0.3, 0.12, 0.2], { across: 7, up: 2, share: 0.4, top: 0xdfe3ec }),
            ...row(8, [-0.1, 0.03, 0.115], [0.1, 0.03, 0.115], () => turned(WHITE, 6, [0.007, 0], [0.006, 0.085])),
            ...put(gable(0xe7eaf2, white, [0.05, 0.04, 0.24]), [0, 0.118, 0.1], 1, Math.PI / 2),
            ...each(4, (i) =>
              put(block(i % 2 ? 0xe9e6dc : WHITE, [0.2, 0.0075, 0.024]), [0, 0.0225 - 0.0075 * i, 0.128 + 0.02 * i]),
            ),
            // The dome
            ...put(turned(white, 18, [0.098, 0], [0.098, 0.02, 0xd4d9e6], [0.074, 0.021, white]), [0, 0.12, -0.01]),
            ...each(18, (i) =>
              put(turned(WHITE, 5, [0.006, 0], [0.0055, 0.07]), [
                0.086 * Math.cos((i / 9) * Math.PI),
                0.14,
                -0.01 + 0.086 * Math.sin((i / 9) * Math.PI),
              ]),
            ),
            ...put(
              turned(
                0xdfe3ec,
                18,
                [0.074, 0],
                [0.074, 0.07, white],
                [0.096, 0.071, white],
                [0.096, 0.083],
                [0.08, 0.084],
              ),
              [0, 0.14, -0.01],
            ),
            ...put(dome(WHITE, 0.082, { drum: 0.35, wall: white, pointed: 1.32, tip: 0 }), [0, 0.222, -0.01]),
            ...each(12, (i) =>
              put(
                flat(
                  DARK,
                  [-0.006, 0.232, 0.0845],
                  [0.006, 0.232, 0.0845],
                  [0.006, 0.247, 0.0845],
                  [-0.006, 0.247, 0.0845],
                ),
                [0, 0, -0.01],
                1,
                (i / 6) * Math.PI,
              ),
            ),
            ...put(turned(WHITE, 8, [0.02, 0], [0.018, 0.036], [0.022, 0.04], [0, 0.055]), [0, 0.35, -0.01]),
            ...put(turned(0x5f8f86, 6, [0.007, 0], [0.008, 0.02], [0, 0.04]), [0, 0.4, -0.01]),
          ],
          [0, 0.024, 0],
        ),
      ],
      [0.03, 0, -0.17],
      1.08,
      TURN,
    ),
    // The monument, much higher than it is here
    ...put(
      [
        ...tower(0xf7f2e6, [0.028, 0], [0.021, 0.5], [0, 0.54]),
        ...flat(0xe8443a, [-0.004, 0.5, 0.022], [0.004, 0.5, 0.022], [0.004, 0.508, 0.022], [-0.004, 0.508, 0.022]),
        ...put(turned(0xe6e2d8, 16, [0.07, 0], [0.066, 0.01], [0, 0.0101]), [0, 0, 0]),
      ],
      [-0.29, 0, 0.16],
      1,
      TURN,
    ),
    ...trees(
      ["cherry"],
      [-0.42, 0.02, 0.15],
      [0.34, 0.14, 0.17],
      [0.44, 0.02, 0.15],
      [-0.14, 0.38, 0.15],
      [0.24, 0.32, 0.14],
      [-0.41, 0.24, 0.13],
    ),
  ];
};
