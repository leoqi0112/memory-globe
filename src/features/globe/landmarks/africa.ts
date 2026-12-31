import { ball, bar, block, type Colour, dice, each, flat, type Mesh, put, turned } from "../kit";
import type { Vector } from "../sphere";
import {
  building,
  camel,
  DARK,
  GRASS,
  ground,
  patch,
  SAND,
  strip,
  TURN,
  toned,
  tower,
  trees,
  twoSides,
  WHITE,
} from "./parts";
import { roundTower } from "./town-parts";

// ---- Cairo

/** Layer upon layer of stones, and on one of them a rest of its smooth white coat. */
function pyramid(wide: number, high: number, layers: number, coat = 0): Mesh {
  const [light, dark] = [0xf2c878, 0xe2ae5d];
  const step = high / layers;
  const covered = Math.round(layers * coat);
  return [
    ...each(layers - covered, (i) => {
      const [low, up] = [1 - i / layers, 1 - (i + 0.62) / layers];
      return put(block(i % 2 ? light : dark, [wide * low, step, wide * low], { top: light, narrow: up / low }), [
        0,
        i * step,
        0,
      ]);
    }),
    ...(covered
      ? put(tower(0xfff3d6, [0.54 * wide * (covered / layers), 0], [0, covered * step * 1.02]), [
          0,
          high - covered * step,
          0,
        ])
      : []),
  ];
}

/** It lies there and looks at us. */
function sphinx(): Mesh {
  const stone = 0xe8b468;
  const shade = toned(stone, 0.86);
  return [
    ...put(block(stone, [0.12, 0.085, 0.27], { narrow: 0.86 }), [0, 0, -0.06]),
    ...put(ball(stone, 8, true), [0, 0.05, -0.16], [0.066, 0.06, 0.055]),
    ...[-1, 1].flatMap((side) =>
      put(block(stone, [0.036, 0.036, 0.2], { top: toned(stone, 1.04) }), [0.044 * side, 0, 0.15]),
    ),
    ...put(block(stone, [0.1, 0.1, 0.07], { narrow: 0.8 }), [0, 0.03, 0.055]),
    // The headdress with its stripes, and the face
    ...put(
      flat(
        shade,
        [-0.066, 0, 0],
        [0.066, 0, 0],
        [0.05, 0.07, 0],
        [0.03, 0.105, 0],
        [-0.03, 0.105, 0],
        [-0.05, 0.07, 0],
      ),
      [0, 0.1, 0.066],
    ),
    ...put(block(shade, [0.13, 0.06, 0.05], { narrow: 0.86 }), [0, 0.1, 0.04]),
    ...put(block(shade, [0.106, 0.05, 0.05], { narrow: 0.62 }), [0, 0.16, 0.04]),
    ...put(block(stone, [0.062, 0.07, 0.05], { narrow: 0.95 }), [0, 0.115, 0.062]),
    ...each(3, (i) => put(block(0x7fa6d8, [0.124 - 0.008 * i, 0.008, 0.052]), [0, 0.112 + 0.017 * i, 0.041])),
    ...[-1, 1].flatMap((side) => put(block(DARK, [0.012, 0.009, 0.004]), [0.014 * side, 0.158, 0.087])),
    ...put(block(shade, [0.024, 0.006, 0.004]), [0, 0.132, 0.087]),
  ];
}

export const cairo = (): Mesh => [
  ...ground(SAND, 0xcf9a55),
  ...strip(0xffe9b4, 0.12, 0.3),
  ...put(pyramid(0.48, 0.4, 9, 0.3), [0.15, 0, -0.17], 1, TURN),
  ...put(pyramid(0.46, 0.36, 9), [-0.2, 0, -0.07], 1, TURN),
  ...put(pyramid(0.18, 0.15, 5), [0.38, 0, 0.05], 1, TURN),
  ...put(sphinx(), [0.09, 0, 0.23], 1.02, -0.5),
  ...put(camel(), [-0.27, 0, 0.33], 1.08, -0.2),
  ...trees(["datePalm"], [-0.41, 0.17, 0.22], [-0.35, 0.24, 0.17], [0.36, 0.26, 0.2]),
];

// ---- Cape Town

/** The mountain with the flat top, and the cloud that lies on it like a tablecloth. */
function tableMountain(): Mesh {
  const roll = dice(5);
  const [cliff, dark, slope, high] = [0xb1a9c0, 0x988fae, 0x7ebf58, 0x9ccb62];
  // Its outline seen from above, with buttresses and the clefts between them
  const count = 34;
  const outline = Array.from({ length: count }, (_, i): [number, number, boolean] => {
    const angle = (i / count) * 2 * Math.PI;
    const isCleft = i % 2 === 1;
    const [x, z] = [Math.cos(angle), -Math.sin(angle)];
    const square = (part: number, power: number) => Math.sign(part) * Math.abs(part) ** power;
    const inward = isCleft ? 0.88 - 0.05 * roll() : 1 - 0.04 * roll();
    return [0.42 * square(x, 0.55) * inward, 0.125 * square(z, 0.75) * inward, isCleft];
  });
  const at = ([x, z]: [number, number, boolean], wide: number, y: number): Vector => [
    x * wide,
    y,
    z * (1 + 2.4 * (wide - 1)),
  ];
  const edge = (i: number) => outline[i % count] as [number, number, boolean];
  const wall = each(count, (i) => {
    const [a, b] = [edge(i), edge(i + 1)];
    const rock = a[2] ? cliff : dark;
    return [
      ...flat(
        slope,
        at(a, 1.24, 0),
        at(b, 1.24, 0),
        at(b, 1.06, 0.13 + (b[2] ? 0.035 : 0)),
        at(a, 1.06, 0.13 + (a[2] ? 0.035 : 0)),
      ),
      ...flat(
        rock,
        at(a, 1.06, 0.13 + (a[2] ? 0.035 : 0)),
        at(b, 1.06, 0.13 + (b[2] ? 0.035 : 0)),
        at(b, 1, 0.34),
        at(a, 1, 0.34),
      ),
      ...flat(high, [0, 0.35, 0], at(a, 1, 0.34), at(b, 1, 0.34)),
    ];
  });
  /** A lower mountain beside it: green below, and rock on its top. */
  const peak = (colour: Colour, wide: number, tall: number, seed: number) => {
    const own = dice(seed);
    const ring = Array.from({ length: 9 }, (_, i) => {
      const angle = ((i + 0.4 * own()) / 9) * 2 * Math.PI;
      return [Math.cos(angle) * (0.85 + 0.3 * own()), -Math.sin(angle) * (0.7 + 0.3 * own())] as [number, number];
    });
    const point = (i: number, size: number, y: number): Vector => {
      const [x, z] = ring[i % 9] as [number, number];
      return [x * wide * size, y * tall, z * wide * size];
    };
    return each(9, (i) => [
      ...flat(slope, point(i, 1, 0), point(i + 1, 1, 0), point(i + 1, 0.55, 0.52), point(i, 0.55, 0.52)),
      ...flat(i % 2 ? colour : cliff, point(i, 0.55, 0.52), point(i + 1, 0.55, 0.52), [0.02 * wide, tall, 0]),
    ]);
  };
  const puff = (x: number, y: number, z: number, wide: number, tall: number) =>
    put(ball(WHITE, 9), [x, y, z], [wide, tall, 0.72 * wide]);
  return [
    ...wall,
    ...put(peak(dark, 0.16, 0.36, 3), [-0.36, 0, 0.05]),
    ...put(peak(dark, 0.13, 0.27, 8), [0.38, 0, 0.1]),
    ...[
      ...puff(-0.24, 0.365, -0.01, 0.12, 0.045),
      ...puff(-0.08, 0.38, 0, 0.14, 0.055),
      ...puff(0.1, 0.372, 0.01, 0.13, 0.05),
      ...puff(0.25, 0.36, 0.01, 0.1, 0.04),
    ],
    // It flows down over the edge.
    ...[
      ...puff(-0.15, 0.335, 0.105, 0.075, 0.04),
      ...puff(0.02, 0.33, 0.12, 0.085, 0.045),
      ...puff(0.17, 0.335, 0.11, 0.07, 0.038),
      ...puff(0.06, 0.29, 0.135, 0.045, 0.035),
    ],
  ];
}

/** One of the bright houses on the slope of Signal Hill. */
const brightHouse = (wall: Colour): Mesh => {
  const pane = (colour: Colour, x: number, y: number, w: number, h: number, z: number) =>
    flat(colour, [x - w, y, z], [x + w, y, z], [x + w, y + h, z], [x - w, y + h, z]);
  return [
    ...block(wall, [0.125, 0.105, 0.11]),
    ...put(block(WHITE, [0.135, 0.014, 0.12], { top: toned(wall, 1.12) }), [0, 0.104, 0]),
    ...put(block(wall, [0.05, 0.022, 0.012]), [0, 0.117, 0.05]),
    ...pane(WHITE, 0.034, 0.042, 0.019, 0.044, 0.056),
    ...pane(DARK, 0.034, 0.046, 0.014, 0.036, 0.057),
    ...pane(WHITE, -0.03, 0, 0.02, 0.078, 0.056),
    ...pane(toned(wall, 0.6), -0.03, 0, 0.014, 0.07, 0.057),
    ...put(twoSides([], pane(WHITE, 0, 0.042, 0.019, 0.044, 0.0635)), [0, 0, 0]),
    ...put(twoSides([], pane(DARK, 0, 0.046, 0.014, 0.036, 0.0645)), [0, 0, 0]),
  ];
};

export const capeTown = (): Mesh => [
  ...ground(GRASS),
  ...strip(0xffecb8, 0.09, 0.32, TURN, 0.004),
  ...strip(0x54c8f3, 0.2, 0.44, TURN, 0.007),
  ...strip(0xd4d8e2, 0.075, 0.24),
  ...put(tableMountain(), [0, 0, -0.15], [1.04, 1.3, 1.2], 0.03),
  ...put(
    each(5, (i) =>
      put(brightHouse([0xff86ad, 0x3cc8cf, 0xffd23f, 0x8fd453, 0xff9150][i] as Colour), [-0.29 + 0.138 * i, 0, 0.0]),
    ),
    [0.02, 0, 0.13],
    1.04,
    TURN,
  ),
  // The lighthouse at Green Point
  ...put(
    [
      ...each(4, (i) =>
        put(tower(i % 2 ? WHITE : 0xee4f45, [0.026 - 0.002 * i, 0], [0.024 - 0.002 * i, 0.045]), [0, 0.045 * i, 0]),
      ),
      ...put(turned(-0xffe08a, 7, [0.015, 0], [0.015, 0.026], [0, 0.045]), [0, 0.18, 0]),
    ],
    [0.4, 0, 0.24],
    1,
    TURN,
  ),
  ...trees(["palm", "gum"], [-0.44, 0.13, 0.16], [0.46, 0.08, 0.14]),
];

// ---- Nairobi

/** A giraffe that looks to the right. */
const giraffe = (): Mesh => {
  const [fur, spots] = [0xf6c65a, 0xb9743c];
  const spot = (x: number, y: number, z: number, size = 0.0085) =>
    [-1, 1].flatMap((side) => put(ball(spots, 5), [x, y, side * z], [size, size, 0.004]));
  return [
    ...put(ball(fur, 9), [0, 0.122, 0], [0.044, 0.027, 0.022]),
    ...[-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z) => bar(fur, [0.03 * x, 0.12, 0.011 * z], [0.033 * x, 0, 0.012 * z], 0.0105)),
    ),
    ...bar(fur, [0.03, 0.128, 0], [0.068, 0.25, 0], 0.0185),
    ...bar(spots, [0.022, 0.14, 0], [0.058, 0.255, 0], 0.006),
    ...put(block(fur, [0.042, 0.018, 0.017], { narrow: 0.86 }), [0.08, 0.246, 0]),
    ...put(block(spots, [0.012, 0.012, 0.014]), [0.099, 0.247, 0]),
    ...[-1, 1].flatMap((z) => [
      ...bar(spots, [0.068, 0.26, 0.004 * z], [0.066, 0.278, 0.005 * z], 0.0045),
      ...put(ball(fur, 5), [0.062, 0.262, 0.013 * z], [0.005, 0.005, 0.008]),
    ]),
    ...bar(spots, [-0.042, 0.128, 0], [-0.052, 0.085, 0], 0.005),
    ...[
      spot(-0.022, 0.13, 0.0205),
      spot(0.0, 0.12, 0.022),
      spot(0.02, 0.13, 0.0205),
      spot(-0.008, 0.14, 0.017, 0.007),
      spot(0.016, 0.109, 0.0195, 0.007),
    ].flat(),
    ...[spot(0.042, 0.164, 0.0085, 0.0065), spot(0.05, 0.19, 0.0085, 0.006), spot(0.058, 0.215, 0.0085, 0.0055)].flat(),
  ];
};

const zebra = (): Mesh => [
  ...put(ball(WHITE, 8), [0, 0.056, 0], [0.036, 0.02, 0.018]),
  ...[-1, 1].flatMap((z) =>
    each(5, (i) =>
      bar(0x2f3650, [-0.022 + 0.011 * i, 0.042, 0.0165 * z], [-0.024 + 0.011 * i, 0.07, 0.0135 * z], 0.0045),
    ),
  ),
  ...[-1, 1].flatMap((x) =>
    [-1, 1].flatMap((z) =>
      bar(x * z > 0 ? WHITE : 0x2f3650, [0.022 * x, 0.05, 0.008 * z], [0.024 * x, 0, 0.009 * z], 0.0075),
    ),
  ),
  ...bar(WHITE, [0.026, 0.06, 0], [0.046, 0.088, 0], 0.013),
  ...bar(0x2f3650, [0.02, 0.07, 0], [0.04, 0.098, 0], 0.005),
  ...put(block(WHITE, [0.027, 0.012, 0.011]), [0.054, 0.082, 0]),
  ...put(block(0x2f3650, [0.007, 0.01, 0.01]), [0.067, 0.082, 0]),
];

export const nairobi = (): Mesh => [
  ...ground(0xd9c65c, 0xb8794a),
  ...patch(0x8ecb58, [0, -0.2], [0.42, 0.2], 0.003),
  ...strip(0xcfae74, 0.05, 0.2, TURN),
  // The city begins where the national park ends.
  ...put(
    [
      ...put(roundTower(), [0.05, 0, -0.17], 1.12),
      ...put(
        building(0x7fc0dc, [0.09, 0.4, 0.09], { across: 3, up: 9, share: 0.66, colour: 0xd4eef8, top: WHITE }),
        [-0.1, 0, -0.22],
      ),
      ...put(tower(0x7fc0dc, [0.047, 0], [0, 0.09]), [-0.1, 0.4, -0.22]),
      ...put(building(0xf3dfc0, [0.11, 0.24, 0.1], { across: 4, up: 5, share: 0.5, top: 0xe6c9a0 }), [-0.23, 0, -0.13]),
      ...put(
        building(0xc9694b, [0.1, 0.16, 0.1], { across: 3, up: 3, share: 0.5, colour: 0xf4ead8, top: 0xe08a68 }),
        [-0.36, 0, -0.1],
      ),
      ...put(building(0xe6ecf4, [0.1, 0.27, 0.1], { across: 3, up: 6, share: 0.6, top: WHITE }), [0.37, 0, -0.12]),
    ],
    [0, 0, 0],
    1,
    TURN,
  ),
  ...put(giraffe(), [-0.21, 0, 0.23], 1.12, -0.25),
  ...put(giraffe(), [-0.05, 0, 0.32], 0.86, Math.PI + 0.35),
  ...put(zebra(), [0.17, 0, 0.29], 1.25, -0.3),
  ...put(zebra(), [0.27, 0, 0.35], 1.1, Math.PI - 0.2),
  ...trees(["acacia"], [-0.37, 0.12, 0.22], [0.35, 0.13, 0.2], [0.1, 0.43, 0.12], [-0.33, 0.33, 0.13]),
  ...trees(["shrub", "bush"], [-0.09, 0.42, 0.09], [0.44, 0.02, 0.12], [-0.44, 0.24, 0.1], [0.02, 0.17, 0.1]),
];
