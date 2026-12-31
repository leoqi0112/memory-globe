import { ball, bar, block, type Colour, each, flat, gable, type Mesh, put, sheet, turned } from "../kit";
import { DARK, GRASS, ground, rock, strip, TURN, toned, trees, WHITE } from "./parts";

// ---- Rio de Janeiro

/** Christ the Redeemer, with his arms wide open. */
const redeemer = (): Mesh => {
  const stone = 0xf6f7fb;
  return [
    ...put(block(0xdfe3ec, [0.05, 0.035, 0.05]), [0, 0, 0]),
    ...put(turned(stone, 9, [0.03, 0], [0.026, 0.05], [0.022, 0.11], [0.027, 0.15], [0.01, 0.165]), [0, 0.035, 0]),
    ...each(3, (i) => bar(0xd5dcea, [-0.014 + 0.014 * i, 0.04, 0.028], [-0.01 + 0.01 * i, 0.14, 0.022], 0.005)),
    // The sleeves hang down from the arms.
    ...[-1, 1].flatMap((side) => [
      ...bar(stone, [0.01 * side, 0.176, 0], [0.12 * side, 0.176, 0], 0.017),
      ...sheet(
        stone,
        [0.02 * side, 0.176, 0.004],
        [0.098 * side, 0.176, 0.004],
        [0.094 * side, 0.146, 0.004],
        [0.026 * side, 0.12, 0.004],
      ),
      ...put(ball(stone, 5), [0.124 * side, 0.176, 0], [0.012, 0.007, 0.006]),
    ]),
    ...put(ball(stone, 7), [0, 0.215, 0.003], [0.015, 0.02, 0.016]),
  ];
};

export const rio = (): Mesh => {
  const [granite, forest] = [0x9a8f9c, 0x4fa84c];
  return [
    ...ground(GRASS),
    ...strip(0xffecb8, 0.13, 0.26, TURN, 0.004),
    ...strip(0x35c0ea, 0.26, 0.42, TURN, 0.007),
    ...strip(WHITE, 0.013, 0.292, TURN, 0.009),
    ...strip(0x8adcf6, 0.016, 0.35, TURN, 0.009),
    // Corcovado
    ...put(
      rock(
        forest,
        10,
        7,
        [0.27, 0, 0x5cb653],
        [0.2, 0.17, forest],
        [0.12, 0.33, granite],
        [0.045, 0.46],
        [0.03, 0.475],
      ),
      [-0.19, 0, -0.16],
      [1, 1, 0.86],
    ),
    ...put(redeemer(), [-0.19, 0.465, -0.155], 1.3, -0.12),
    // The Sugarloaf, and the way up to it
    ...put(
      rock(
        granite,
        11,
        4,
        [0.125, 0, 0x5cb653],
        [0.13, 0.05, granite],
        [0.115, 0.17],
        [0.075, 0.27, 0xaaa0ac],
        [0, 0.31],
      ),
      [0.31, 0, -0.1],
      [1, 1, 0.9],
    ),
    ...put(rock(forest, 9, 11, [0.12, 0, granite], [0.1, 0.07, 0x5cb653], [0, 0.13]), [0.1, 0, -0.13], [1, 1, 0.8]),
    ...bar(DARK, [0.11, 0.135, -0.12], [0.3, 0.315, -0.1], 0.004),
    ...put(
      [...block(0xffc53d, [0.034, 0.022, 0.022]), ...bar(DARK, [0, 0.022, 0], [0, 0.036, 0], 0.004)],
      [0.2, 0.19, -0.11],
    ),
    // Houses at the foot of the mountain
    ...put(
      each(7, (i) =>
        put(
          block(
            [0xff8ab5, 0xffd23f, 0x3cc8cf, 0xff9150, 0x8fd453, 0xf6f0e2, 0xc6a2ee][i] as Colour,
            [0.056, 0.05 + 0.014 * (i % 3), 0.05],
            { top: 0xf1e3cd },
          ),
          [-0.2 + 0.06 * i, 0, 0.018 * (i % 2)],
        ),
      ),
      [-0.09, 0, 0.09],
      1,
      TURN,
    ),
    // The beach
    ...each(5, (i) =>
      put(
        [
          ...turned(WHITE, 5, [0.0035, 0], [0.0035, 0.045]),
          ...put(
            turned([0xff5f57, 0xffd23f, 0x2f7fe0, 0xff8fc0, 0x49c07a][i] as Colour, 7, [0.03, 0], [0, 0.017]),
            [0, 0.04, 0],
          ),
        ],
        [-0.24 + 0.115 * i, 0.004, 0.16 + 0.052 * i],
      ),
    ),
    ...trees(["palm"], [-0.43, 0.09, 0.19], [0.38, 0.19, 0.18], [0.46, 0.1, 0.15], [-0.37, 0.18, 0.14]),
    ...trees(["boat"], [-0.14, 0.41, 0.12]),
  ];
};

// ---- Machu Picchu

const llama = (): Mesh => {
  const wool = 0xfaf1df;
  return [
    ...put(ball(wool, 7), [0, 0.07, 0], [0.048, 0.028, 0.026]),
    ...[-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z) => put(block(toned(wool, 0.9), [0.012, 0.058, 0.012]), [0.028 * x, 0, 0.012 * z])),
    ),
    ...put(block(wool, [0.02, 0.075, 0.02], { narrow: 0.8 }), [0.044, 0.075, 0]),
    ...put(block(wool, [0.04, 0.02, 0.02]), [0.054, 0.14, 0]),
    ...[-1, 1].flatMap((z) => put(block(wool, [0.007, 0.024, 0.006]), [0.042, 0.158, 0.007 * z])),
    ...put(block(DARK, [0.004, 0.005, 0.022]), [0.06, 0.15, 0]),
    // A bright blanket
    ...put(block(0xe8443a, [0.04, 0.007, 0.056]), [-0.004, 0.094, 0]),
    ...put(block(0xffc53d, [0.012, 0.009, 0.058]), [-0.004, 0.094, 0]),
  ];
};

export const machuPicchu = (): Mesh => {
  const [stone, grass] = [0xcdbfa8, 0x8fd45c];
  const hut = (wide: number, high: number): Mesh => [
    ...[-1, 1].flatMap((side) =>
      put(
        [...block(stone, [0.018, high, 0.09]), ...put(gable(stone, stone, [0.018, 0.045, 0.09]), [0, high, 0])],
        [(side * wide) / 2, 0, 0],
      ),
    ),
    ...put(block(toned(stone, 0.94), [wide, high * 0.72, 0.016]), [0, 0, 0.037]),
    ...put(block(toned(stone, 0.9), [wide, high * 0.86, 0.016]), [0, 0, -0.037]),
    ...flat(DARK, [-0.014, 0, 0.0465], [0.014, 0, 0.0465], [0.011, high * 0.5, 0.0465], [-0.011, high * 0.5, 0.0465]),
  ];
  return [
    ...ground(0x6fc04f),
    ...put(
      rock(0x4f9a4f, 9, 4, [0.24, 0], [0.17, 0.2, 0x5fae55], [0.1, 0.42, 0x78886f], [0.05, 0.58], [0, 0.66]),
      [-0.13, 0, -0.26],
      [1, 1, 0.8],
    ),
    ...put(rock(0x5a8a78, 9, 13, [0.24, 0], [0.13, 0.2], [0, 0.4]), [0.24, 0, -0.3], [1, 1, 0.7]),
    // One terrace above the other
    ...each(5, (i) =>
      put(
        block(toned(stone, i % 2 ? 0.96 : 0.88), [0.78 - 0.1 * i, 0.046, 0.5 - 0.085 * i], {
          top: i % 2 ? 0x9bdc64 : grass,
        }),
        [0, 0.046 * i, -0.01 - 0.036 * i],
        1,
        -0.16,
      ),
    ),
    ...put(
      [
        ...[
          ...put(hut(0.1, 0.07), [-0.11, 0, 0.01]),
          ...put(hut(0.12, 0.08), [0.04, 0, -0.01]),
          ...put(hut(0.09, 0.065), [0.15, 0, 0.02]),
        ],
        ...put(block(stone, [0.06, 0.03, 0.05], { narrow: 0.7 }), [-0.03, 0, 0.055]),
      ],
      [0, 0.23, -0.17],
      1,
      -0.16,
    ),
    ...put(
      [...hut(0.12, 0.07), ...put(gable(0xd9a85c, stone, [0.15, 0.06, 0.12]), [0, 0.07, 0])],
      [-0.2, 0.092, 0.03],
      1,
      -0.16,
    ),
    ...put(
      [...hut(0.12, 0.07), ...put(gable(0xd9a85c, stone, [0.15, 0.06, 0.12]), [0, 0.07, 0])],
      [0.2, 0.092, 0.06],
      1,
      -0.16,
    ),
    ...put(llama(), [-0.02, 0.046, 0.19], 1.25, -0.3),
    // Clouds drift past the mountains.
    ...(
      [
        [-0.21, 0.33, -0.13, 0.07],
        [-0.15, 0.345, -0.12, 0.05],
        [0.21, 0.3, -0.17, 0.065],
        [0.27, 0.29, -0.17, 0.045],
      ] as const
    ).flatMap(([x, y, z, wide]) => put(ball(WHITE, 9), [x, y, z], [wide, 0.42 * wide, 0.5 * wide])),
    ...trees(["bush", "olive"], [-0.4, 0.2, 0.13], [0.38, 0.22, 0.14], [0.28, 0.33, 0.12], [-0.27, 0.34, 0.1]),
  ];
};

// ---- Easter Island

export const easterIsland = (): Mesh => {
  const moai = (tall: number, hat = false): Mesh => {
    const stone = 0x9b948d;
    const [face, dark] = [toned(stone, 1.08), 0x5a5560];
    const z = 0.052;
    return put(
      [
        ...block(stone, [0.15, 0.17, 0.1], { narrow: 0.86 }),
        ...put(block(face, [0.112, 0.19, 0.098], { narrow: 0.88 }), [0, 0.16, 0.006]),
        // The brow, the long nose, the mouth and the ears
        ...put(block(stone, [0.104, 0.02, 0.022]), [0, 0.292, z]),
        ...put(block(face, [0.024, 0.085, 0.032], { narrow: 0.7 }), [0, 0.215, z]),
        ...[-1, 1].flatMap((side) => [
          ...put(block(dark, [0.03, 0.018, 0.006]), [0.028 * side, 0.272, z]),
          ...put(block(stone, [0.014, 0.085, 0.03]), [0.058 * side, 0.215, 0.002]),
        ]),
        ...put(block(dark, [0.05, 0.007, 0.012]), [0, 0.196, z]),
        ...put(block(toned(stone, 0.86), [0.016, 0.13, 0.05]), [0.068, 0.02, 0.028]),
        ...put(block(toned(stone, 0.86), [0.016, 0.13, 0.05]), [-0.068, 0.02, 0.028]),
        ...(hat
          ? put(
              turned(0xb8604a, 10, [0.06, 0], [0.064, 0.02], [0.06, 0.05], [0.03, 0.055], [0.028, 0.07], [0, 0.0701]),
              [0, 0.348, 0],
            )
          : []),
      ],
      [0, 0, 0],
      [tall, tall, tall],
    );
  };
  return [
    ...ground(0xa5d45c),
    ...strip(0x2fb4e6, 0.22, -0.42, TURN, 0.006),
    ...strip(WHITE, 0.012, -0.31, TURN, 0.008),
    ...put(rock(0x8fbf55, 10, 3, [0.18, 0], [0.12, 0.09, 0xa3cf62], [0, 0.13]), [0.32, 0, -0.17], [1, 1, 0.7]),
    ...put(
      [
        ...block(0xa89c90, [0.76, 0.05, 0.2], { top: 0xc2b6a6 }),
        ...each(9, (i) => put(block(i % 2 ? 0x988c82 : 0xb5a99b, [0.074, 0.03, 0.03]), [(i - 4) * 0.082, 0, 0.105])),
        ...[
          ...put(moai(1.08, true), [-0.24, 0.05, 0], 1, 0.06),
          ...put(moai(1.3), [0, 0.05, 0], 1, -0.03),
          ...put(moai(0.98), [0.24, 0.05, 0.0], 1, 0.05),
        ],
      ],
      [0, 0, 0],
      1,
      -0.36,
    ),
    ...trees(["palm"], [0.4, 0.02, 0.17]),
    ...trees(["stones", "shrub"], [-0.24, 0.32, 0.13], [0.18, 0.36, 0.12], [0.37, 0.2, 0.1], [-0.38, 0.2, 0.1]),
  ];
};
