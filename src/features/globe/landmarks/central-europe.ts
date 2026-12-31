import { ball, bar, block, type Colour, dice, each, flat, gable, gateway, type Mesh, put, turned } from "../kit";
import type { Vector } from "../sphere";
import {
  building,
  DARK,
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
import { arches, clock, house } from "./town-parts";

const SANDSTONE = 0xe9cf9f;
const OLD_ROOFS = [0xc9604a, 0xb5523f, 0xd2694a];
const FACADES = [0xf9d98a, 0xf6b99a, 0xf4ead2, 0xbfdcc0, 0xf0c9d0];

const oldHouse = (i: number, wide = 0.115, high = 0.13): Mesh =>
  house(FACADES[i % 5] as Colour, OLD_ROOFS[i % 3] as Colour, [wide, high + 0.018 * (i % 3), 0.11], {
    rise: 0.9,
    isTurned: i % 2 === 0,
    door: 0x7a4f3a,
  });

// ---- Prague

export const prague = (): Mesh => {
  const soot = 0x8d7f78;
  /** Every spire has four small ones at its corners, and four more half way up. */
  const spire = (): Mesh => [
    ...tower(
      0xd9c39c,
      [0.05, 0],
      [0.048, 0.3, 0x4a5170],
      [0.055, 0.302, 0x4a5170],
      [0.02, 0.42],
      [0.007, 0.5],
      [0, 0.6],
    ),
    ...twoSides([...arches(1, 0.05, 0.2, 0.08, 0.0495, DARK, 0.6), ...arches(1, 0.05, 0.07, 0.08, 0.05, DARK, 0.5)]),
    ...[-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z) =>
        put(turned(0x4a5170, 5, [0.013, 0], [0.012, 0.03], [0, 0.11]), [0.047 * x, 0.295, 0.047 * z]),
      ),
    ),
    ...[-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z) => put(turned(0x4a5170, 5, [0.008, 0], [0, 0.07]), [0.026 * x, 0.39, 0.026 * z])),
    ),
    ...put(ball(GOLD, 6), [0, 0.6, 0], 0.01),
  ];
  const bridge = (): Mesh => [
    ...each(5, (i) => put(gateway(soot, [0.15, 0.085, 0.09], { wide: 0.1, high: 0.062 }), [-0.3 + 0.15 * i, 0, 0])),
    ...put(block(toned(soot, 1.2), [0.77, 0.014, 0.014]), [0, 0.085, 0.04]),
    ...put(block(toned(soot, 1.2), [0.77, 0.014, 0.014]), [0, 0.085, -0.04]),
    ...put(block(0xcfc2b2, [0.77, 0.003, 0.07]), [0, 0.084, 0]),
    // The saints along both sides
    ...each(6, (i) =>
      put(
        [
          ...turned(toned(soot, 0.8), 5, [0.011, 0], [0.008, 0.028], [0, 0.03]),
          ...put(ball(toned(soot, 0.8), 5), [0, 0.034, 0], 0.007),
        ],
        [-0.3 + 0.12 * i, 0.097, 0.04],
      ),
    ),
  ];
  return [
    ...ground(GRASS),
    ...strip(0x4aa3d4, 0.36, 0.33, TURN, 0.006),
    ...strip(0x92cdee, 0.013, 0.4, TURN, 0.009),
    ...strip(0xe8dcc6, 0.07, 0.115),
    ...put(
      [
        ...[-0.055, 0.075].flatMap((x) => put(spire(), [x, 0, -0.18])),
        ...put(
          [
            ...block(0xd9c39c, [0.1, 0.24, 0.09]),
            ...put(gable(0x9a5a4a, 0xd9c39c, [0.1, 0.09, 0.09]), [0, 0.24, 0], 1, Math.PI / 2),
            ...arches(1, 0.06, 0.03, 0.17, 0.0465, DARK, 0.7),
            ...put(ball(GOLD, 6), [0, 0.265, 0.045], [0.014, 0.014, 0.004]),
          ],
          [0.01, 0, -0.17],
        ),
        ...each(4, (i) =>
          put(oldHouse(i), [[-0.4, -0.27, -0.21, 0.2][i] as number, 0, [-0.08, -0.05, -0.27, -0.23][i] as number]),
        ),
        ...each(3, (i) => put(oldHouse(i + 1), [0.16 + 0.125 * i, 0, -0.03 - 0.02 * i])),
        // The town hall with the clock that shows the way of the sun and the moon
        ...put(
          [
            ...tower(0xe6d2a8, [0.036, 0], [0.036, 0.25, 0x5f6a86], [0.041, 0.254, 0x5f6a86], [0.012, 0.34], [0, 0.38]),
            ...clock(0.026, 0.14, 0.0365),
            ...clock(0.017, 0.215, 0.0365),
          ],
          [-0.11, 0, -0.02],
        ),
        ...put(bridge(), [0.04, 0, 0.23]),
        // The tower at its end
        ...put(
          [
            ...gateway(0x9a8a7c, [0.105, 0.2, 0.1], { wide: 0.05, high: 0.09, pointed: true }),
            ...put(tower(0x4a5170, [0.058, 0], [0.028, 0.1], [0, 0.13]), [0, 0.2, 0]),
            ...[-1, 1].flatMap((x) =>
              [-1, 1].flatMap((z) => put(turned(0x4a5170, 5, [0.012, 0], [0, 0.07]), [0.047 * x, 0.2, 0.045 * z])),
            ),
            ...arches(2, 0.09, 0.115, 0.06, 0.0515, 0xe9cf9f, 0.5),
          ],
          [-0.37, 0, 0.23],
          [1, 1.15, 1],
        ),
      ],
      [0, 0, 0],
      1,
      TURN,
    ),
    ...trees(["elm", "oak"], [0.44, 0.08, 0.15], [-0.45, -0.06, 0.15]),
    ...trees(["blueBoat"], [0.06, 0.42, 0.09]),
  ];
};

// ---- Vienna

export const vienna = (): Mesh => {
  const tiles = [0xffd35c, 0x3f9a78, 0x3b4a78, WHITE];
  const stephansdom = (): Mesh => {
    const [wide, high, deep] = [0.17, 0.15, 0.34];
    const slope = (z: number, up: number): Vector => [(wide / 2 + 0.008) * (1 - up), high + 0.19 * up, z];
    return [
      ...block(SANDSTONE, [wide, high, deep]),
      ...put(arches(6, 0.32, 0.03, 0.1, wide / 2 + 0.002), [0, 0, 0], 1, Math.PI / 2),
      ...put(gable(0x3b4a78, SANDSTONE, [deep, 0.19, wide]), [0, high, 0], 1, Math.PI / 2),
      // Bright tiles in a zigzag on the steep roof
      ...each(8, (i) =>
        each(4, (n) => {
          const [z, step] = [deep / 2 - (deep * i) / 8, deep / 16];
          const [low, up] = [0.06 + 0.2 * n, 0.2 + 0.2 * n];
          return flat(
            tiles[n] as Colour,
            slope(z, low),
            slope(z - step, up),
            slope(z - step, up + 0.07),
            slope(z, low + 0.07),
          ).concat(
            flat(
              tiles[n] as Colour,
              slope(z - step, up),
              slope(z - 2 * step, low),
              slope(z - 2 * step, low + 0.07),
              slope(z - step, up + 0.07),
            ),
          );
        }),
      ),
      ...arches(1, 0.09, 0, 0.1, deep / 2 + 0.002, 0x7a5a48, 0.8),
      ...put(ball(0x7fb4dc, 8), [0, 0.16, deep / 2], [0.03, 0.03, 0.004]),
      ...[-1, 1].flatMap((side) =>
        put(tower(SANDSTONE, [0.021, 0], [0.02, 0.2, toned(SANDSTONE, 0.86)], [0, 0.31]), [0.075 * side, 0, deep / 2]),
      ),
      // The great tower at its side
      ...put(
        [
          ...tower(
            SANDSTONE,
            [0.05, 0],
            [0.046, 0.2],
            [0.036, 0.21],
            [0.034, 0.32, toned(SANDSTONE, 0.9)],
            [0.022, 0.33, toned(SANDSTONE, 0.9)],
            [0.006, 0.55],
            [0, 0.6],
          ),
          ...twoSides([
            ...arches(1, 0.05, 0.05, 0.12, 0.049, DARK, 0.5),
            ...arches(1, 0.045, 0.225, 0.08, 0.037, DARK, 0.5),
          ]),
          ...[-1, 1].flatMap((x) =>
            [-1, 1].flatMap((z) => [
              ...put(turned(SANDSTONE, 4, [0.011, 0], [0, 0.09]), [0.042 * x, 0.2, 0.042 * z]),
              ...put(turned(SANDSTONE, 4, [0.008, 0], [0, 0.07]), [0.03 * x, 0.32, 0.03 * z]),
            ]),
          ),
          ...put(ball(GOLD, 6), [0, 0.6, 0], 0.011),
        ],
        [0.12, 0, -0.03],
      ),
    ];
  };
  return [
    ...ground(GRASS),
    ...strip(0xe8dcc6, 0.12, 0.27),
    ...put(wheel(0.215, 0x7a86a4, [0xe0483a]), [-0.25, 0, -0.17], 1, -0.25),
    ...put(stephansdom(), [0.12, 0, -0.09], 1.08, -0.62),
    ...put(
      [
        ...each(2, (i) => put(oldHouse(2 * i), [0.32, 0, 0.12 - 0.3 * i])),
        // The yellow palace
        ...put(
          [
            ...building(0xffd97a, [0.3, 0.1, 0.09], { across: 9, up: 2, share: 0.5, top: 0xe9e2d2 }),
            ...put(block(WHITE, [0.31, 0.01, 0.1]), [0, 0.1, 0]),
            ...put(
              [
                ...building(0xffd97a, [0.09, 0.14, 0.02], { across: 3, up: 2, share: 0.55 }),
                ...put(gable(0xc9604a, WHITE, [0.03, 0.03, 0.095]), [0, 0.14, 0], 1, Math.PI / 2),
              ],
              [0, 0, 0.05],
            ),
          ],
          [-0.18, 0, 0.11],
        ),
        // A carriage
        ...put(
          [
            ...block(0x2f3650, [0.05, 0.03, 0.035]),
            ...put(ball(0x8b5a3c, 6), [0.07, 0.026, 0], [0.026, 0.012, 0.01]),
            ...bar(0x8b5a3c, [0.09, 0.028, 0], [0.104, 0.052, 0], 0.011),
            ...row(2, [0.055, 0, 0.006], [0.085, 0, 0.006], () => block(0x8b5a3c, [0.006, 0.02, 0.006])),
            ...row(2, [-0.018, 0.008, 0.02], [0.018, 0.008, 0.02], () =>
              put(ball(GOLD, 7), [0, 0, 0], [0.011, 0.011, 0.003]),
            ),
          ],
          [-0.05, 0.005, 0.27],
          1.15,
        ),
      ],
      [0, 0, 0],
      1,
      TURN,
    ),
    ...trees(
      ["elm", "poplar", "oak"],
      [-0.42, 0.12, 0.16],
      [-0.2, 0.36, 0.15],
      [0.06, 0.42, 0.14],
      [0.27, 0.36, 0.15],
      [0.44, 0.06, 0.15],
    ),
  ];
};

// ---- Budapest

export const budapest = (): Mesh => {
  const [stone, roof] = [0xfdf6e6, 0xb5564a];
  const pinnacle = (high: number): Mesh =>
    turned(stone, 5, [0.009, 0], [0.008, 0.6 * high, toned(stone, 0.84)], [0, high]);
  const parliament = (): Mesh => [
    ...block(toned(stone, 0.9), [0.8, 0.03, 0.2]),
    ...put(
      [
        ...[-1, 1].flatMap((side) =>
          put(
            [
              ...block(stone, [0.27, 0.1, 0.13]),
              ...arches(8, 0.26, 0.01, 0.045, 0.0655, 0x7f9cc4, 0.55),
              ...arches(8, 0.26, 0.058, 0.036, 0.0655, 0x7f9cc4, 0.5),
              ...put(gable(roof, stone, [0.27, 0.07, 0.15]), [0, 0.1, 0]),
              ...row(6, [-0.12, 0.1, 0.065], [0.12, 0.1, 0.065], () => pinnacle(0.05)),
              // The corner towers
              ...put(
                [
                  ...tower(stone, [0.036, 0], [0.035, 0.15, roof], [0.039, 0.152, roof], [0.014, 0.23], [0, 0.27]),
                  ...twoSides(arches(2, 0.06, 0.02, 0.1, 0.0365, 0x7f9cc4, 0.5)),
                  ...[-1, 1].flatMap((x) => put(pinnacle(0.07), [0.032 * x, 0.145, 0.032])),
                ],
                [0.15 * side, 0, 0.01],
              ),
            ],
            [0.215 * side, 0, 0],
          ),
        ),
        ...put(
          [...block(stone, [0.17, 0.12, 0.17]), ...arches(4, 0.16, 0.012, 0.09, 0.0855, 0x7f9cc4, 0.55)],
          [0, 0, 0.01],
        ),
        ...put(
          turned(
            stone,
            16,
            [0.085, 0],
            [0.085, 0.09, toned(stone, 0.9)],
            [0.092, 0.093, toned(stone, 0.9)],
            [0.092, 0.102],
          ),
          [0, 0.1, 0],
        ),
        ...each(16, (i) =>
          put(
            [...arches(1, 0.022, 0.12, 0.06, 0.0855, 0x7f9cc4, 0.8), ...put(pinnacle(0.055), [0, 0.2, 0.086])],
            [0, 0, 0],
            1,
            (i / 8) * Math.PI,
          ),
        ),
        ...put(
          turned(
            roof,
            16,
            [0.078, 0],
            [0.07, 0.05],
            [0.046, 0.095],
            [0.016, 0.12, stone],
            [0.012, 0.16, toned(stone, 0.86)],
            [0, 0.25],
          ),
          [0, 0.2, 0],
        ),
        ...each(8, (i) =>
          put(bar(0xf0d9a0, [0, 0.2, 0.079], [0, 0.297, 0.045], 0.006), [0, 0, 0], 1, (i / 4) * Math.PI),
        ),
        ...[-1, 1].flatMap((side) =>
          put(
            [
              ...tower(stone, [0.026, 0], [0.025, 0.2, toned(stone, 0.86)], [0, 0.31]),
              ...arches(1, 0.03, 0.1, 0.07, 0.0265, 0x7f9cc4, 0.6),
            ],
            [0.085 * side, 0, 0.09],
          ),
        ),
      ],
      [0, 0.03, -0.01],
    ),
  ];
  return [
    ...ground(GRASS),
    ...strip(0x4aa3d4, 0.34, 0.33, TURN, 0.006),
    ...strip(0x92cdee, 0.013, 0.27, TURN, 0.009),
    ...strip(0xe8dcc6, 0.035, 0.145),
    ...put(parliament(), [0.0, 0, -0.02], [1.08, 1.12, 1.08], TURN),
    ...put(
      [...each(5, (i) => put(oldHouse(i, 0.12, 0.16), [-0.24 + 0.125 * i, 0, 0]))],
      [0.02, 0, -0.28],
      [1, 1.15, 1],
      TURN,
    ),
    ...put(
      [
        ...block(0xffc53d, [0.17, 0.05, 0.036], { top: WHITE }),
        ...windows({ across: 7, up: 1, share: 0.66, colour: 0xdff1fa }, [-0.08, 0.018], [0.16, 0.024], 0.0195),
      ],
      [-0.02, 0.006, 0.145],
      0.9,
      TURN,
    ),
    ...put(
      [
        ...block(0x3b5a8c, [0.2, 0.022, 0.05], { top: WHITE }),
        ...put(building(WHITE, [0.15, 0.028, 0.036], { across: 7, up: 1, share: 0.6 }), [-0.01, 0.022, 0]),
      ],
      [-0.06, 0.004, 0.34],
      1,
      TURN,
    ),
    ...trees(["elm", "poplar"], [-0.45, -0.05, 0.15], [0.43, 0.13, 0.13]),
  ];
};

// ---- Zermatt

export const zermatt = (): Mesh => {
  const stone = 0x8c93ad;
  /** The mountain has four edges, and its top leans to one side. */
  const matterhorn = (): Mesh => {
    const corners = (half: number, y: number, x: number): Vector[] => [
      [x - half, y, 0.6 * half],
      [x + 0.25 * half, y, half],
      [x + half, y, -0.2 * half],
      [x - 0.1 * half, y, -half],
    ];
    const layers = [
      corners(0.3, 0, 0),
      corners(0.19, 0.22, 0.01),
      corners(0.125, 0.42, 0.0),
      corners(0.062, 0.6, 0.026),
    ];
    const top: Vector = [0.062, 0.72, 0];
    const shades = [stone, toned(stone, 1.12), toned(stone, 0.9), toned(stone, 0.8)];
    const roll = dice(8);
    const between = (from: Vector, to: Vector, share: number) =>
      from.map((part, axis) => part + ((to[axis] as number) - part) * share) as Vector;
    return [
      // Every wall has many facets. The higher up, the more of them are white.
      ...layers.slice(1).flatMap((up, n) =>
        each(4, (i) => {
          const low = layers[n] as Vector[];
          const at = (across: number, high: number) =>
            between(
              between(low[i] as Vector, low[(i + 1) % 4] as Vector, across),
              between(up[i] as Vector, up[(i + 1) % 4] as Vector, across),
              high,
            );
          return each(4, (cell) => {
            const [x, y] = [(cell % 2) / 2, Math.floor(cell / 2) / 2];
            const colour = () =>
              roll() < 0.1 + 0.16 * n ? (i === 1 ? 0xdfe8f8 : WHITE) : toned(shades[i] as Colour, 0.95 + 0.12 * roll());
            const middle = at(x + 0.5 * (0.3 + 0.4 * roll()), y + 0.25);
            const around = [at(x, y), at(x + 0.5, y), at(x + 0.5, y + 0.5), at(x, y + 0.5)];
            return each(4, (side) => flat(colour(), around[side] as Vector, around[(side + 1) % 4] as Vector, middle));
          });
        }),
      ),
      ...each(4, (i) =>
        flat(i === 1 ? toned(stone, 1.12) : WHITE, layers[3]?.[i] as Vector, layers[3]?.[(i + 1) % 4] as Vector, top),
      ),
    ];
  };
  return [
    ...ground(0xf4f8ff, 0x9aa7c4),
    ...strip(0x8a93ab, 0.05, 0.275, TURN, 0.008),
    ...put(rock(0x9aa3c0, 9, 6, [0.24, 0], [0.15, 0.13, WHITE], [0, 0.25]), [-0.27, 0, -0.24], [1, 1, 0.7]),
    ...put(rock(0x9aa3c0, 9, 21, [0.2, 0], [0.12, 0.12, WHITE], [0, 0.22]), [0.26, 0, -0.24], [1, 1, 0.7]),
    ...put(matterhorn(), [0.0, 0, -0.17], 1.12, -0.1),
    ...put(
      [
        ...each(5, (i) =>
          put(
            house([0xa9683f, 0xbf8050, 0x9a5c38][i % 3] as Colour, 0xf8fbff, [0.135, 0.085, 0.11], {
              across: 3,
              up: 2,
              rise: 0.55,
              isTurned: i % 2 === 0,
              colour: 0xfff0c0,
              door: 0x5f3c2c,
            }),
            [[-0.36, -0.19, 0.03, 0.22, 0.38][i] as number, 0, [0.05, 0.12, 0.08, 0.14, 0.02][i] as number],
          ),
        ),
        // The red train that climbs up from the village
        ...put(
          [
            ...building(0xe8443a, [0.12, 0.052, 0.042], { across: 4, up: 1, share: 0.7, colour: 0xdff1fa, top: WHITE }),
            ...put(
              building(0xe8443a, [0.12, 0.052, 0.042], { across: 4, up: 1, share: 0.7, colour: 0xdff1fa, top: WHITE }),
              [0.13, 0, 0],
            ),
          ],
          [-0.12, 0.012, 0.275],
        ),
      ],
      [0, 0, 0],
      1,
      TURN,
    ),
    ...trees(
      ["snowyFir"],
      [-0.42, 0.2, 0.19],
      [-0.28, 0.34, 0.17],
      [0.42, 0.18, 0.2],
      [0.08, 0.42, 0.18],
      [0.27, 0.36, 0.16],
      [-0.46, 0.05, 0.16],
    ),
  ];
};
