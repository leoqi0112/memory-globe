import { around, ball, bar, block, type Colour, each, flat, gable, type Mesh, put, sheet, turned } from "../kit";
import type { Vector } from "../sphere";
import {
  building,
  car,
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
  twoSides,
  WHITE,
  wheel,
  windows,
} from "./parts";
import { arches, house } from "./town-parts";

const LAGOON = 0x3cc3e4;
const waves = (): Mesh => [...strip(WHITE, 0.013, 0.31, TURN, 0.009), ...strip(0x9fe2f4, 0.012, 0.4, TURN, 0.009)];

// ---- Los Angeles

/** Letters from strokes: where each begins and ends, on a field that is 2 wide and 4 high. */
const LETTERS: Record<string, [number, number, number, number][]> = {
  H: [
    [0, 0, 0, 4],
    [2, 0, 2, 4],
    [0, 2, 2, 2],
  ],
  O: [
    [0, 0, 0, 4],
    [2, 0, 2, 4],
    [0, 0, 2, 0],
    [0, 4, 2, 4],
  ],
  L: [
    [0, 0, 0, 4],
    [0, 0, 2, 0],
  ],
  Y: [
    [1, 0, 1, 2],
    [1, 2, 0, 4],
    [1, 2, 2, 4],
  ],
  W: [
    [0, 4, 0.5, 0],
    [0.5, 0, 1, 2.6],
    [1, 2.6, 1.5, 0],
    [1.5, 0, 2, 4],
  ],
  D: [
    [0, 0, 0, 4],
    [0, 0, 1.4, 0.3],
    [0, 4, 1.4, 3.7],
    [1.4, 0.3, 2, 1.2],
    [1.4, 3.7, 2, 2.8],
    [2, 1.2, 2, 2.8],
  ],
};

export const losAngeles = (): Mesh => {
  const [hill, dry] = [0x9fb85a, 0xb9a862];
  const sign = [..."HOLLYWOOD"].flatMap((letter, i) =>
    (LETTERS[letter] ?? []).flatMap(([x, y, x2, y2]) => {
      const at = (across: number, up: number): Vector => [
        (i - 4) * 0.064 + (across - 1) * 0.021,
        up * 0.0195 + 0.012 * Math.sin(1.7 * i),
        0,
      ];
      return bar(WHITE, at(x, y), at(x2, y2), 0.0125);
    }),
  );
  const pier = (): Mesh => [
    ...put(block(0xc99a68, [0.36, 0.012, 0.13], { top: 0xe0b684 }), [0, 0.05, 0]),
    ...row(6, [-0.16, 0, 0.055], [0.16, 0, 0.055], () => block(0x9a6a48, [0.012, 0.05, 0.012])),
    ...put(wheel(0.1, 0xf6709a, [0xffd23f, 0x3cc8cf, 0xff5f57]), [-0.06, 0.062, -0.01], 1, -0.2),
    ...put(
      [
        ...building(0x3cc8cf, [0.09, 0.045, 0.06], { across: 3, up: 1, share: 0.5, colour: WHITE }),
        ...put(gable(0xffd23f, 0x3cc8cf, [0.095, 0.03, 0.07]), [0, 0.045, 0]),
      ],
      [0.1, 0.062, 0],
    ),
  ];
  return [
    ...ground(0xffe7ad, 0xd3a566),
    ...strip(0x8ed45c, 0.5, -0.3, TURN, 0.003),
    ...strip(0xcdd3dd, 0.08, 0.06),
    ...strip(LAGOON, 0.22, 0.42, TURN, 0.007),
    ...waves(),
    ...put(
      rock(dry, 13, 6, [0.32, 0, hill], [0.27, 0.15, dry], [0.18, 0.3, hill], [0, 0.34]),
      [0.0, 0, -0.27],
      [1.25, 1, 0.55],
    ),
    ...put(sign, [0.0, 0.2, -0.115], 1.02, -0.06),
    ...put(
      [
        ...building(WHITE, [0.09, 0.04, 0.05], { across: 4, up: 1, share: 0.4 }),
        ...put(dome(0x5fae94, 0.026, { drum: 0.4, wall: WHITE, tip: 0 }), [0, 0.04, 0]),
        ...[-1, 1].flatMap((side) =>
          put(dome(0x5fae94, 0.015, { drum: 0.6, wall: WHITE, tip: 0 }), [0.04 * side, 0.036, 0]),
        ),
      ],
      [0.17, 0.315, -0.26],
      1.15,
      TURN,
    ),
    // Downtown, far away
    ...put(
      [
        [-0.4, 0.19, 0x7fa8cc],
        [-0.31, 0.12, 0x9fc6e4],
        [-0.45, 0.13, 0xe9d2b0],
      ].flatMap(([x, high, colour], i) =>
        put(
          building(colour as Colour, [0.078, high as number, 0.07], {
            across: 3,
            up: Math.round((high as number) / 0.04),
            share: 0.62,
            colour: 0xd9eef8,
            top: WHITE,
          }),
          [x as number, 0, 0.09 * (i % 2)],
        ),
      ),
      [0, 0, -0.06],
      1,
      TURN,
    ),
    ...put(
      [...put(car(0xff6f91, WHITE, 0.02), [-0.1, 0, 0]), ...put(car(0x3cc8cf, WHITE, 0.02), [0.13, 0, 0.0])],
      [0.02, 0.005, 0.07],
      1,
      TURN,
    ),
    ...put(pier(), [0.16, 0, 0.27], 1.05, TURN),
    ...trees(
      ["palm"],
      [-0.4, 0.12, 0.24],
      [-0.24, 0.17, 0.2],
      [-0.33, 0.22, 0.16],
      [0.42, -0.02, 0.24],
      [0.33, -0.05, 0.19],
    ),
  ];
};

// ---- Las Vegas

export const lasVegas = (): Mesh => {
  const neon = [-0xff5fa8, -0x5fe6ff, -0xffe45f, -0x9dff7a];
  /** The sign that greets everybody at the edge of the town. */
  const welcome = (): Mesh => {
    const board = (size: number): [number, number][] =>
      [
        [0, 0.17 * size],
        [-0.17 * size, 0.085 * size],
        [-0.16 * size, 0],
        [0, -0.09 * size],
        [0.16 * size, 0],
        [0.17 * size, 0.085 * size],
      ].map(([x, y]) => [x as number, (y as number) + 0.3]);
    const plate = (colour: Colour, size: number, z: number) =>
      flat(colour, ...board(size).map(([x, y]): Vector => [x, y, z]));
    const back = flat(
      0x8b93ab,
      ...board(1)
        .map(([x, y]): Vector => [x, y, -0.012])
        .toReversed(),
    );
    return [
      ...[-0.1, 0.1].flatMap((x) => put(block(0x2f7fe0, [0.02, 0.26, 0.02]), [x, 0, -0.012])),
      ...[...plate(0xe8443a, 1, 0.01), ...plate(0xfffbea, 0.88, 0.013), ...back],
      ...each(6, (i) => {
        const [[x, y], [x2, y2]] = [board(1)[i] as [number, number], board(1)[(i + 1) % 6] as [number, number]];
        return [
          ...flat(0xc2362e, [x, y, -0.012], [x2, y2, -0.012], [x2, y2, 0.01], [x, y, 0.01]),
          ...each(5, (n) => put(ball(-0xffe45f, 5), [x + ((x2 - x) * n) / 5, y + ((y2 - y) * n) / 5, 0.014], 0.0075)),
        ];
      }),
      ...each(3, (i) =>
        put(block([0xe8443a, 0x2f7fe0, 0xe8443a][i] as Colour, [[0.15, 0.2, 0.12][i] as number, 0.026, 0.004]), [
          0,
          0.355 - 0.045 * i,
          0.014,
        ]),
      ),
      // A star
      ...put(
        each(8, (i) =>
          bar(
            -0xffc53d,
            [0, 0, 0],
            [0.055 * Math.cos((i / 4) * Math.PI), 0.055 * Math.sin((i / 4) * Math.PI), 0],
            0.011,
          ),
        ),
        [0, 0.52, 0],
      ),
    ];
  };
  const hotel = (wall: Colour, light: Colour, high: number): Mesh => [
    ...building(wall, [0.13, high, 0.11], {
      across: 4,
      up: Math.round(high / 0.045),
      share: 0.56,
      colour: 0xffe9b0,
      top: WHITE,
    }),
    ...each(2, (i) => put(block(light, [0.136, 0.012, 0.116]), [0, high - 0.03 * i - 0.01, 0])),
    ...put(block(light, [0.05, 0.03, 0.008]), [0, 0.06, 0.058]),
  ];
  return [
    ...ground(0xf0c68a, 0xb9744c),
    ...strip(0x6f7894, 0.13, 0.2),
    ...strip(0xf6e6a8, 0.007, 0.2, TURN, 0.007),
    ...put(
      rock(0xd9764c, 11, 8, [0.22, 0, 0xe59a62], [0.15, 0.14, 0xd9764c], [0, 0.24]),
      [-0.32, 0, -0.22],
      [0.8, 1, 0.6],
    ),
    ...put(
      [
        ...put(hotel(0xe0b068, neon[0] as Colour, 0.27), [-0.24, 0, -0.17]),
        ...put(hotel(0xf3e0c0, neon[1] as Colour, 0.34), [-0.08, 0, -0.26]),
        // The dark pyramid, whose light can be seen from far away
        ...put(
          [
            ...tower(0x2f3650, [0.115, 0], [0, 0.21]),
            ...each(4, (i) =>
              twoSides(
                bar(
                  0x5f7ba8,
                  [-0.115 + 0.027 * (i + 1), 0.0525 * (i + 1) * 0.94, 0.118 - 0.029 * (i + 1)],
                  [0.115 - 0.027 * (i + 1), 0.0525 * (i + 1) * 0.94, 0.118 - 0.029 * (i + 1)],
                  0.005,
                ),
              ),
            ),
            ...put(ball(-0xfff6c8, 6), [0, 0.21, 0], 0.012),
          ],
          [0.35, 0, -0.08],
        ),
        // The needle with a roller coaster on top
        ...put(
          [
            ...each(3, (i) => bar(0xf3ecdf, around(i, 3, 0.05, 0), around(i, 3, 0.014, 0.24), 0.018)),
            ...turned(
              0xf3ecdf,
              9,
              [0.016, 0.1],
              [0.013, 0.5],
              [0.05, 0.54, 0xe8443a],
              [0.056, 0.56, WHITE],
              [0.05, 0.59],
              [0.02, 0.605],
              [0.006, 0.62],
              [0.004, 0.76],
              [0, 0.8],
            ),
          ],
          [0.13, 0, -0.27],
          0.96,
        ),
        // Half a tower of Paris
        ...put(
          [
            ...each(4, (i) => bar(0xcf9557, around(i + 0.5, 4, 0.085, 0), around(i + 0.5, 4, 0.03, 0.14), 0.02)),
            ...put(tower(0xcf9557, [0.045, 0], [0.043, 0.012]), [0, 0.12, 0]),
            ...put(
              tower(0xcf9557, [0.022, 0], [0.011, 0.12], [0.016, 0.125], [0.012, 0.14], [0.004, 0.2], [0, 0.24]),
              [0, 0.13, 0],
            ),
          ],
          [0.19, 0, 0.04],
          0.95,
        ),
        ...put(
          [
            ...turned(0xf6e6c4, 18, [0.09, 0], [0.088, 0.012, 0x3cc3e4], [0, 0.0121]),
            ...each(5, (i) =>
              turned(0xd4f3fb, 5, [0.006, 0.01], [0.009, 0.08], [0, 0.1 + 0.02 * (i % 2)]).map((part, n) =>
                n % 7 === 0 ? part + 0.03 * (i - 2) : part,
              ),
            ),
          ],
          [-0.04, 0, 0.02],
          1,
        ),
      ],
      [0, 0, 0],
      1,
      TURN,
    ),
    ...put(welcome(), [-0.2, 0, 0.27], 0.95, -0.12),
    ...put(
      [
        ...put(car(0xe8443a, WHITE, 0.02), [0.02, 0, 0.03]),
        ...put(car(0xffc53d, WHITE, 0.02), [0.22, 0, -0.03], 1, Math.PI),
      ],
      [0.0, 0.006, 0.2],
      1,
      TURN,
    ),
    ...trees(["palm", "palm", "saguaro"], [0.29, 0.29, 0.2], [0.13, 0.38, 0.17], [0.4, 0.22, 0.13], [-0.4, 0.19, 0.14]),
  ];
};

// ---- Chicago

export const chicago = (): Mesh => {
  const willis = (): Mesh => {
    const wall = 0x39415c;
    // Nine tubes, bundled together. They end at different heights.
    const heights = [0.34, 0.53, 0.41, 0.53, 0.64, 0.53, 0.41, 0.64, 0.34];
    return [
      ...each(9, (i) => {
        const [x, z, high] = [((i % 3) - 1) * 0.052, (Math.floor(i / 3) - 1) * 0.052, heights[i] as number];
        return put(
          [
            ...block(wall, [0.052, high, 0.052], { top: 0x56628a }),
            ...twoSides(
              windows(
                { across: 2, up: Math.round(high / 0.045), share: 0.5, colour: 0x7f93b8 },
                [-0.024, 0.01],
                [0.048, high - 0.02],
                0.0268,
              ),
            ),
          ],
          [x, 0, z],
        );
      }),
      ...[-0.02, 0.02].flatMap((x) =>
        put(turned(WHITE, 6, [0.007, 0], [0.005, 0.08, 0xe8443a], [0.003, 0.13], [0, 0.15]), [x, 0.64, 0.02]),
      ),
    ];
  };
  const hancock = (): Mesh => {
    const [low, up, high] = [0.075, 0.048, 0.44];
    const at = (side: number, y: number): Vector => {
      const half = low + ((up - low) * y) / high;
      return [side * half, y, half + 0.003];
    };
    return [
      ...tower(0x2f3650, [low, 0], [up, high, 0x56628a], [0, high + 0.001]),
      ...twoSides(
        each(5, (i) => [
          ...bar(0x8b9ac0, at(-1, (high * i) / 5), at(1, (high * (i + 1)) / 5), 0.008),
          ...bar(0x8b9ac0, at(1, (high * i) / 5), at(-1, (high * (i + 1)) / 5), 0.008),
          ...bar(0x8b9ac0, at(-1, (high * i) / 5), at(1, (high * i) / 5), 0.006),
        ]),
      ),
      ...[-0.022, 0.022].flatMap((x) =>
        put(turned(WHITE, 5, [0.006, 0], [0.004, 0.07, 0xe8443a], [0, 0.12]), [x, high, 0]),
      ),
    ];
  };
  /** A drop of steel, bent like a bean, in which the sky can be seen. */
  const bean = (): Mesh => {
    const sky = [0xb9c8dc, 0xe6eef8, 0xf6faff, 0xdbe6f3, 0xa9c4e0, 0x8fb4da, 0x9db6d0, 0xaebfd4, 0xb9c8dc, 0xa3b4ca];
    const at = (along: number, i: number): Vector => {
      const [bend, angle] = [Math.PI * along, (i / 10) * 2 * Math.PI];
      const radius = 0.018 + 0.034 * Math.sin(bend) ** 0.7;
      return [
        -0.1 * Math.cos(bend),
        0.036 + 0.05 * Math.sin(bend) + radius * Math.sin(angle),
        1.15 * radius * Math.cos(angle),
      ];
    };
    return each(10, (n) =>
      each(10, (i) =>
        flat(sky[i] as Colour, at(n / 10, i), at((n + 1) / 10, i), at((n + 1) / 10, i + 1), at(n / 10, i + 1)),
      ),
    );
  };
  return [
    ...ground(GRASS),
    ...strip(0x3fa9e0, 0.17, 0.46, TURN, 0.006),
    ...strip(0x8ed0f2, 0.012, 0.42, TURN, 0.009),
    ...strip(0xe4e0d6, 0.15, 0.27),
    ...put(
      [
        ...put(willis(), [-0.13, 0, -0.19]),
        ...put(hancock(), [0.22, 0, -0.17]),
        ...put(
          building(0xe7d5b5, [0.12, 0.27, 0.11], { across: 4, up: 6, share: 0.5, colour: 0x7f9cc4, top: 0xfff5e0 }),
          [0.055, 0, -0.27],
        ),
        ...put(
          building(0x7fb4dc, [0.1, 0.25, 0.1], { across: 3, up: 6, share: 0.7, colour: 0xc8e6f5, top: WHITE }),
          [-0.32, 0, -0.14],
        ),
        ...put(
          building(0xc9694b, [0.11, 0.17, 0.1], { across: 3, up: 4, share: 0.5, colour: 0xf4ead8 }),
          [0.37, 0, -0.03],
        ),
        // The train runs above the street.
        ...put(block(0x6f7894, [0.62, 0.014, 0.05]), [0.02, 0.075, 0.03]),
        ...row(7, [-0.27, 0, 0.05], [0.31, 0, 0.05], () => block(0x6f7894, [0.012, 0.075, 0.012])),
        ...put(
          each(3, (i) =>
            put(
              building(0xdfe5ee, [0.115, 0.04, 0.04], { across: 4, up: 1, share: 0.66, colour: GLASS, top: 0xe8443a }),
              [-0.125 + 0.122 * i, 0, 0],
            ),
          ),
          [0.0, 0.089, 0.03],
        ),
        ...put(bean(), [-0.1, 0.003, 0.22], 1.2),
      ],
      [0, 0, 0],
      1,
      TURN,
    ),
    ...trees(
      ["elm", "maple"],
      [0.3, 0.2, 0.15],
      [0.17, 0.26, 0.13],
      [-0.4, 0.13, 0.15],
      [0.44, 0.13, 0.14],
      [-0.28, 0.32, 0.12],
    ),
    ...trees(["boat"], [0.07, 0.45, 0.1]),
  ];
};

// ---- Seattle

export const seattle = (): Mesh => {
  const needle = (): Mesh => [
    ...each(3, (i) => {
      const at = (y: number, far: number): Vector => around(i + 0.25, 3, far, y);
      return [
        ...bar(WHITE, at(0, 0.085), at(0.28, 0.022), 0.017),
        ...bar(WHITE, at(0.28, 0.022), at(0.55, 0.036), 0.015),
      ];
    }),
    ...turned(0xe4e9f3, 7, [0.014, 0], [0.012, 0.55]),
    ...put(turned(0xe4e9f3, 12, [0.05, 0], [0.05, 0.012], [0, 0.0121]), [0, 0.15, 0]),
    ...turned(
      WHITE,
      18,
      [0.03, 0.55],
      [0.1, 0.575],
      [0.108, 0.583, 0xe0913c],
      [0.108, 0.59, 0xe0913c],
      [0.074, 0.604, GLASS],
      [0.07, 0.622, WHITE],
      [0.078, 0.625, WHITE],
      [0.045, 0.645],
      [0.016, 0.66],
      [0.01, 0.7],
      [0.005, 0.76],
      [0, 0.84],
    ),
  ];
  return [
    ...ground(GRASS),
    ...put(
      rock(0x8fa6cc, 10, 5, [0.28, 0, 0x6f9f78], [0.22, 0.12, 0x9fb4d8], [0.13, 0.31, WHITE], [0.045, 0.45], [0, 0.46]),
      [0.08, 0, -0.27],
      [1.05, 1, 0.55],
    ),
    ...strip(0x3a9fd4, 0.24, 0.42, TURN, 0.006),
    ...strip(0x8ccbee, 0.012, 0.36, TURN, 0.009),
    ...strip(0xcdd3dd, 0.07, 0.235),
    ...put(needle(), [-0.16, 0, -0.03], 1.08),
    ...put(
      [
        ...put(
          building(0x3f5f8f, [0.1, 0.34, 0.09], { across: 3, up: 8, share: 0.62, colour: 0x8fb4dc, top: 0x6f8fc0 }),
          [0.04, 0, -0.09],
        ),
        ...put(
          building(0x8fd0d8, [0.1, 0.26, 0.09], { across: 3, up: 6, share: 0.7, colour: 0xd4f0f4, top: WHITE }),
          [0.17, 0, -0.02],
        ),
        ...put(building(0xe6c79a, [0.1, 0.2, 0.09], { across: 3, up: 4, share: 0.56, top: 0xfff0d4 }), [0.3, 0, 0.0]),
        // The market with the red letters above it
        ...put(
          [
            ...building(0x3f8f6a, [0.2, 0.065, 0.09], {
              across: 6,
              up: 1,
              share: 0.6,
              colour: 0xffe9b0,
              top: 0x6fae8a,
            }),
            ...row(2, [-0.07, 0.065, 0.03], [0.07, 0.065, 0.03], () => block(DARK, [0.006, 0.05, 0.006])),
            ...put(block(-0xff4f45, [0.17, 0.026, 0.008]), [0, 0.09, 0.03]),
          ],
          [0.12, 0, 0.13],
        ),
        ...put(house(0xd98a5f, 0x5f6b86, [0.12, 0.09, 0.1], { rise: 0.6 }), [-0.33, 0, 0.1]),
        // The ferry to the islands
        ...put(
          [
            ...block(WHITE, [0.24, 0.03, 0.07], { top: 0xe6ecf5 }),
            ...put(building(WHITE, [0.19, 0.028, 0.055], { across: 9, up: 1, share: 0.6 }), [0, 0.03, 0]),
            ...put(block(0x2f8f6a, [0.242, 0.008, 0.072]), [0, 0.022, 0]),
            ...put(block(WHITE, [0.05, 0.022, 0.035]), [0.02, 0.058, 0]),
            ...put(block(0x2f8f6a, [0.018, 0.035, 0.018]), [-0.05, 0.058, 0]),
          ],
          [0.02, 0.006, 0.4],
        ),
      ],
      [0, 0, 0],
      1,
      TURN,
    ),
    ...trees(
      ["fir", "spruce"],
      [-0.42, -0.03, 0.22],
      [-0.34, -0.14, 0.24],
      [-0.44, 0.1, 0.17],
      [0.43, 0.08, 0.2],
      [0.36, 0.17, 0.15],
      [-0.26, 0.17, 0.14],
    ),
  ];
};

// ---- Honolulu

export const honolulu = (): Mesh => {
  const board = (colour: Colour, stripe: Colour): Mesh => [
    ...put(ball(colour, 10), [0, 0.085, 0], [0.02, 0.085, 0.006]),
    ...put(ball(stripe, 8), [0, 0.085, 0.003], [0.005, 0.08, 0.0052]),
  ];
  return [
    ...ground(0xffe7ad, 0xd3a566),
    ...strip(0x7fd05a, 0.44, -0.3, TURN, 0.003),
    ...strip(0x35c6dc, 0.32, 0.38, TURN, 0.007),
    ...waves(),
    ...strip(WHITE, 0.012, 0.232, TURN, 0.009),
    // The old volcano, whose top has fallen in
    ...put(
      [
        ...rock(
          0x8a9a5a,
          15,
          7,
          [0.3, 0, 0x7fb858],
          [0.24, 0.13, 0xa38f66],
          [0.18, 0.26, 0xb7a070],
          [0.15, 0.275, 0x7d8f50],
        ),
        ...put(turned(0x6f8f4c, 12, [0.12, 0], [0, 0.0001]), [0, 0.2, 0]),
        ...each(10, (i) => bar(0x74864c, around(i + 0.5, 10, 0.285, 0.02), around(i + 0.5, 10, 0.19, 0.22), 0.014)),
      ],
      [0.2, 0, -0.2],
      [1.05, 1, 0.76],
    ),
    ...put(
      [
        ...put(
          building(0xff9fb0, [0.18, 0.17, 0.1], { across: 6, up: 4, share: 0.5, colour: 0x5fc0d4, top: WHITE }),
          [-0.24, 0, -0.12],
        ),
        ...put(
          building(WHITE, [0.09, 0.32, 0.09], { across: 3, up: 8, share: 0.62, colour: 0x7fcfe4, top: 0xffd97a }),
          [-0.38, 0, -0.17],
        ),
        ...put(
          building(0xfdf3dc, [0.09, 0.26, 0.09], { across: 3, up: 6, share: 0.62, colour: 0x7fcfe4, top: 0x5fc0a8 }),
          [-0.12, 0, -0.24],
        ),
        // A hut that lends boards
        ...put(
          [
            ...[-1, 1].flatMap((x) =>
              [-1, 1].flatMap((z) => put(block(0x9a6a48, [0.009, 0.06, 0.009]), [0.045 * x, 0, 0.03 * z])),
            ),
            ...put(block(0xc99a68, [0.09, 0.03, 0.06]), [0, 0, 0]),
            ...put(tower(0xd9b06a, [0.075, 0], [0.03, 0.04], [0, 0.055]), [0, 0.06, 0]),
          ],
          [0.06, 0, 0.06],
          1.15,
        ),
      ],
      [0, 0, 0],
      1,
      TURN,
    ),
    ...put(
      [
        ...put(board(0xff5f57, WHITE), [-0.05, 0, 0]),
        ...put(board(0x2f7fe0, 0xffd35c), [0, 0, 0.004]),
        ...put(board(0xffc53d, 0xff5f57), [0.05, 0, 0]),
      ],
      [0.17, 0, 0.13],
      1.15,
      -0.25,
    ),
    // Somebody rides a wave.
    ...put(
      [
        ...put(ball(0xffc53d, 8), [0, 0.012, 0], [0.05, 0.006, 0.014]),
        ...bar(0x8b5a3c, [-0.006, 0.014, 0], [-0.002, 0.045, 0], 0.012),
        ...bar(0xff5f57, [-0.002, 0.04, 0], [0.004, 0.066, 0], 0.017),
        ...bar(0x8b5a3c, [-0.028, 0.064, 0], [0.034, 0.056, 0], 0.007),
        ...put(ball(0x8b5a3c, 6), [0.007, 0.078, 0], 0.0095),
        ...put(ball(WHITE, 8), [-0.05, 0.008, 0.002], [0.04, 0.014, 0.018]),
      ],
      [0.04, 0.008, 0.37],
      1.25,
      TURN,
    ),
    ...trees(
      ["palm"],
      [-0.42, 0.06, 0.25],
      [-0.31, 0.13, 0.21],
      [-0.12, 0.12, 0.17],
      [0.42, 0.04, 0.24],
      [0.34, 0.1, 0.18],
      [0.03, -0.38, 0.2],
    ),
  ];
};

// ---- Havana

export const havana = (): Mesh => {
  const stone = 0xf7eeda;
  const capitol = (): Mesh => [
    ...block(toned(stone, 0.9), [0.52, 0.022, 0.18], { top: stone }),
    ...put(
      [
        ...building(stone, [0.48, 0.1, 0.12], { across: 14, up: 2, share: 0.4, colour: 0x7f93a8 }),
        ...put(building(stone, [0.17, 0.12, 0.15], { across: 4, up: 1, share: 0.4, colour: 0x7f93a8 }), [0, 0, 0.01]),
        ...row(7, [-0.075, 0, 0.09], [0.075, 0, 0.09], () => turned(WHITE, 6, [0.007, 0], [0.006, 0.1])),
        ...put(block(stone, [0.18, 0.014, 0.05]), [0, 0.1, 0.075]),
        ...each(5, (i) =>
          put(block(i % 2 ? stone : toned(stone, 0.88), [0.12, 0.0044 * (5 - i), 0.016]), [
            0,
            -0.022,
            0.105 + 0.016 * i,
          ]),
        ),
        ...put(
          [
            ...turned(
              stone,
              16,
              [0.06, 0],
              [0.06, 0.085, toned(stone, 0.9)],
              [0.068, 0.088, toned(stone, 0.9)],
              [0.068, 0.096],
            ),
            ...each(14, (i) => put(turned(WHITE, 5, [0.006, 0], [0.005, 0.07]), around(i, 14, 0.066, 0.01))),
          ],
          [0, 0.11, -0.01],
        ),
        ...put(dome(0xd9c79a, 0.064, { drum: 0, pointed: 1.3, tip: 0 }), [0, 0.206, -0.01]),
        ...each(8, (i) =>
          put(bar(GOLD, [0, 0.21, 0.062], [0, 0.27, 0.036], 0.007), [0, 0, -0.01], 1, (i / 4) * Math.PI),
        ),
        ...put(turned(stone, 8, [0.018, 0], [0.016, 0.03], [0.02, 0.033], [0, 0.07]), [0, 0.286, -0.01]),
      ],
      [0, 0.022, 0],
    ),
  ];
  const arcade = (wall: Colour, high: number): Mesh => [
    ...building(wall, [0.12, high, 0.11], { across: 3, up: 3, share: 0.46, colour: 0x4f8f9c, top: toned(wall, 0.92) }),
    ...arches(3, 0.114, 0, 0.055, 0.0572, 0x6b5a5a, 0.62),
    ...each(2, (i) => put(block(WHITE, [0.126, 0.007, 0.024]), [0, 0.066 + (i * (high - 0.066)) / 1.6, 0.058])),
    ...put(block(WHITE, [0.128, 0.012, 0.118]), [0, high, 0]),
  ];
  /** A car from the fifties, with fins. */
  const old = (body: Colour): Mesh => [
    ...put(block(body, [0.15, 0.024, 0.06]), [0, 0.013, 0]),
    ...put(block(body, [0.146, 0.012, 0.056], { narrow: 0.94 }), [0, 0.037, 0]),
    ...put(block(GLASS, [0.062, 0.022, 0.05], { narrow: 0.8 }), [-0.006, 0.047, 0]),
    ...put(block(WHITE, [0.054, 0.006, 0.044]), [-0.006, 0.069, 0]),
    ...[-1, 1].flatMap((side) =>
      sheet(body, [-0.074, 0.04, 0.027 * side], [-0.03, 0.04, 0.027 * side], [-0.078, 0.062, 0.027 * side]),
    ),
    ...put(block(0xe4e9f3, [0.152, 0.006, 0.062]), [0, 0.022, 0]),
    ...row(2, [-0.045, 0.013, 0.03], [0.045, 0.013, 0.03], () => [
      ...put(ball(DARK, 8), [0, 0, 0], [0.014, 0.014, 0.004]),
      ...put(ball(WHITE, 6), [0, 0, 0.002], [0.007, 0.007, 0.004]),
    ]),
  ];
  return [
    ...ground(0xa3d65a),
    ...strip(0xd9d3c8, 0.13, 0.22),
    ...strip(0x35b6e4, 0.2, 0.43, TURN, 0.006),
    ...strip(0x92def4, 0.012, 0.44, TURN, 0.009),
    ...put(
      [
        ...put(block(0xc9b99c, [0.86, 0.024, 0.016]), [0.0, 0, 0.32]),
        ...put(capitol(), [0.04, 0, -0.16], 1.14),
        ...each(3, (i) =>
          put(arcade([0xff8f9c, 0x5fc8c0, 0xffd05c][i] as Colour, [0.17, 0.2, 0.16][i] as number), [
            -0.35 + 0.125 * i,
            0,
            0.045,
          ]),
        ),
        ...each(2, (i) =>
          put(arcade([0x7fa6ee, 0xffa36c][i] as Colour, [0.19, 0.16][i] as number), [0.27 + 0.125 * i, 0, 0.045]),
        ),
        ...put(old(0xff6f91), [-0.14, 0.005, 0.24]),
        ...put(old(0x3cc8cf), [0.12, 0.005, 0.2]),
      ],
      [0, 0, 0],
      1,
      TURN,
    ),
    ...trees(
      ["palm"],
      [0.07, 0.07, 0.24],
      [0.17, 0.12, 0.2],
      [-0.43, -0.07, 0.24],
      [0.45, 0.13, 0.18],
      [0.35, -0.31, 0.22],
    ),
    ...trees(["boat"], [-0.05, 0.43, 0.11]),
  ];
};
