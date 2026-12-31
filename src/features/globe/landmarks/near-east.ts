import {
  around,
  ball,
  bar,
  block,
  type Colour,
  each,
  faceted,
  flat,
  gateway,
  type Mesh,
  put,
  sheet,
  turned,
} from "../kit";
import type { Vector } from "../sphere";
import {
  building,
  camel,
  DARK,
  dome,
  GOLD,
  ground,
  patch,
  rock,
  row,
  SAND,
  strip,
  TURN,
  toned,
  tower,
  trees,
  WHITE,
} from "./parts";
import { arches } from "./town-parts";

// ---- Jerusalem

export const jerusalem = (): Mesh => {
  const stone = 0xf0d9ae;
  const crenels = (count: number, from: Vector, to: Vector): Mesh =>
    row(count, from, to, () => block(stone, [0.018, 0.018, 0.018]));
  const goldenDome = (): Mesh => [
    ...block(toned(stone, 0.94), [0.42, 0.03, 0.36], { top: 0xf6e6c4 }),
    ...put(
      [
        ...faceted(
          0xf4e6c8,
          8,
          [0.135, 0],
          [0.135, 0.032, 0x2f8fb8],
          [0.1352, 0.0321, 0x2f8fb8],
          [0.1352, 0.085, WHITE],
          [0.139, 0.087, WHITE],
          [0.139, 0.095, 0xe4dcc8],
          [0, 0.12],
        ),
        ...each(8, (i) =>
          put(
            [
              ...arches(5, 0.1, 0.036, 0.044, 0.1262, i % 2 ? 0xf4e6c8 : 0xffd98a, 0.5),
              ...arches(1, 0.05, 0, 0.05, 0.127, DARK, 0.6),
            ],
            [0, 0, 0],
            1,
            (i / 8) * 2 * Math.PI,
          ),
        ),
        ...put(
          turned(0x2f7fb0, 16, [0.072, 0], [0.072, 0.045, GOLD], [0.076, 0.047, GOLD], [0.076, 0.052]),
          [0, 0.1, 0],
        ),
        ...put(
          turned(GOLD, 16, [0.074, 0], [0.077, 0.02], [0.071, 0.05], [0.052, 0.08], [0.026, 0.1], [0, 0.108]),
          [0, 0.15, 0],
        ),
        ...put(turned(GOLD, 6, [0.006, 0], [0.01, 0.012], [0.003, 0.022], [0, 0.055]), [0, 0.255, 0]),
      ],
      [0, 0.03, 0],
      1.12,
    ),
  ];
  const home = (i: number): Mesh => {
    const [wide, high] = [0.1 + 0.02 * (i % 2), 0.08 + 0.022 * (i % 3)];
    return [
      ...building(i % 2 ? 0xf6e4c0 : stone, [wide, high, 0.1], { across: 2, up: 2, share: 0.32, colour: 0x7f6a58 }),
      ...(i % 3 === 1 ? put(dome(0xf6e9cf, 0.036, { drum: 0.2, wall: stone, tip: 0 }), [0, high, 0]) : []),
      ...(i % 3 === 2 ? put(block(0xd9714a, [wide * 1.04, 0.008, 0.104]), [0, high, 0]) : []),
    ];
  };
  return [
    ...ground(0xc6cf72, 0xc49a62),
    ...put(rock(0xb9c46a, 12, 4, [0.22, 0], [0.15, 0.09, 0xc6cf72], [0, 0.15]), [0.2, 0, -0.3], [1, 1, 0.55]),
    ...put(
      [
        ...put(goldenDome(), [0.13, 0.06, -0.09], 1.04),
        ...put(block(toned(stone, 0.9), [0.46, 0.06, 0.4], { top: 0xf6e6c4 }), [0.13, 0, -0.09]),
        ...each(9, (i) =>
          put(home(i), [
            [-0.38, -0.27, -0.16, -0.33, -0.2, -0.24, -0.38, -0.09, -0.27][i] as number,
            0,
            [-0.02, -0.05, -0.03, -0.15, -0.16, -0.27, 0.09, 0.09, 0.07][i] as number,
          ]),
        ),
        // Another dome, of grey lead, with a bell tower beside it
        ...put(
          [
            ...building(stone, [0.13, 0.13, 0.12], { across: 2, up: 2, share: 0.3, colour: DARK }),
            ...put(dome(0x8794ad, 0.056, { drum: 0.4, wall: stone, tip: 0.7 }), [0.01, 0.13, -0.01]),
            ...put(tower(stone, [0.024, 0], [0.024, 0.2, toned(stone, 0.86)], [0, 0.24]), [-0.05, 0, 0.05]),
          ],
          [-0.12, 0, -0.32],
          1.1,
        ),
        // The old wall and one of its gates
        ...put(block(stone, [0.83, 0.095, 0.035]), [0, 0, 0.235]),
        ...crenels(19, [-0.4, 0.095, 0.243], [0.4, 0.095, 0.243]),
        ...put(
          [
            ...gateway(toned(stone, 1.03), [0.15, 0.15, 0.06], { wide: 0.05, high: 0.085, pointed: true }),
            ...crenels(4, [-0.062, 0.15, 0.02], [0.062, 0.15, 0.02]),
          ],
          [-0.03, 0, 0.245],
        ),
        ...[-0.4, 0.36].flatMap((x) =>
          put(
            [
              ...block(toned(stone, 1.03), [0.09, 0.14, 0.07]),
              ...crenels(3, [-0.034, 0.14, 0.024], [0.034, 0.14, 0.024]),
            ],
            [x, 0, 0.23],
          ),
        ),
      ],
      [0, 0, 0],
      1,
      TURN,
    ),
    ...trees(
      ["cypress", "olive", "olive"],
      [-0.43, 0.2, 0.15],
      [-0.3, 0.33, 0.13],
      [0.16, 0.41, 0.12],
      [0.31, 0.33, 0.15],
      [-0.12, 0.42, 0.12],
      [0.45, -0.05, 0.17],
    ),
  ];
};

// ---- Göreme

export const goreme = (): Mesh => {
  const tuff = 0xf1d3a4;
  /** A cone of soft rock under a hat of hard one. People have dug their homes into it. */
  const chimney = (radius: number, high: number, seed: number, isHome = true): Mesh => [
    ...rock(
      tuff,
      9,
      seed,
      [radius, 0, 0xe6bd88],
      [0.78 * radius, 0.34 * high, tuff],
      [0.5 * radius, 0.66 * high, 0xf8e2bd],
      [0.27 * radius, 0.86 * high, 0x9a7a66],
      [0.42 * radius, 0.89 * high, 0x8a6a58],
      [0.3 * radius, 0.99 * high],
      [0, 1.05 * high],
    ),
    ...(isHome
      ? [
          ...arches(1, 0.05, 0, 0.055, 0.98 * radius, 0x6b4a3c, 0.7),
          ...put(arches(2, 0.06, 0.3 * high, 0.035, 0.84 * radius, 0x6b4a3c, 0.4), [0, 0, 0]),
          ...put(arches(1, 0.04, 0.5 * high, 0.032, 0.72 * radius, 0x6b4a3c, 0.5), [0, 0, 0], 1, 0.5),
        ]
      : []),
  ];
  const balloon = (colours: Colour[]): Mesh => {
    const sides = 12;
    const outline = [
      [0.024, 0],
      [0.062, 0.05],
      [0.092, 0.105],
      [0.094, 0.15],
      [0.072, 0.2],
      [0.035, 0.226],
      [0, 0.232],
    ] as const;
    return [
      ...each(sides, (i) =>
        each(6, (n) => {
          const [[low, y], [high, y2]] = [
            outline[n] as readonly [number, number],
            outline[n + 1] as readonly [number, number],
          ];
          const own = colours[n === 2 && colours.length > 2 ? 2 : i % 2] as Colour;
          return flat(
            own,
            around(i, sides, low, y),
            around(i + 1, sides, low, y),
            ...(high ? [around(i + 1, sides, high, y2)] : []),
            around(i, sides, high, y2),
          );
        }),
      ),
      ...each(4, (i) => bar(0x8b6a4c, around(i, 4, 0.022, 0.004), around(i, 4, 0.014, -0.036), 0.0035)),
      ...put(block(0x9a6a48, [0.03, 0.022, 0.03], { top: 0x5f3c2c }), [0, -0.058, 0]),
      ...put(turned(-0xffa03c, 5, [0.006, 0], [0, 0.016]), [0, -0.018, 0]),
    ];
  };
  return [
    ...ground(0xeed29a, 0xc99a68),
    ...patch(0xb9cc6c, [-0.18, 0.28], [0.22, 0.13]),
    ...put(
      rock(0xe9b98c, 12, 3, [0.27, 0, 0xf4d9b0], [0.24, 0.08, 0xe9b98c], [0.2, 0.15, 0xf7e4c4], [0, 0.17]),
      [0.05, 0, -0.29],
      [1.2, 1, 0.5],
    ),
    ...put(chimney(0.115, 0.42, 3), [-0.21, 0, -0.1]),
    ...put(chimney(0.1, 0.34, 8), [-0.03, 0, -0.03]),
    ...put(chimney(0.12, 0.37, 12), [0.16, 0, -0.08]),
    ...put(chimney(0.075, 0.25, 21, false), [-0.36, 0, 0.0]),
    ...put(chimney(0.08, 0.27, 25, false), [0.33, 0, 0.01]),
    ...put(chimney(0.07, 0.2, 33), [0.09, 0, 0.15]),
    ...[
      ...put(balloon([0xe8443a, 0xffd35c]), [-0.3, 0.52, -0.06], 1.2),
      ...put(balloon([0x2f7fe0, WHITE, 0xffc53d]), [0.09, 0.6, -0.12], 1.35),
      ...put(balloon([0xff9f3c, 0xf6709a]), [0.36, 0.42, -0.1], 1.02),
    ],
    ...put(camel(), [0.27, 0, 0.27], 0.95, -0.2),
    ...trees(
      ["poplar", "shrub", "bush"],
      [-0.35, 0.22, 0.16],
      [-0.12, 0.36, 0.12],
      [0.41, 0.17, 0.13],
      [-0.24, 0.32, 0.17],
      [0.05, 0.42, 0.1],
    ),
  ];
};

// ---- Luxor

export const luxor = (): Mesh => {
  const stone = 0xeec385;
  /** Two broad towers with a gate between them. */
  const pylon = (): Mesh => [
    ...[-1, 1].flatMap((side) =>
      put(
        [
          ...block(stone, [0.21, 0.27, 0.08], { narrow: 0.84 }),
          ...put(block(0xf8dca4, [0.2, 0.016, 0.085]), [0, 0.27, 0]),
          ...each(3, (i) =>
            put(block(i % 2 ? 0x3f8fb8 : 0xd9663c, [0.05, 0.007, 0.003]), [
              -0.02 * side,
              0.2 - 0.05 * i,
              0.037 - 0.0012 * (3 - i),
            ]),
          ),
          // Pharaohs, cut into the wall
          ...put(
            [
              ...flat(toned(stone, 0.74), [-0.02, 0, 0], [0.02, 0, 0], [0.012, 0.075, 0], [-0.012, 0.075, 0]),
              ...flat(toned(stone, 0.74), [-0.01, 0.08, 0], [0.01, 0.08, 0], [0.006, 0.11, 0], [-0.006, 0.11, 0]),
            ],
            [0.035 * side, 0.05, 0.0395],
          ),
        ],
        [0.145 * side, 0, 0],
      ),
    ),
    ...put(gateway(toned(stone, 0.95), [0.1, 0.18, 0.07], { wide: 0.05, high: 0.14 }), [0, 0, 0]),
    ...put(block(0xf8dca4, [0.11, 0.014, 0.08]), [0, 0.18, 0]),
    // Flags on their masts
    ...[-0.2, -0.09, 0.09, 0.2].flatMap((x, i) => [
      ...bar(0x9a6a48, [x, 0, 0.055], [x, 0.36, 0.055], 0.007),
      ...sheet(
        [0xe8443a, 0x2f7fe0, 0xffc53d, 0x3fae5a][i] as Colour,
        [x, 0.36, 0.055],
        [x, 0.32, 0.055],
        [x + 0.05, 0.332, 0.055],
      ),
    ]),
  ];
  const seated = (): Mesh => {
    const granite = 0xc79a6c;
    return [
      ...block(granite, [0.056, 0.05, 0.06]),
      ...put(block(granite, [0.045, 0.06, 0.028]), [0, 0.05, -0.012]),
      ...put(block(granite, [0.045, 0.014, 0.05]), [0, 0.05, 0.006]),
      ...put(ball(granite, 6), [0, 0.125, -0.008], [0.014, 0.017, 0.014]),
      ...put(tower(0x3f8fb8, [0.02, 0], [0.013, 0.02], [0.007, 0.05], [0, 0.056]), [0, 0.126, -0.012]),
    ];
  };
  return [
    ...ground(SAND, 0xcf9a55),
    ...strip(0x3fa9d0, 0.2, 0.43, TURN, 0.006),
    ...strip(0x93d6ea, 0.012, 0.4, TURN, 0.009),
    ...strip(0x9bd05c, 0.045, 0.305, TURN, 0.004),
    ...strip(0xf3dcae, 0.11, 0, TURN + Math.PI / 2, 0.005),
    ...put(
      [
        // The hall of columns behind the gate
        ...each(3, (line) =>
          row(5, [-0.22, 0, -0.2 - 0.095 * line], [0.22, 0, -0.2 - 0.095 * line], (i) =>
            i === 2
              ? []
              : turned(
                  stone,
                  9,
                  [0.024, 0],
                  [0.022, 0.17, 0x5fb09a],
                  [0.036, 0.2, 0xf8dca4],
                  [0.036, 0.206],
                  [0, 0.2061],
                ),
          ),
        ),
        ...each(2, (line) =>
          [-1, 1].flatMap((side) =>
            put(block(0xf0cc92, [0.16, 0.022, 0.035]), [0.165 * side, 0.206, -0.2 - 0.095 * line]),
          ),
        ),
        ...put(pylon(), [0, 0, -0.08], 1.22),
        ...[-1, 1].flatMap((side) => put(seated(), [0.105 * side, 0, 0.04], 1.05)),
        // The obelisk, whose sister stands in Paris
        ...put(tower(0xe0a878, [0.022, 0], [0.016, 0.38, GOLD], [0, 0.42]), [-0.21, 0, 0.09]),
        ...put(tower(0xc98f60, [0.03, 0], [0.03, 0.018], [0, 0.0181]), [-0.21, 0, 0.09]),
        // Two rows of sphinxes
        ...each(3, (i) =>
          [-1, 1].flatMap((side) =>
            put(
              [
                ...block(0xd9ae78, [0.03, 0.014, 0.05]),
                ...put(block(0xe6bb84, [0.022, 0.018, 0.042]), [0, 0.014, -0.002]),
                ...put(ball(0xe6bb84, 6), [0, 0.042, 0.016], [0.011, 0.013, 0.011]),
              ],
              [0.075 * side, 0, 0.12 + 0.062 * i],
            ),
          ),
        ),
      ],
      [0, 0, 0],
      1,
      TURN,
    ),
    // A felucca on the Nile
    ...put(
      [
        ...flat(0x8b5a3c, [-0.05, 0, 0.012], [0.05, 0, 0.012], [0.075, 0.022, 0.018], [-0.07, 0.022, 0.018]),
        ...sheet(0xe6c79a, [-0.07, 0.02, 0.018], [0.075, 0.02, 0.018], [0.075, 0.02, -0.018], [-0.07, 0.02, -0.018]),
        ...bar(0x8b5a3c, [0.02, 0.02, 0], [0.02, 0.1, 0], 0.006),
        ...sheet(WHITE, [0.06, 0.028, 0.004], [-0.05, 0.04, 0.004], [-0.03, 0.2, 0.004]),
      ],
      [0.02, 0.006, 0.41],
      1.2,
    ),
    ...trees(
      ["datePalm"],
      [-0.43, 0.13, 0.22],
      [-0.33, 0.21, 0.17],
      [0.4, 0.02, 0.22],
      [0.44, 0.13, 0.18],
      [0.3, 0.25, 0.15],
    ),
  ];
};
