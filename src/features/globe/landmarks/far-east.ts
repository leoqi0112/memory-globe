import {
  around,
  ball,
  bar,
  block,
  type Colour,
  dice,
  each,
  flat,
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
  car,
  curvedRoof,
  DARK,
  GOLD,
  GRASS,
  ground,
  patch,
  rock,
  row,
  stall,
  strip,
  TURN,
  toned,
  tower,
  trees,
  twoSides,
  WHITE,
} from "./parts";

// ---- Beijing

const RED_PAINT = 0xd8443a;

/** The round hall with its three blue roofs, on three terraces of marble. */
function templeOfHeaven(): Mesh {
  const [blue, marble] = [0x2f6bc9, 0xfbf8f0];
  const roof = (low: number, wide: number, high: number, top: number) => [
    ...turned(
      blue,
      20,
      [wide * 0.72, low - 0.022, 0x2a8a7a],
      [wide * 0.98, low, toned(blue, 0.7)],
      [wide, low + 0.008],
      [wide * 0.76, low + 0.35 * high],
      [wide * 0.52, low + 0.72 * high],
      [top, low + high],
    ),
    ...each(20, (i) =>
      bar(toned(blue, 1.25), around(i, 20, wide, low + 0.01), around(i, 20, wide * 0.52, low + 0.735 * high), 0.005),
    ),
  ];
  return [
    ...each(3, (i) => {
      const [radius, y] = [0.33 - 0.045 * i, 0.036 * i];
      return [
        ...turned(toned(marble, 0.9), 26, [radius, y], [radius, y + 0.036, marble], [0, y + 0.0361]),
        ...each(26, (n) => put(block(WHITE, [0.008, 0.024, 0.008]), around(n, 26, radius - 0.008, y + 0.036))),
        ...turned(WHITE, 26, [radius - 0.006, y + 0.05], [radius - 0.006, y + 0.055], [radius - 0.012, y + 0.0551]),
      ];
    }),
    ...each(3, (i) =>
      put(block(i % 2 ? marble : toned(marble, 0.92), [0.09, 0.036 * (3 - i), 0.05]), [0, 0, 0.225 + 0.045 * i]),
    ),
    ...put(
      [
        ...turned(RED_PAINT, 18, [0.13, 0], [0.13, 0.12]),
        ...each(12, (i) =>
          put(
            flat(
              i % 3 ? 0x2a8a7a : 0xffc53d,
              [-0.02, 0.03, 0.1305],
              [0.02, 0.03, 0.1305],
              [0.02, 0.1, 0.1305],
              [-0.02, 0.1, 0.1305],
            ),
            [0, 0, 0],
            1,
            ((i + 0.5) / 12) * 2 * Math.PI,
          ),
        ),
        ...roof(0.12, 0.205, 0.075, 0.1),
        ...put(turned(RED_PAINT, 18, [0.1, 0], [0.1, 0.04]), [0, 0.185, 0]),
        ...roof(0.225, 0.165, 0.07, 0.075),
        ...put(turned(RED_PAINT, 18, [0.076, 0], [0.076, 0.035]), [0, 0.285, 0]),
        ...roof(0.32, 0.128, 0.125, 0.014),
        ...put(turned(GOLD, 8, [0.016, 0], [0.022, 0.016], [0.012, 0.034], [0.017, 0.05], [0, 0.072]), [0, 0.44, 0]),
      ],
      [0, 0.108, 0],
    ),
  ];
}

/** The Great Wall on its way over the hills. */
function greatWall(): Mesh {
  const stone = 0xd9c4a0;
  const at = (i: number): Vector => [-0.5 + i * 0.1, 0.12 + 0.04 * Math.sin(1.5 * i + 0.4), 0.03 * Math.sin(i * 1.1)];
  const watchtower = (i: number) =>
    put(
      [
        ...building(stone, [0.07, 0.085, 0.07], { across: 2, up: 1, share: 0.4, colour: DARK, margin: 0.14 }),
        ...each(3, (n) => put(block(stone, [0.017, 0.016, 0.07]), [(n - 1) * 0.026, 0.085, 0])),
      ],
      at(i),
    );
  return [
    ...each(9, (i) => {
      const [[x, y, z], [x2, y2, z2]] = [at(i), at(i + 1)];
      const w = 0.018;
      return [
        ...flat(stone, [x, y - 0.12, z + w], [x2, y2 - 0.12, z2 + w], [x2, y2 + 0.03, z2 + w], [x, y + 0.03, z + w]),
        ...flat(
          toned(stone, 1.1),
          [x, y + 0.026, z + w],
          [x2, y2 + 0.026, z2 + w],
          [x2, y2 + 0.026, z2 - w],
          [x, y + 0.026, z - w],
        ),
        ...each(3, (n) =>
          put(block(stone, [0.016, 0.014, 0.008]), [
            x + (x2 - x) * ((n + 0.5) / 3),
            y + (y2 - y) * ((n + 0.5) / 3) + 0.028,
            z + (z2 - z) * ((n + 0.5) / 3) + w,
          ]),
        ),
      ];
    }),
    ...[...watchtower(2), ...watchtower(6)],
  ];
}

export const beijing = (): Mesh => [
  ...ground(GRASS),
  ...put(
    rock(0x6fb653, 11, 5, [0.25, 0], [0.18, 0.1, 0x82c65c], [0.05, 0.17], [0, 0.175]),
    [-0.21, 0, -0.3],
    [1.1, 1, 0.5],
  ),
  ...put(
    rock(0x6fb653, 11, 9, [0.25, 0], [0.18, 0.12, 0x82c65c], [0.05, 0.2], [0, 0.205]),
    [0.2, 0, -0.3],
    [1.1, 1, 0.5],
  ),
  ...put(greatWall(), [0, 0.05, -0.27], [0.83, 1, 1]),
  ...strip(0xf0e6d0, 0.14, 0, TURN + Math.PI / 2),
  ...put(templeOfHeaven(), [0, 0, 0.08], 1.04, -0.3),
  ...trees(["cypress", "elm"], [-0.42, 0.06, 0.18], [0.43, 0.06, 0.18], [-0.37, 0.24, 0.14], [0.38, 0.24, 0.14]),
];

// ---- Shanghai

export const shanghai = (): Mesh => {
  const pink = 0xe2487a;
  const pearl = (): Mesh => [
    ...each(3, (i) => {
      const [x, , z] = around(i, 3, 0.05, 0);
      return [
        ...put(turned(0xe6e9f3, 7, [0.013, 0], [0.013, 0.52]), [x * 0.5, 0, z * 0.5]),
        ...bar(0xd5daea, [2.1 * x, 0, 2.1 * z], [0.5 * x, 0.15, 0.5 * z], 0.02),
      ];
    }),
    ...put(ball(pink, 14), [0, 0.18, 0], 0.083),
    ...put(turned(0xffc7dc, 16, [0.0835, 0], [0.0845, 0.012], [0.0835, 0.024]), [0, 0.168, 0]),
    ...each(4, (i) => put(ball(pink, 8), [0, 0.3 + 0.046 * i, 0], 0.021)),
    ...put(ball(pink, 12), [0, 0.525, 0], 0.056),
    ...put(turned(0xffc7dc, 14, [0.0565, 0], [0.0575, 0.01], [0.0565, 0.02]), [0, 0.515, 0]),
    ...put(turned(0xe6e9f3, 7, [0.012, 0], [0.01, 0.07]), [0, 0.57, 0]),
    ...put(ball(pink, 8), [0, 0.655, 0], 0.024),
    ...put(turned(0xe6e9f3, 6, [0.007, 0], [0.005, 0.1], [0, 0.17]), [0, 0.67, 0]),
  ];
  /** The highest tower turns on its way up. */
  const twisted = (): Mesh => {
    const at = (right: number, up: number): Vector => {
      const angle = right * 2 * Math.PI + up * 2.1;
      const size = (0.082 - 0.044 * up) * (1 + 0.12 * Math.cos(3 * right * 2 * Math.PI));
      return [size * Math.cos(angle), 0.74 * up, -size * Math.sin(angle)];
    };
    return [
      ...surface(0x86bfe2, 12, 12, at),
      ...each(11, (n) =>
        each(12, (i) => bar(0xd4ecf8, at(i / 12, (n + 1) / 12), at((i + 1) / 12, (n + 1) / 12), 0.0045)),
      ),
      ...turned(0xd4ecf8, 12, [0.036, 0.735], [0, 0.736]),
    ];
  };
  const opener = (): Mesh => {
    const [w, d, high] = [0.055, 0.045, 0.62];
    const glass = 0x5f94c9;
    const cut = (side: number): Mesh =>
      flat(
        side > 0 ? glass : toned(glass, 0.9),
        ...(side > 0
          ? ([
              [-w, 0, d],
              [w, 0, d],
              [w * 0.95, high * 0.82, d * 0.55],
              [-w * 0.95, high * 0.82, d * 0.55],
            ] as Vector[])
          : ([
              [w, 0, -d],
              [-w, 0, -d],
              [-w * 0.95, high * 0.82, -d * 0.55],
              [w * 0.95, high * 0.82, -d * 0.55],
            ] as Vector[])),
      );
    return [
      ...[...cut(1), ...cut(-1)],
      ...flat(
        toned(glass, 0.86),
        [w, 0, d],
        [w, 0, -d],
        [w * 0.95, high * 0.82, -d * 0.55],
        [w * 0.95, high * 0.82, d * 0.55],
      ),
      ...flat(
        toned(glass, 0.86),
        [-w, 0, -d],
        [-w, 0, d],
        [-w * 0.95, high * 0.82, d * 0.55],
        [-w * 0.95, high * 0.82, -d * 0.55],
      ),
      // The opening near its top
      ...[-1, 1].flatMap((side) => put(block(glass, [0.018, 0.09, 0.044]), [side * 0.044, high * 0.82, 0])),
      ...put(block(0x86b4dc, [0.106, 0.022, 0.042]), [0, high * 0.82 + 0.085, 0]),
      ...flat(
        0x86b4dc,
        [-w, high * 0.82, d * 0.55],
        [w, high * 0.82, d * 0.55],
        [w, high * 0.82, -d * 0.55],
        [-w, high * 0.82, -d * 0.55],
      ),
      ...each(9, (n) =>
        put(block(0xbfe0f4, [2 * w * (1 - 0.005 * n), 0.004, 0.003]), [
          0,
          0.05 + 0.05 * n,
          d - (d * 0.45 * (0.05 + 0.05 * n)) / (high * 0.82) + 0.0005,
        ]),
      ),
    ];
  };
  return [
    ...ground(GRASS),
    ...strip(0x4aa8dc, 0.26, 0.4, TURN, 0.006),
    ...strip(0x8ed0f0, 0.02, 0.34, TURN, 0.008),
    ...strip(0xe9e2d2, 0.05, 0.25),
    ...put(twisted(), [0.23, 0, -0.2], 1.05),
    ...put(opener(), [0.06, 0, -0.27], 1, TURN),
    ...put(
      building(0xb7d3ea, [0.11, 0.3, 0.1], { across: 3, up: 7, share: 0.7, colour: 0x7fb4dc, top: WHITE }),
      [0.38, 0, 0.0],
      1,
      TURN,
    ),
    ...put(
      building(0xf0d6b0, [0.13, 0.17, 0.1], { across: 4, up: 4, share: 0.5, top: 0xc9714f }),
      [-0.37, 0, -0.12],
      1,
      TURN,
    ),
    ...put(pearl(), [-0.12, 0, 0.0], 1.12, 0.3),
    ...put(
      [
        ...block(0x8b4a3a, [0.18, 0.026, 0.05], { top: 0xf6e2a5 }),
        ...put(
          building(0xfff1cf, [0.12, 0.03, 0.036], { across: 5, up: 1, share: 0.6, colour: 0xe8443a, top: 0xe8443a }),
          [0, 0.026, 0],
        ),
      ],
      [0.0, 0.004, 0.37],
      1,
      TURN,
    ),
    ...trees(
      ["elm", "cherry"],
      [-0.43, 0.08, 0.15],
      [0.27, 0.08, 0.15],
      [0.12, 0.08, 0.13],
      [-0.27, 0.12, 0.13],
      [0.44, 0.13, 0.13],
    ),
  ];
};

// ---- Hong Kong

export const hongKong = (): Mesh => {
  const roll = dice(11);
  const glass = [0x6fa8d8, 0x8fd0e4, 0xe9e2d2, 0xf2b98a, 0x7f93b8, 0xb7d3ea];
  const towers = [
    [-0.33, -0.1, 0.24],
    [-0.23, -0.16, 0.34],
    [-0.12, -0.08, 0.28],
    [0.1, -0.15, 0.36],
    [0.21, -0.07, 0.27],
    [0.32, -0.12, 0.31],
    [-0.03, -0.18, 0.42],
  ] as const;
  /** Triangles on glass, and two masts. */
  const bankOfChina = (): Mesh => {
    const [a, high] = [0.055, 0.5];
    const line = (from: Vector, to: Vector) => bar(WHITE, from, to, 0.007);
    return [
      ...tower(0x4f86b8, [a, 0], [a, 0.36], [0.034, 0.44], [0.012, high], [0, high + 0.001]),
      ...[0, 1, 2].flatMap((n) => {
        const [low, up] = [0.12 * n, 0.12 * (n + 1)];
        const z = a + 0.002;
        return [
          line([-a, low, z], [a, up, z]),
          line([a, low, z], [-a, up, z]),
          line([z, low, a], [z, up, -a]),
          line([z, low, -a], [z, up, a]),
          line([-a, up, z], [a, up, z]),
        ].flat();
      }),
      ...[-0.007, 0.007].flatMap((x) => bar(WHITE, [x, high - 0.01, 0], [x, high + 0.12, 0], 0.005)),
    ];
  };
  return [
    ...ground(GRASS),
    ...put(
      rock(0x4fa04e, 12, 6, [0.27, 0], [0.19, 0.18, 0x5fb055], [0.09, 0.33, 0x74c05c], [0, 0.4]),
      [-0.12, 0, -0.29],
      [1.2, 1, 0.62],
    ),
    ...put(rock(0x4fa04e, 11, 15, [0.21, 0], [0.13, 0.16, 0x5fb055], [0, 0.29]), [0.22, 0, -0.3], [1, 1, 0.62]),
    ...strip(0x35b6e4, 0.42, 0.33, TURN, 0.006),
    ...strip(0x86dcf6, 0.02, 0.28, TURN, 0.008),
    ...put(
      [
        ...towers.flatMap(([x, z, high], i) =>
          put(
            building(glass[i % 6] as Colour, [0.085, high, 0.08], {
              across: 3,
              up: Math.round(high / 0.042),
              share: 0.66,
              colour: i % 2 ? 0xd5ecf8 : 0x4f7fb0,
              top: WHITE,
            }),
            [x, 0, z + 0.02 * roll()],
          ),
        ),
        ...put(bankOfChina(), [0.02, 0, 0.0]),
      ],
      [0, 0, 0.03],
      1,
      TURN,
    ),
    // An old boat with red sails
    ...put(
      [
        ...flat(0x7a4632, [-0.1, 0.006, 0.02], [0.08, 0.006, 0.02], [0.115, 0.05, 0.03], [-0.13, 0.06, 0.03]),
        ...flat(0x7a4632, [0.08, 0.006, -0.02], [-0.1, 0.006, -0.02], [-0.13, 0.06, -0.03], [0.115, 0.05, -0.03]),
        ...sheet(0xb87a52, [-0.13, 0.052, 0.03], [0.115, 0.046, 0.03], [0.115, 0.046, -0.03], [-0.13, 0.052, -0.03]),
        ...[
          [-0.08, 0.15, 0.62],
          [0.0, 0.21, 0.9],
          [0.075, 0.14, 0.56],
        ].flatMap(([x, y, size]) => {
          const [left, big] = [x as number, size as number];
          const high = 0.055 + (y as number) * 0.95;
          return [
            ...bar(0x5a3a2c, [left, 0.03, 0], [left, high + 0.03, 0], 0.006),
            ...sheet(
              0xe0402f,
              [left - 0.02 * big, 0.07, 0.006],
              [left + 0.075 * big, 0.076, 0.006],
              [left + 0.088 * big, 0.6 * high + 0.03, 0.006],
              [left + 0.04 * big, high + 0.02, 0.006],
              [left - 0.026 * big, high - 0.01, 0.006],
            ),
            ...each(3, (n) =>
              bar(
                0xffa07a,
                [left - 0.022 * big, 0.07 + ((high - 0.08) * (n + 1)) / 4, 0.008],
                [left + 0.08 * big, 0.075 + ((high - 0.08) * (n + 1)) / 4, 0.008],
                0.004,
              ),
            ),
          ];
        }),
      ],
      [0.05, 0.004, 0.31],
      1.3,
      -0.22,
    ),
    ...trees(["jungle", "elm"], [-0.43, 0.02, 0.14], [0.44, -0.06, 0.15]),
  ];
};

// ---- Kyoto

export const kyoto = (): Mesh => {
  const vermilion = 0xf05a36;
  const gate = (wide: number, high: number): Mesh => [
    ...[-1, 1].flatMap((side) => [
      ...put(turned(DARK, 9, [0.021, 0], [0.021, 0.026, vermilion], [0.0165, 0.027, vermilion], [0.0145, high]), [
        (side * wide) / 2,
        0,
        0,
      ]),
    ]),
    ...put(block(vermilion, [wide * 1.24, 0.024, 0.02]), [0, high * 0.74, 0]),
    ...put(block(vermilion, [0.02, high * 0.2, 0.014]), [0, high * 0.76, 0]),
    // The upper beam is bent, with a dark roof on it.
    ...each(8, (i) => {
      const at = (n: number): Vector => {
        const x = n / 4 - 1;
        return [0.76 * wide * x, high + 0.026 * x * x, 0];
      };
      const [[x, y], [x2, y2]] = [at(i), at(i + 1)];
      return [
        ...flat(
          vermilion,
          [x, y - 0.004, 0.014],
          [x2, y2 - 0.004, 0.014],
          [x2, y2 + 0.026, 0.014],
          [x, y + 0.026, 0.014],
        ),
        ...flat(DARK, [x, y + 0.026, 0.021], [x2, y2 + 0.026, 0.021], [x2, y2 + 0.04, 0.021], [x, y + 0.04, 0.021]),
        ...flat(0x56628a, [x, y + 0.04, 0.021], [x2, y2 + 0.04, 0.021], [x2, y2 + 0.04, -0.021], [x, y + 0.04, -0.021]),
      ];
    }),
  ];
  /** The Golden Pavilion, which can be seen twice: in the pond as well. */
  const pavilion = (): Mesh => {
    const gold = 0xffc93f;
    const storey = (y: number, wide: number, high: number, wall: Colour, roof: number) => [
      ...put(
        building(wall, [wide, high, wide * 0.8], {
          across: 5,
          up: 1,
          share: 0.62,
          colour: wall === gold ? 0xc98f2a : WHITE,
          margin: 0.03,
        }),
        [0, y, 0],
      ),
      ...put(block(toned(gold, 0.86), [wide * 1.16, 0.007, wide * 0.96]), [0, y, 0]),
      ...row(6, [-wide * 0.56, y, wide * 0.46], [wide * 0.56, y, wide * 0.46], () =>
        block(toned(gold, 0.8), [0.005, high, 0.005]),
      ),
      ...(roof ? put(curvedRoof(0x7c6a58, [wide * 1.42, 0.05, wide * 1.2], roof, 0.018), [0, y + high, 0]) : []),
    ];
    return [
      ...block(0xc9b89a, [0.3, 0.018, 0.25]),
      ...storey(0.018, 0.22, 0.075, 0x9a6a48, 0),
      ...storey(0.093, 0.22, 0.075, gold, 0.16),
      ...storey(0.192, 0.14, 0.065, gold, 0.01),
      ...put(
        [
          ...turned(GOLD, 6, [0.006, 0], [0.007, 0.03]),
          ...put(ball(GOLD, 6), [0, 0.04, 0], [0.016, 0.01, 0.007]),
          ...sheet(GOLD, [0.006, 0.042, 0], [0.034, 0.062, 0], [0.012, 0.052, 0]),
          ...sheet(GOLD, [-0.006, 0.042, 0], [-0.034, 0.066, 0], [-0.012, 0.054, 0]),
        ],
        [0, 0.3, 0],
      ),
    ];
  };
  return [
    ...ground(0x86c95a),
    ...put(rock(0x4f9a56, 11, 8, [0.24, 0], [0.16, 0.12, 0x5fae5c], [0, 0.2]), [-0.24, 0, -0.27], [1, 1, 0.62]),
    ...put(rock(0x4f9a56, 11, 3, [0.22, 0], [0.14, 0.1, 0x5fae5c], [0, 0.17]), [0.26, 0, -0.29], [1, 1, 0.6]),
    ...patch(0x3aa5c4, [0.12, 0.05], [0.31, 0.215], 0.007),
    ...patch(0x7fd0e2, [0.2, 0.16], [0.09, 0.012], 0.009),
    ...patch(0x86c95a, [0.36, 0.11], [0.04, 0.026], 0.012),
    ...put(pavilion(), [0.1, 0.004, -0.06], 1.22, TURN),
    // A row of gates leads up the hill.
    ...each(4, (i) =>
      put(gate(0.19 - 0.016 * i, 0.25 - 0.026 * i), [-0.28 - 0.028 * i, 0.012 * i, 0.19 - 0.075 * i], 1, 0.36),
    ),
    ...trees(
      ["redMaple", "maple"],
      [0.43, -0.07, 0.19],
      [-0.04, 0.35, 0.17],
      [0.3, 0.32, 0.15],
      [-0.43, 0.13, 0.15],
      [-0.1, -0.24, 0.18],
    ),
    ...put(
      [
        ...turned(
          0xb3aaa0,
          6,
          [0.02, 0],
          [0.01, 0.012],
          [0.009, 0.045],
          [0.022, 0.05],
          [0.022, 0.056, -0xffe08a],
          [0.017, 0.057, -0xffe08a],
          [0.017, 0.074, 0xb3aaa0],
          [0.034, 0.076, 0xb3aaa0],
          [0, 0.1],
        ),
      ],
      [0.12, 0, 0.33],
      1.15,
    ),
  ];
};

// ---- Taipei

export const taipei = (): Mesh => {
  const [glass, line] = [0x5fb8a6, 0xd6f3ea];
  /** Eight parts, one on the other like a stalk of bamboo: each opens up towards the sky. */
  const tower101 = (): Mesh => {
    const step = 0.053;
    const lines = (low: number, high: number, foot: number, top: number, count: number) =>
      twoSides(
        each(count, (i) => {
          const share = (i + 1) / (count + 1);
          const half = foot + (top - foot) * share;
          const y = low + (high - low) * share;
          return bar(line, [-half, y, half + 0.001], [half, y, half + 0.001], 0.0045);
        }),
      );
    return [
      ...tower(glass, [0.088, 0], [0.066, 0.19, line], [0.07, 0.193, line], [0.07, 0.2, glass], [0, 0.2001]),
      ...lines(0, 0.19, 0.088, 0.066, 6),
      ...each(8, (i) =>
        put(
          [
            ...tower(
              glass,
              [0.05, 0],
              [0.063, step - 0.007, line],
              [0.067, step - 0.005, line],
              [0.067, step],
              [0, step + 0.0001],
            ),
            ...lines(0, step - 0.007, 0.05, 0.063, 2),
            ...twoSides(put(ball(GOLD, 6), [0, step - 0.009, 0.066], [0.009, 0.009, 0.003])),
          ],
          [0, 0.2 + i * step, 0],
        ),
      ),
      ...put(
        [
          ...tower(
            glass,
            [0.044, 0],
            [0.04, 0.045, line],
            [0.044, 0.047, line],
            [0.044, 0.053, glass],
            [0.026, 0.054, glass],
            [0.024, 0.085, line],
            [0.012, 0.09],
            [0.01, 0.12],
            [0, 0.121],
          ),
          ...turned(0xe6ecf6, 6, [0.008, 0.12], [0.004, 0.17], [0, 0.225]),
        ],
        [0, 0.2 + 8 * step, 0],
      ),
    ];
  };
  /** A temple under roofs the colour of oranges, whose ridges are full of dragons. */
  const temple = (): Mesh => {
    const roof = 0xf07a2c;
    const ridge = (long: number, y: number) => [
      ...bar(0x2f9a7a, [-long / 2, y, 0], [long / 2, y, 0], 0.012),
      ...[-1, 1].flatMap((side) => [
        ...bar(0x2f7fe0, [(side * long) / 2, y, 0], [side * (long / 2 + 0.014), y + 0.034, 0], 0.008),
        ...bar(0xff5f57, [side * (long / 2 - 0.022), y, 0], [side * (long / 2 - 0.004), y + 0.022, 0], 0.007),
      ]),
      ...put(ball(0xff5f57, 6), [0, y + 0.017, 0], 0.011),
    ];
    return [
      ...block(0xe9e2d4, [0.31, 0.018, 0.17]),
      ...put(block(0xc23a34, [0.25, 0.075, 0.11]), [0, 0.018, -0.01]),
      ...row(6, [-0.125, 0.018, 0.068], [0.125, 0.018, 0.068], () => turned(0xd8443a, 6, [0.0075, 0], [0.0075, 0.078])),
      ...row(3, [-0.075, 0.018, 0.047], [0.075, 0.018, 0.047], () => block(0x6b2f2a, [0.036, 0.055, 0.003])),
      ...put(curvedRoof(roof, [0.35, 0.055, 0.21], 0.2, 0.034), [0, 0.094, 0]),
      ...put(block(0xc23a34, [0.18, 0.035, 0.06]), [0, 0.125, 0]),
      ...put(curvedRoof(roof, [0.25, 0.055, 0.135], 0.15, 0.032), [0, 0.158, 0]),
      ...ridge(0.15, 0.214),
      ...row(4, [-0.075, 0.074, 0.076], [0.075, 0.074, 0.076], () =>
        put(ball(-0xff4f45, 7), [0, 0, 0], [0.009, 0.011, 0.009]),
      ),
    ];
  };
  return [
    ...ground(0x8ed45c),
    ...put(rock(0x5fae52, 11, 7, [0.23, 0], [0.16, 0.1, 0x6fbf58], [0, 0.19]), [-0.27, 0, -0.26], [1, 1, 0.7]),
    ...put(rock(0x5fae52, 11, 15, [0.22, 0], [0.15, 0.09, 0x6fbf58], [0, 0.17]), [0.28, 0, -0.27], [1, 1, 0.7]),
    ...strip(0xcdd3dd, 0.13, 0.27),
    ...put(tower101(), [0.13, 0, -0.14], 1.04, TURN),
    ...put(
      [
        ...put(building(0xf0d9b8, [0.1, 0.17, 0.1], { across: 3, up: 4, share: 0.5, top: 0xb9c4d4 }), [0.33, 0, -0.06]),
        ...put(
          building(0xc9d8e6, [0.1, 0.22, 0.1], { across: 3, up: 5, share: 0.6, colour: 0x7fb4dc, top: WHITE }),
          [-0.08, 0, -0.24],
        ),
        ...put(temple(), [-0.13, 0, 0.09], 1.04),
        ...put(car(0xffc53d, 0xffc53d), [-0.02, 0.005, 0.275]),
        ...put([...stall(0xe8443a, 0xffd23f), ...put(stall(0x2f7fe0, 0xff8a3c), [0.125, 0, 0])], [0.23, 0.005, 0.16]),
      ],
      [0, 0, 0],
      1,
      TURN,
    ),
    ...bunting([-0.35, 0.17, 0.3], [-0.03, 0.17, 0.42], 8, [-0xff5f45, -0xffb53c], 0.03),
    ...[
      [-0.35, 0.3],
      [-0.03, 0.42],
    ].flatMap(([x, z]) => put(turned(0x8b5a3c, 6, [0.007, 0], [0.006, 0.18]), [x as number, 0, z as number])),
    ...trees(["palm", "jungle", "bush"], [0.43, 0.09, 0.18], [-0.45, 0.07, 0.15], [0.18, 0.44, 0.1], [0.38, 0.2, 0.13]),
  ];
};
