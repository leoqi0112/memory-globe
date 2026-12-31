import { ball, bar, block, type Colour, each, flat, gable, type Mesh, put, sheet, turned } from "../kit";
import type { Vector } from "../sphere";
import {
  building,
  bus,
  DARK,
  GOLD,
  GRASS,
  ground,
  onion,
  patch,
  rock,
  row,
  strip,
  TURN,
  toned,
  tower,
  trees,
  twoSides,
  WHITE,
} from "./parts";
import { arches, house } from "./town-parts";

// ---- Berlin

/** The gate with its twelve columns, and the chariot on top of it. */
function brandenburgGate(): Mesh {
  const stone = 0xf0d9a8;
  const copper = 0x5fb99a;
  const horse = (x: number) =>
    put(
      [
        ...put(ball(copper, 6), [0, 0.042, 0], [0.012, 0.014, 0.03]),
        ...bar(copper, [0, 0.05, 0.022], [0, 0.082, 0.036], 0.013),
        ...put(block(copper, [0.01, 0.011, 0.026]), [0, 0.078, 0.042]),
        ...[-1, 1].flatMap((side) => [
          ...put(block(copper, [0.006, 0.036, 0.006]), [0.007 * side, 0, 0.018]),
          ...put(block(copper, [0.006, 0.036, 0.006]), [0.007 * side, 0, -0.02]),
        ]),
      ],
      [x, 0, 0.03],
    );
  return [
    ...block(toned(stone, 0.86), [0.6, 0.016, 0.24], { top: stone }),
    // Six walls, each with a column in front and behind
    ...each(6, (i) => {
      const x = (i - 2.5) * 0.098;
      return put(
        [
          ...block(toned(stone, 0.95), [0.024, 0.27, 0.13]),
          ...[-1, 1].flatMap((side) =>
            put(turned(stone, 9, [0.021, 0], [0.018, 0.25], [0.025, 0.262], [0.025, 0.27]), [0, 0, 0.082 * side]),
          ),
        ],
        [x, 0.016, 0],
      );
    }),
    ...put(block(stone, [0.57, 0.05, 0.21]), [0, 0.286, 0]),
    ...each(12, (i) => put(block(toned(stone, 0.8), [0.022, 0.026, 0.004]), [(i - 5.5) * 0.046, 0.296, 0.107])),
    ...put(block(toned(stone, 0.92), [0.6, 0.014, 0.24], { top: stone }), [0, 0.336, 0]),
    ...put(block(stone, [0.42, 0.05, 0.17]), [0, 0.35, 0]),
    ...put(block(toned(stone, 0.92), [0.2, 0.026, 0.15], { top: stone }), [0, 0.4, 0]),
    ...put(
      [
        ...each(4, (i) => horse((i - 1.5) * 0.034)),
        ...put(turned(copper, 7, [0.014, 0], [0.01, 0.05], [0.004, 0.07]), [0, 0.03, -0.035]),
        ...put(ball(copper, 6), [0, 0.108, -0.035], 0.01),
        ...sheet(copper, [0.008, 0.075, -0.04], [0.05, 0.13, -0.045], [0.018, 0.1, -0.04]),
        ...sheet(copper, [-0.008, 0.075, -0.04], [-0.05, 0.13, -0.045], [-0.018, 0.1, -0.04]),
        ...bar(copper, [0.022, 0.06, -0.035], [0.022, 0.16, -0.035], 0.006),
        ...each(2, (i) => put(turned(copper, 9, [0.024, 0], [0.024, 0.006]), [i ? 0.04 : -0.04, 0.026, -0.035], 1)),
      ],
      [0, 0.426, 0.0],
      1.15,
    ),
  ];
}

const televisionTower = (): Mesh => [
  ...turned(0xe4e9f3, 10, [0.034, 0], [0.018, 0.12], [0.013, 0.5]),
  ...put(ball(0xd2dcec, 12), [0, 0.54, 0], 0.056),
  ...put(turned(0x5a6b8c, 14, [0.0565, 0], [0.0575, 0.014], [0.0565, 0.028]), [0, 0.526, 0]),
  ...put(
    turned(
      0xe4e9f3,
      8,
      [0.02, 0],
      [0.016, 0.05, 0xe8503f],
      [0.011, 0.051, 0xe8503f],
      [0.01, 0.12, WHITE],
      [0.008, 0.19, 0xe8503f],
      [0.005, 0.27],
      [0, 0.3],
    ),
    [0, 0.59, 0],
  ),
];

export const berlin = (): Mesh => [
  ...ground(GRASS),
  ...strip(0xe3dccb, 0.24, 0, TURN + Math.PI / 2),
  ...strip(0xcdd3dd, 0.12, 0.33),
  ...put(televisionTower(), [0.32, 0, -0.27], 1.02),
  ...put(
    building(0xf6d8c0, [0.16, 0.17, 0.12], { across: 4, up: 3, share: 0.5, top: 0xd98263 }),
    [-0.33, 0, -0.18],
    1,
    TURN,
  ),
  ...put(brandenburgGate(), [-0.02, 0, 0.01], 1.1, TURN),
  ...put(bus(0xffc53d), [0.02, 0.006, 0.35], 1, TURN),
  ...trees(
    ["elm", "oak"],
    [-0.44, 0.02, 0.18],
    [0.4, 0.0, 0.18],
    [0.44, 0.14, 0.14],
    [-0.36, 0.2, 0.14],
    [0.2, -0.36, 0.15],
  ),
];

// ---- Amsterdam

/** A narrow house beside a canal. Its front is higher than its roof, and has steps, a bell or a neck. */
function canalHouse(wall: Colour, kind: number, wide: number, high: number): Mesh {
  const half = wide / 2;
  const [deep, top] = [0.12, high + 0.085];
  const rising: [number, number][] =
    kind === 0
      ? [
          [1, 0],
          [1, 0.25],
          [0.72, 0.25],
          [0.72, 0.5],
          [0.46, 0.5],
          [0.46, 0.75],
          [0.2, 0.75],
          [0.2, 1],
        ]
      : kind === 1
        ? [
            [1, 0],
            [1, 0.12],
            [0.86, 0.4],
            [0.56, 0.62],
            [0.46, 0.86],
            [0.24, 1],
          ]
        : [
            [1, 0],
            [1, 0.1],
            [0.48, 0.24],
            [0.42, 0.82],
            [0.26, 1],
          ];
  const at = ([x, y]: [number, number], side: number, z: number): Vector => [
    side * x * half,
    high + y * (top - high),
    z,
  ];
  const z = deep / 2 + 0.006;
  const pane = (colour: Colour, x: number, y: number, w: number, h: number, ahead: number) =>
    flat(colour, [x - w, y, z + ahead], [x + w, y, z + ahead], [x + w, y + h, z + ahead], [x - w, y + h, z + ahead]);
  const floors = Math.round(high / 0.075);
  return [
    ...block(wall, [wide, high, deep]),
    ...put(gable(0x8b5a4c, toned(wall, 0.9), [deep * 0.98, 0.07, wide]), [0, high, 0], 1, Math.PI / 2),
    // The front rises above the roof, with a white edge.
    ...rising.slice(1).flatMap((point, i) => {
      const before = rising[i] as [number, number];
      return point[1] === before[1]
        ? []
        : [
            ...sheet(wall, at(before, -1, z), at(before, 1, z), at(point, 1, z), at(point, -1, z)),
            ...bar(WHITE, at(before, 1, z), at(point, 1, z), 0.009),
            ...bar(WHITE, at(before, -1, z), at(point, -1, z), 0.009),
          ];
    }),
    ...bar(WHITE, at(rising.at(-1) as [number, number], -1, z), at(rising.at(-1) as [number, number], 1, z), 0.011),
    ...flat(wall, [-half, 0, z], [half, 0, z], [half, high, z], [-half, high, z]),
    ...each(floors * 2, (n) => {
      const [i, floor] = [n % 2, Math.floor(n / 2)];
      const [x, y] = [(i - 0.5) * 0.48 * wide, high * ((floor + 0.22) / floors)];
      const isDoor = floor === 0 && i === kind % 2;
      const [w, h] = [0.16 * wide, (0.6 * high) / floors];
      return isDoor
        ? [...pane(WHITE, x, 0, w * 1.05, h * 1.35, 0.001), ...pane(0x2f7d55, x, 0, w * 0.7, h * 1.22, 0.003)]
        : [
            ...pane(WHITE, x, y, w, h, 0.001),
            ...pane((n * 5 + kind) % 4 ? 0x7cc4ea : -0xffe08a, x, y + 0.12 * h, w * 0.72, h * 0.76, 0.003),
          ];
    }),
    ...pane(DARK, 0, high + 0.028, 0.012, 0.024, 0.002),
  ];
}

function windmill(): Mesh {
  const hub: Vector = [0, 0.24, 0.07];
  return [
    ...block(0xd98263, [0.13, 0.07, 0.12], { top: 0xf1e6cd }),
    ...put(
      turned(0x8b6a4c, 8, [0.066, 0], [0.042, 0.16, 0x3f8a5c], [0.05, 0.162, 0x3f8a5c], [0.034, 0.21], [0, 0.23]),
      [0, 0.07, 0],
    ),
    ...bar(0xf1e6cd, [0, 0.24, 0], hub, 0.016),
    ...each(4, (i) => {
      const angle = 0.5 + (i / 4) * 2 * Math.PI;
      const at = (far: number, side: number): Vector => [
        hub[0] + far * Math.cos(angle) - side * Math.sin(angle),
        hub[1] + far * Math.sin(angle) + side * Math.cos(angle),
        hub[2] + 0.004,
      ];
      return [
        ...bar(0x8b5a3c, at(0, 0), at(0.19, 0), 0.009),
        ...sheet(0xfff5dd, at(0.045, 0.003), at(0.185, 0.003), at(0.185, 0.04), at(0.045, 0.04)),
      ];
    }),
  ];
}

export const amsterdam = (): Mesh => [
  ...ground(GRASS),
  ...strip(0xd9c7ae, 0.17, 0.06),
  ...strip(0x3fa7dc, 0.15, 0.225, TURN, 0.006),
  ...strip(0x74ccf2, 0.02, 0.19, TURN, 0.008),
  ...put(windmill(), [0.34, 0, -0.26], 1.2, -0.2),
  ...put(
    each(6, (i) =>
      put(
        canalHouse(
          [0xc2543f, 0x4f6d9a, 0xe8b04a, 0x9a4a3c, 0x5f8f78, 0xd87a52][i] as Colour,
          i % 3,
          [0.105, 0.115, 0.1, 0.115, 0.1, 0.11][i] as number,
          [0.24, 0.29, 0.25, 0.31, 0.23, 0.27][i] as number,
        ),
        [-0.275 + 0.11 * i, 0, 0],
      ),
    ),
    [-0.03, 0, -0.07],
    1.06,
    TURN,
  ),
  // A boat on the canal, and rows of tulips in front
  ...put(
    [
      ...block(0x8b4a3a, [0.17, 0.02, 0.05], { top: 0xf1e6cd }),
      ...put(block(0x2f7d55, [0.09, 0.024, 0.036], { top: WHITE }), [-0.02, 0.02, 0]),
      ...put(ball(0xe8503f, 5, true), [0.056, 0.02, 0], [0.012, 0.014, 0.014]),
    ],
    [-0.12, 0.004, 0.2],
    1,
    TURN,
  ),
  ...put(
    each(3, (line) =>
      each(9 - line, (i) =>
        put(
          [
            ...block(0x58ad48, [0.008, 0.02, 0.008]),
            ...put(ball([0xe8443a, 0xffc53d, 0xf07ab0][line] as Colour, 5), [0, 0.028, 0], [0.012, 0.015, 0.012]),
          ],
          [(i - 4 + line / 2) * 0.052, 0, 0.055 * line],
        ),
      ),
    ),
    [0, 0, 0.35],
    1,
    TURN,
  ),
  ...trees(["elm"], [-0.44, 0.1, 0.15], [0.44, -0.02, 0.17]),
];

// ---- Moscow

export const moscow = (): Mesh => {
  const brick = 0xd9584a;
  const turret = (radius: number, high: number, colours: [Colour, Colour], isLarge = false): Mesh => [
    ...turned(
      brick,
      8,
      [radius, 0],
      [radius, 0.3 * high, WHITE],
      [radius * 1.08, 0.31 * high, WHITE],
      [radius * 1.08, 0.36 * high, brick],
      [radius * 0.86, 0.37 * high],
      [radius * 0.86, 0.82 * high, WHITE],
      [radius * 0.98, 0.84 * high, WHITE],
      [radius * 0.98, 0.92 * high, 0xf4e3c4],
      [radius * 0.62, high],
      [0, high],
    ),
    ...each(8, (i) =>
      put(
        flat(
          WHITE,
          [-0.2 * radius, 0.42 * high, 0.87 * radius],
          [0.2 * radius, 0.42 * high, 0.87 * radius],
          [0.2 * radius, 0.66 * high, 0.87 * radius],
          [0, 0.75 * high, 0.87 * radius],
          [-0.2 * radius, 0.66 * high, 0.87 * radius],
        ),
        [0, 0, 0],
        1,
        ((i + 0.5) / 8) * 2 * Math.PI,
      ),
    ),
    ...each(8, (i) =>
      put(
        flat(
          DARK,
          [-0.1 * radius, 0.46 * high, 0.88 * radius],
          [0.1 * radius, 0.46 * high, 0.88 * radius],
          [0.1 * radius, 0.64 * high, 0.88 * radius],
          [-0.1 * radius, 0.64 * high, 0.88 * radius],
        ),
        [0, 0, 0],
        1,
        ((i + 0.5) / 8) * 2 * Math.PI,
      ),
    ),
    ...put(onion(colours, radius * (isLarge ? 0.62 : 0.98)), [0, isLarge ? 1.3 * high : high, 0]),
    ...(isLarge
      ? put(
          turned(
            0xe86a52,
            8,
            [0.84 * radius, 0, 0xe86a52],
            [0.6 * radius, 0.16 * high, WHITE],
            [0.62 * radius, 0.165 * high, 0x3f9a6e],
            [0.3 * radius, 0.3 * high],
          ),
          [0, high, 0],
        )
      : []),
  ];
  return [
    ...ground(0xeef3fb, 0xa98a78),
    ...patch(0xd8cfc6, [0, 0.12], [0.4, 0.3]),
    // The tower with the clock, and the wall that leads away from it
    ...put(
      [
        ...put(block(0xb8483c, [0.15, 0.1, 0.05]), [-0.11, 0, 0]),
        ...each(3, (i) => put(block(0xb8483c, [0.026, 0.026, 0.05]), [-0.17 + 0.045 * i, 0.1, 0])),
        ...tower(
          0xc24c3f,
          [0.06, 0],
          [0.056, 0.24, WHITE],
          [0.062, 0.246, WHITE],
          [0.062, 0.262, 0xc24c3f],
          [0.044, 0.264],
          [0.044, 0.35, WHITE],
          [0.048, 0.354, 0x3f8f63],
          [0.034, 0.36, 0x3f8f63],
          [0, 0.52],
        ),
        ...put(
          flat(
            DARK,
            ...Array.from(
              { length: 12 },
              (_, i): Vector => [0.03 * Math.cos((i / 6) * Math.PI), 0.308 + 0.03 * Math.sin((i / 6) * Math.PI), 0.046],
            ),
          ),
          [0, 0, 0],
        ),
        ...put(
          flat(
            GOLD,
            ...Array.from(
              { length: 12 },
              (_, i): Vector => [
                0.024 * Math.cos((i / 6) * Math.PI),
                0.308 + 0.024 * Math.sin((i / 6) * Math.PI),
                0.048,
              ],
            ),
          ),
          [0, 0, 0],
        ),
        ...put(turned(-0xff5f57, 5, [0, 0], [0.018, 0.02], [0, 0.04]), [0, 0.51, 0]),
      ],
      [-0.27, 0, -0.18],
      1.05,
      TURN,
    ),
    // Saint Basil's
    ...put(
      [
        ...block(0xe9ddd0, [0.44, 0.045, 0.32], { top: WHITE }),
        ...each(9, (i) =>
          put(flat(brick, [-0.016, 0, 0], [0.016, 0, 0], [0.016, 0.022, 0], [0, 0.034, 0], [-0.016, 0.022, 0]), [
            (i - 4) * 0.047,
            0.004,
            0.162,
          ]),
        ),
        ...put(turret(0.082, 0.36, [GOLD, 0xf6a21f], true), [0, 0.045, -0.02]),
        ...put(turret(0.05, 0.24, [0x2f7fe0, WHITE]), [-0.155, 0.045, 0.07]),
        ...put(turret(0.05, 0.2, [0x35a86a, 0xffd35c]), [0.02, 0.045, 0.115]),
        ...put(turret(0.052, 0.26, [0xe8443a, 0x49b8a4]), [0.16, 0.045, 0.05]),
        ...put(turret(0.05, 0.28, [0x35a86a, WHITE]), [-0.145, 0.045, -0.1]),
        ...put(turret(0.05, 0.3, [0x2f7fe0, 0xffd35c]), [0.14, 0.045, -0.11]),
      ],
      [0.08, 0, 0.02],
      1.05,
      -0.24,
    ),
    ...trees(["snowyFir"], [-0.41, 0.09, 0.2], [0.42, 0.12, 0.19], [0.35, 0.27, 0.15], [-0.32, 0.25, 0.15]),
  ];
};

// ---- Copenhagen

export const copenhagen = (): Mesh => {
  const colours = [0xe0543f, 0xf2b63c, 0x4f8fd0, 0xf0ead8, 0xd97a4c, 0x5fae94, 0xe8879a];
  const mermaid = (): Mesh => {
    const bronze = 0x5f9a86;
    return [
      ...rock(0xa9a2a0, 8, 5, [0.075, 0], [0.062, 0.04], [0.04, 0.058]),
      ...put(ball(bronze, 6), [0, 0.075, 0], [0.02, 0.018, 0.018]),
      ...put(turned(bronze, 6, [0.013, 0], [0.011, 0.03], [0.014, 0.045], [0, 0.056]), [-0.004, 0.08, 0]),
      ...put(ball(bronze, 6), [-0.002, 0.146, 0.002], 0.0115),
      ...bar(bronze, [0.006, 0.078, 0.006], [0.044, 0.07, 0.012], 0.016),
      ...bar(bronze, [0.044, 0.07, 0.012], [0.062, 0.044, 0.012], 0.012),
      ...sheet(bronze, [0.06, 0.05, 0.012], [0.078, 0.03, 0.004], [0.08, 0.034, 0.026]),
    ];
  };
  const oldBoat = (hull: Colour): Mesh => [
    ...flat(hull, [-0.075, 0, 0.018], [0.07, 0, 0.018], [0.095, 0.036, 0.024], [-0.09, 0.034, 0.024]),
    ...flat(hull, [0.07, 0, -0.018], [-0.075, 0, -0.018], [-0.09, 0.034, -0.024], [0.095, 0.036, -0.024]),
    ...sheet(0xd9a86c, [-0.09, 0.03, 0.024], [0.095, 0.032, 0.024], [0.095, 0.032, -0.024], [-0.09, 0.03, -0.024]),
    ...[-0.03, 0.04].flatMap((x) => [
      ...bar(0x8b5a3c, [x, 0.03, 0], [x, 0.2, 0], 0.007),
      ...bar(0x8b5a3c, [x - 0.03, 0.15, 0], [x + 0.03, 0.15, 0], 0.005),
      ...bar(0xd9c8a8, [x, 0.195, 0], [x + 0.05, 0.034, 0], 0.0035),
    ]),
    ...bar(0x8b5a3c, [0.09, 0.034, 0], [0.13, 0.055, 0], 0.006),
  ];
  return [
    ...ground(0x8ccf66),
    ...strip(0x3a92d0, 0.3, 0.3, TURN, 0.006),
    ...strip(0x86c6ee, 0.012, 0.4, TURN, 0.009),
    ...strip(0xd9cbb4, 0.09, 0.105),
    ...put(
      [
        ...each(7, (i) => {
          const [wide, high] = [0.108, [0.21, 0.25, 0.19, 0.24, 0.2, 0.26, 0.2][i] as number];
          return put(
            house(colours[i] as Colour, i % 2 ? 0xc9604a : 0x8f5a4a, [wide, high, 0.12], {
              across: 3,
              up: 4,
              share: 0.5,
              rise: 0.75,
              colour: 0xf4fbff,
              door: 0x2f6f5a,
              chimney: i % 3 ? 0 : 0xb5654a,
            }),
            [-0.35 + 0.111 * i, 0, 0],
          );
        }),
        // The tower around which a staircase winds up
        ...put(
          [
            ...tower(
              0x4a5673,
              [0.046, 0, 0xb5654a],
              [0.043, 0.3],
              [0.052, 0.304],
              [0.04, 0.33],
              [0.012, 0.5],
              [0, 0.56],
            ),
            ...each(22, (i) => {
              const at = (n: number): Vector => {
                const [angle, far] = [0.62 * n, 0.064 - 0.0022 * n];
                return [far * Math.cos(angle), 0.322 + 0.0092 * n, -far * Math.sin(angle)];
              };
              return bar(GOLD, at(i), at(i + 1), 0.011);
            }),
            ...put(ball(GOLD, 6), [0, 0.57, 0], 0.013),
          ],
          [0.12, 0, -0.17],
          1.06,
        ),
        ...put(house(0xf0ead8, 0xc9604a, [0.16, 0.2, 0.11], { across: 4, up: 3, rise: 0.8 }), [-0.13, 0, -0.18]),
      ],
      [0, 0, -0.02],
      1,
      TURN,
    ),
    ...put([...oldBoat(0x7a4632), ...put(oldBoat(0x2f5f9a), [0.27, 0, 0.0])], [-0.14, 0.008, 0.18], 1, TURN),
    ...put(mermaid(), [0.27, 0.004, 0.33], 1.05, -0.3),
    ...trees(["elm"], [-0.45, 0.0, 0.14], [0.45, 0.0, 0.14]),
  ];
};

// ---- Edinburgh

export const edinburgh = (): Mesh => {
  const [stone, crag] = [0xb9a78f, 0x7d7a80];
  const crenels = (wide: number, y: number, z: number, x = 0): Mesh =>
    row(Math.round(wide / 0.03), [x - wide / 2 + 0.01, y, z], [x + wide / 2 - 0.01, y, z], () =>
      block(stone, [0.014, 0.014, 0.016]),
    );
  return [
    ...ground(0x86cf5a),
    ...put(
      rock(crag, 13, 9, [0.31, 0, 0x7cbf56], [0.29, 0.05, crag], [0.25, 0.2], [0.21, 0.245, 0x9ccf6a], [0, 0.25]),
      [-0.03, 0, -0.17],
      [1.2, 1, 0.78],
    ),
    // The castle
    ...put(
      [
        ...block(toned(stone, 0.95), [0.4, 0.05, 0.2], { top: 0xcdbfa8 }),
        ...crenels(0.4, 0.05, 0.095),
        ...put(
          [
            ...building(stone, [0.16, 0.13, 0.1], { across: 4, up: 2, share: 0.4, colour: DARK }),
            ...crenels(0.16, 0.13, 0.045),
            ...put(gable(0x6b7a98, stone, [0.12, 0.05, 0.08]), [0, 0.13, 0]),
          ],
          [-0.09, 0.03, 0.0],
        ),
        ...put(
          [
            ...building(toned(stone, 1.06), [0.14, 0.17, 0.09], { across: 3, up: 3, share: 0.4, colour: DARK }),
            ...crenels(0.14, 0.17, 0.04),
          ],
          [0.09, 0.03, -0.02],
        ),
        ...put(
          [
            ...turned(stone, 12, [0.05, 0], [0.05, 0.1], [0.055, 0.102], [0.055, 0.12, 0xcdbfa8], [0, 0.1201]),
            ...each(10, (i) =>
              put(block(stone, [0.012, 0.014, 0.012]), [
                0.049 * Math.cos((i / 5) * Math.PI),
                0.12,
                0.049 * Math.sin((i / 5) * Math.PI),
              ]),
            ),
          ],
          [0.17, 0.0, 0.07],
        ),
        ...put(
          [
            ...building(toned(stone, 1.04), [0.055, 0.24, 0.055], { across: 1, up: 3, share: 0.4, colour: DARK }),
            ...bar(WHITE, [0, 0.24, 0], [0, 0.33, 0], 0.006),
            ...sheet(0x3d6fb8, [0, 0.33, 0], [0, 0.285, 0], [0.07, 0.29, 0], [0.07, 0.335, 0]),
          ],
          [0.0, 0.03, -0.05],
        ),
      ],
      [-0.04, 0.235, -0.17],
      1.02,
      -0.2,
    ),
    ...strip(0xcdd3dd, 0.09, 0.31),
    ...put(
      [
        ...each(6, (i) =>
          put(
            house([0xc9b697, 0xb5a288, 0xd9c8aa][i % 3] as Colour, 0x5f6b86, [0.115, 0.14 + 0.03 * (i % 2), 0.1], {
              across: 3,
              up: 3,
              share: 0.44,
              rise: 0.8,
              chimney: 0xb5a288,
              door: [0xc9443a, 0x2f6f5a, 0x3d6fb8][i % 3] as Colour,
            }),
            [-0.33 + 0.122 * i, 0, 0],
          ),
        ),
        // The black monument with its four arches
        ...put(
          [
            ...tower(0x5f5a62, [0.04, 0], [0.034, 0.12], [0.026, 0.14], [0.022, 0.22], [0.012, 0.24], [0, 0.36]),
            ...twoSides(arches(1, 0.05, 0, 0.09, 0.0405, 0xcdd3dd, 0.8)),
            ...[-1, 1].flatMap((x) =>
              [-1, 1].flatMap((z) =>
                put(turned(0x5f5a62, 5, [0.012, 0], [0.01, 0.09], [0, 0.16]), [0.042 * x, 0, 0.042 * z]),
              ),
            ),
          ],
          [0.42, 0, 0.0],
        ),
      ],
      [0.0, 0, 0.17],
      1,
      TURN,
    ),
    ...put(bus(0x8b2f3c), [-0.05, 0.006, 0.34], 0.95, TURN),
    ...trees(["elm", "birch"], [-0.44, 0.09, 0.15], [0.45, -0.08, 0.16], [0.26, 0.38, 0.14], [-0.28, 0.41, 0.12]),
  ];
};

// ---- Brussels

export const brussels = (): Mesh => {
  const steel = 0xc6d2e4;
  // A cube that stands on one of its corners, so that this one, its middle and the opposite one are above each other.
  const [far, step] = [0.235, 0.095];
  const ring = (y: number, turn: number): Vector[] =>
    Array.from({ length: 3 }, (_, i): Vector => {
      const angle = turn + (i / 3) * 2 * Math.PI;
      return [far * Math.cos(angle), y, far * Math.sin(angle)];
    });
  const middle: Vector = [0, 0.085 + 3 * step, 0];
  const [low, high] = [ring(0.085 + 2 * step, 0.35), ring(0.085 + 4 * step, 0.35 + Math.PI / 3)];
  const [foot, top]: [Vector, Vector] = [
    [0, 0.085, 0],
    [0, 0.085 + 6 * step, 0],
  ];
  const tube = (from: Vector, to: Vector) => bar(toned(steel, 0.86), from, to, 0.026);
  const sphere = (at: Vector) => [
    ...put(ball(steel, 14), at, 0.078),
    ...put(turned(toned(steel, 0.8), 14, [0.0785, 0], [0.0785, 0.008]), [at[0], at[1] - 0.004, at[2]]),
    ...each(3, (i) =>
      put(
        ball(-0xfff0c0, 5),
        [at[0] - 0.03 + 0.03 * i, at[1] + 0.02, at[2] + 0.068 - 0.006 * Math.abs(i - 1)],
        [0.007, 0.007, 0.004],
      ),
    ),
  ];
  return [
    ...ground(GRASS),
    ...strip(0xe8dcc6, 0.12, 0.26),
    ...put(
      [
        ...[foot, middle, top, ...low, ...high].flatMap(sphere),
        ...[...low, ...high].flatMap((at) => tube(middle, at)),
        ...[tube(foot, middle), tube(middle, top)].flat(),
        ...low.flatMap((at) => [
          ...tube(foot, at),
          ...bar(0x9aa8c0, [at[0], at[1], at[2]], [at[0] * 1.25, 0, at[2] * 1.25], 0.018),
        ]),
        ...high.flatMap((at) => tube(top, at)),
        ...low.flatMap((at, i) => [...tube(at, high[i] as Vector), ...tube(at, high[(i + 2) % 3] as Vector)]),
        ...turned(0xe6ecf6, 14, [0.12, 0], [0.12, 0.02], [0, 0.0201]),
      ],
      [0.04, 0, -0.08],
      1.02,
    ),
    // Houses of the guilds
    ...put(
      each(3, (i) =>
        put(canalHouse([0xf0d6a0, 0xe9c48c, 0xf6e2ba][i] as Colour, i, 0.1, 0.18 + 0.03 * (i % 2)), [0.106 * i, 0, 0]),
      ),
      [-0.42, 0, 0.0],
      1,
      TURN,
    ),
    // A cone with fries, as large as a kiosk
    ...put(
      [
        ...turned(0xe8443a, 9, [0.018, 0], [0.045, 0.08, WHITE], [0.045, 0.081, WHITE], [0.05, 0.1]),
        ...each(8, (i) =>
          bar(
            0xffd35c,
            [0.022 * Math.cos(i), 0.08, 0.022 * Math.sin(i)],
            [0.036 * Math.cos(i), 0.135 + 0.012 * (i % 3), 0.036 * Math.sin(i)],
            0.012,
          ),
        ),
      ],
      [-0.12, 0.004, 0.3],
      1.05,
    ),
    ...trees(
      ["elm", "oak"],
      [0.36, 0.2, 0.17],
      [0.44, 0.05, 0.16],
      [0.14, 0.4, 0.15],
      [-0.32, 0.3, 0.14],
      [0.27, -0.36, 0.17],
    ),
  ];
};

// ---- Reykjavík

export const reykjavik = (): Mesh => {
  const concrete = 0xf1efe9;
  /** Columns of all heights, like the ones into which lava cools. */
  const cathedral = (): Mesh => [
    ...put(block(concrete, [0.09, 0.17, 0.26]), [0, 0, -0.12]),
    ...put(gable(0xdfe3ea, concrete, [0.26, 0.08, 0.1]), [0, 0.17, -0.12], 1, Math.PI / 2),
    ...tower(concrete, [0.042, 0], [0.04, 0.46], [0.026, 0.5], [0.024, 0.54, 0xdfe3ea], [0, 0.62]),
    ...arches(1, 0.05, 0.36, 0.08, 0.0415),
    ...each(7, (i) => {
      const high = 0.44 - 0.055 * i - 0.004 * i * i;
      return [-1, 1].flatMap((side) =>
        put(block(i % 2 ? toned(concrete, 0.95) : concrete, [0.022, Math.max(high, 0.05), 0.05 - 0.003 * i]), [
          side * (0.045 + 0.021 * i),
          0,
          0.012 - 0.006 * i,
        ]),
      );
    }),
    ...flat(
      DARK,
      [-0.02, 0, 0.0435],
      [0.02, 0, 0.0435],
      [0.02, 0.06, 0.0435],
      [0, 0.085, 0.0435],
      [-0.02, 0.06, 0.0435],
    ),
    ...bar(GOLD, [0, 0.61, 0], [0, 0.67, 0], 0.007),
    ...bar(GOLD, [-0.015, 0.65, 0], [0.015, 0.65, 0], 0.007),
  ];
  const tin = (i: number) =>
    house(
      [0xe0483f, 0x3f86d0, 0xfaf5ea, 0x3fa878, 0xffc53d][i % 5] as Colour,
      [0x3f8f6a, 0xe05a4a, 0x55617d][i % 3] as Colour,
      [0.125, 0.1, 0.1],
      { across: 3, up: 2, share: 0.44, rise: 0.7, isTurned: i % 2 === 0, colour: 0xf4fbff, door: WHITE },
    );
  return [
    ...ground(0x9ccf6a, 0x6b5f66),
    ...put(
      rock(0x7f8aa8, 9, 4, [0.24, 0, 0x7aa85c], [0.17, 0.12, 0x7f8aa8], [0.1, 0.21, WHITE], [0, 0.29]),
      [-0.25, 0, -0.25],
      [1, 1, 0.7],
    ),
    ...put(
      rock(0x7f8aa8, 9, 17, [0.24, 0, 0x7aa85c], [0.17, 0.11, 0x7f8aa8], [0.1, 0.19, WHITE], [0, 0.26]),
      [0.28, 0, -0.26],
      [1, 1, 0.7],
    ),
    ...strip(0x3a92d0, 0.2, 0.44, TURN, 0.006),
    ...strip(0x86c6ee, 0.012, 0.375, TURN, 0.009),
    ...strip(0xcdd3dd, 0.08, 0.27),
    ...put(cathedral(), [0.03, 0, -0.06], 1.12, -0.25),
    ...put(
      each(5, (i) =>
        put(tin(i), [
          [-0.38, -0.23, 0.24, 0.38, -0.29][i] as number,
          0,
          [-0.02, 0.12, 0.12, -0.03, -0.14][i] as number,
        ]),
      ),
      [0, 0, 0],
      1,
      TURN,
    ),
    // A geyser
    ...put(
      [
        ...turned(0xb9c4d4, 9, [0.05, 0], [0.036, 0.014, 0x7fdcee], [0, 0.0141]),
        ...turned(WHITE, 7, [0.012, 0.01], [0.015, 0.09], [0.03, 0.13], [0.02, 0.17], [0, 0.19]),
        ...put(ball(WHITE, 6), [0.02, 0.17, 0], 0.024),
        ...put(ball(WHITE, 6), [-0.02, 0.155, 0.01], 0.02),
      ],
      [-0.16, 0, 0.23],
      1.1,
    ),
    ...trees(["blueBoat"], [0.05, 0.43, 0.11]),
    ...trees(["birch"], [0.44, 0.16, 0.12], [-0.45, 0.12, 0.12]),
  ];
};
// ---- Saint Petersburg

export const saintPetersburg = (): Mesh => {
  const green = 0x6fbfa2;
  const winterPalace = (): Mesh => [
    ...block(0xe6e2d8, [0.66, 0.016, 0.15]),
    ...put(block(green, [0.64, 0.13, 0.13], { top: 0xd3dde0 }), [0, 0.016, 0]),
    ...each(2, (floor) =>
      each(15, (i) =>
        put(
          flat(
            0xf4fbff,
            [-0.01, 0, 0.067],
            [0.01, 0, 0.067],
            [0.01, 0.036, 0.067],
            [0, 0.044, 0.067],
            [-0.01, 0.036, 0.067],
          ),
          [-0.294 + 0.042 * i, 0.03 + 0.062 * floor, 0],
        ),
      ),
    ),
    ...each(16, (i) => put(block(WHITE, [0.0085, 0.128, 0.01]), [-0.315 + 0.042 * i, 0.016, 0.067])),
    ...put(block(WHITE, [0.65, 0.008, 0.145]), [0, 0.144, 0]),
    ...each(16, (i) =>
      put(turned(GOLD, 5, [0.007, 0], [0.005, 0.014], [0, 0.026]), [-0.315 + 0.042 * i, 0.152, 0.066]),
    ),
    ...[-0.21, 0, 0.21].flatMap((x) =>
      put(
        [
          ...block(green, [0.1, 0.14, 0.03]),
          ...put(gable(0xd3dde0, WHITE, [0.03, 0.03, 0.105]), [0, 0.14, 0], 1, Math.PI / 2),
          ...flat(
            DARK,
            [-0.014, 0, 0.0155],
            [0.014, 0, 0.0155],
            [0.014, 0.045, 0.0155],
            [0, 0.056, 0.0155],
            [-0.014, 0.045, 0.0155],
          ),
          ...each(3, (i) => put(block(WHITE, [0.009, 0.135, 0.01]), [-0.036 + 0.036 * i, 0, 0.016])),
        ],
        [x, 0.014, 0.065],
      ),
    ),
  ];
  const brick = 0xc9744c;
  const drum = (radius: number, high: number, colours: [Colour, Colour]): Mesh => [
    ...turned(
      brick,
      9,
      [radius, 0],
      [radius, 0.7 * high, WHITE],
      [radius * 1.1, 0.72 * high, WHITE],
      [radius * 1.1, 0.8 * high, brick],
      [radius * 0.8, high],
    ),
    ...each(6, (i) =>
      put(
        flat(
          0xf6e2ba,
          [-0.3 * radius, 0.2 * high, 0.96 * radius],
          [0.3 * radius, 0.2 * high, 0.96 * radius],
          [0.3 * radius, 0.5 * high, 0.96 * radius],
          [0, 0.62 * high, 0.96 * radius],
          [-0.3 * radius, 0.5 * high, 0.96 * radius],
        ),
        [0, 0, 0],
        1,
        (i / 3) * Math.PI,
      ),
    ),
    ...put(onion(colours, radius), [0, high, 0]),
  ];
  return [
    ...ground(0x97cf62),
    ...strip(0x3a86c0, 0.24, 0.31, TURN, 0.006),
    ...strip(0x86bfe6, 0.012, 0.35, TURN, 0.009),
    ...strip(0xd9d3ca, 0.05, 0.165),
    // The church whose domes all look different
    ...put(
      [
        ...block(brick, [0.26, 0.15, 0.22], { top: 0x9fc6b0 }),
        ...each(5, (i) =>
          flat(
            0xf6e2ba,
            [-0.104 + 0.052 * i - 0.014, 0.03, 0.1115],
            [-0.104 + 0.052 * i + 0.014, 0.03, 0.1115],
            [-0.104 + 0.052 * i + 0.014, 0.09, 0.1115],
            [-0.104 + 0.052 * i, 0.112, 0.1115],
            [-0.104 + 0.052 * i - 0.014, 0.09, 0.1115],
          ),
        ),
        ...put(
          turned(
            brick,
            8,
            [0.055, 0],
            [0.05, 0.14, 0x5fae94],
            [0.054, 0.142, 0x5fae94],
            [0.03, 0.24, WHITE],
            [0.03, 0.27],
          ),
          [0, 0.14, 0],
        ),
        ...put(onion([0x3fa878, 0xffd35c], 0.038), [0, 0.41, 0]),
        ...put(drum(0.036, 0.13, [0x3d78c8, WHITE]), [-0.09, 0.14, 0.06]),
        ...put(drum(0.036, 0.11, [0x3fa878, 0xffd35c]), [0.09, 0.14, 0.06]),
        ...put(drum(0.034, 0.15, [GOLD, 0xf0a828]), [-0.085, 0.14, -0.07]),
        ...put(drum(0.034, 0.14, [0xe8523f, 0x5fc0b0]), [0.09, 0.14, -0.07]),
      ],
      [0.12, 0, -0.24],
      1.08,
      TURN,
    ),
    // The needle of the fortress
    ...put(
      [
        ...tower(
          0xf6d27a,
          [0.045, 0],
          [0.043, 0.17, WHITE],
          [0.048, 0.174, WHITE],
          [0.048, 0.182, 0xf6d27a],
          [0.03, 0.184],
          [0.03, 0.25, GOLD],
          [0.02, 0.28, GOLD],
          [0.006, 0.34, GOLD],
          [0, 0.62],
        ),
        ...twoSides(
          flat(DARK, [-0.012, 0.09, 0.0455], [0.012, 0.09, 0.0455], [0.012, 0.13, 0.0455], [-0.012, 0.13, 0.0455]),
        ),
      ],
      [-0.24, 0, -0.18],
      1.05,
      TURN,
    ),
    ...put(winterPalace(), [0.0, 0, 0.05], 1.18, TURN),
    ...put(
      [
        ...block(0x7a4632, [0.17, 0.02, 0.045], { top: 0xf1e6cd }),
        ...put(block(0xe8443a, [0.09, 0.022, 0.034], { top: WHITE }), [-0.02, 0.02, 0]),
      ],
      [-0.07, 0.004, 0.33],
      1,
      TURN,
    ),
    ...trees(["birch", "elm"], [-0.43, 0.04, 0.14], [0.43, -0.06, 0.15], [0.2, 0.44, 0.13], [-0.13, 0.47, 0.1]),
  ];
};
