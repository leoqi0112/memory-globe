import {
  around,
  ball,
  block,
  type Colour,
  dice,
  each,
  faceted,
  flat,
  gable,
  type Mesh,
  put,
  sheet,
  turned,
} from "./kit";
import { MOUNTAINS } from "./mountains";
import type { Vector } from "./sphere";

// ---- Trees

const TRUNK = 0xa06a3c;

/** A crown of several balls, the lower ones darker than those on top. */
const crown = (balls: [colour: Colour, at: Vector, size: Vector][]) =>
  balls.flatMap(([colour, at, size]) => put(ball(colour, 7), at, size));

const oak = (dark: Colour, middle: Colour, bright: Colour, trunk = TRUNK): Mesh => [
  ...turned(trunk, 5, [0.085, 0], [0.06, 0.44]),
  ...crown([
    [dark, [-0.17, 0.5, 0.06], [0.26, 0.23, 0.25]],
    [dark, [0.19, 0.48, 0.02], [0.25, 0.22, 0.25]],
    [middle, [0.02, 0.62, 0.02], [0.31, 0.29, 0.3]],
    [bright, [-0.03, 0.82, -0.02], [0.21, 0.19, 0.21]],
  ]),
];

const elm = (dark: Colour, bright: Colour, trunk = TRUNK): Mesh => [
  ...turned(trunk, 5, [0.07, 0], [0.05, 0.36]),
  ...crown([
    [dark, [0, 0.55, 0], [0.31, 0.27, 0.31]],
    [bright, [0.01, 0.72, 0], [0.25, 0.3, 0.25]],
  ]),
];

const spire = (colour: Colour, wide: number, high: number): Mesh => [
  ...turned(TRUNK, 4, [0.05, 0], [0.05, 0.18]),
  ...turned(colour, 7, [0, 0.1], [wide, 0.3], [0.86 * wide, 0.55 * high], [0.4 * wide, 0.85 * high], [0, high]),
];

/** A fir with so many skirts, each with or without snow on it. */
function fir(colours: Colour[], wide: number, high: number, snow = 0): Mesh {
  const step = (high - 0.16) / (colours.length + 0.5);
  return [
    ...turned(0x8a5a36, 4, [0.06, 0], [0.06, 0.24]),
    ...colours.flatMap((colour, i) => {
      const [low, size] = [0.16 + i * step, wide * (1 - (0.72 * i) / colours.length)];
      const tall = 1.55 * step;
      return [
        ...faceted(colour, 7, [size, low], [0, low + tall]),
        ...(snow ? faceted(0xf4f9ff, 7, [snow * size, low + (1 - snow) * tall + 0.015], [0, low + tall + 0.02]) : []),
      ];
    }),
  ];
}

/** A long bare trunk with a flat crown, as pines have it that stand close together. */
const tallPine: Mesh = [
  ...turned(0xc77f4a, 5, [0.065, 0], [0.045, 0.74]),
  ...crown([
    [0x2f7f55, [-0.15, 0.76, 0.05], [0.23, 0.12, 0.2]],
    [0x3a8f61, [0.15, 0.85, 0], [0.24, 0.13, 0.21]],
    [0x4ea46f, [-0.01, 1.0, -0.02], [0.2, 0.14, 0.19]],
  ]),
];

/** Leaves that hang down all around from the top of a trunk. */
function fronds(colour: Colour, count: number, long: number): Mesh {
  return each(count, (i) => {
    const middle: Vector = [0, 0, 0];
    const turn = i + (i % 2) * 0.12;
    const [bend, tip] = [around(turn, count, 0.52 * long, 0.13), around(turn, count, long, -0.24 - 0.08 * (i % 2))];
    const [left, right] = [around(turn + 0.42, count, 0.56 * long, 0), around(turn - 0.42, count, 0.56 * long, 0)];
    return [
      ...[...sheet(colour, middle, bend, left), ...sheet(colour, bend, tip, left)],
      ...[...sheet(colour, middle, right, bend), ...sheet(colour, bend, right, tip)],
    ];
  });
}

const coconutPalm: Mesh = [
  ...turned(0xb07b47, 5, [0.075, 0], [0.055, 0.42]),
  ...put(turned(0xa87342, 5, [0.055, 0], [0.045, 0.4]), [0.05, 0.38, 0]),
  ...put(turned(0x9c6a3c, 5, [0.045, 0], [0.04, 0.26]), [0.11, 0.74, 0]),
  ...put(fronds(0x4cb552, 7, 0.52), [0.13, 1.0, 0]),
  ...put(ball(0x8a5a33, 5), [0.18, 0.95, 0.07], 0.05),
  ...put(ball(0x8a5a33, 5), [0.07, 0.95, 0.06], 0.05),
];

const datePalm: Mesh = [
  ...turned(0xa9794a, 6, [0.1, 0], [0.07, 0.14], [0.075, 0.6], [0.09, 0.7]),
  ...put(fronds(0x5aa84a, 8, 0.44), [0, 0.74, 0]),
  ...put(fronds(0x74bd55, 5, 0.3), [0, 0.8, 0], 1, 0.4),
];

const acacia: Mesh = [
  ...turned(0x9a6b42, 5, [0.07, 0], [0.05, 0.36]),
  ...put(turned(0x9a6b42, 4, [0.045, 0], [0.03, 0.3]), [0.05, 0.3, 0], 1, 0),
  ...crown([
    [0x86a63c, [-0.14, 0.58, 0.03], [0.4, 0.12, 0.33]],
    [0xa1bd4a, [0.13, 0.7, -0.03], [0.4, 0.13, 0.33]],
  ]),
];

const baobab: Mesh = [
  ...turned(0xb58d6b, 8, [0.2, 0], [0.17, 0.16], [0.19, 0.4], [0.1, 0.64]),
  ...each(5, (i) => put(ball(i % 2 ? 0x7fae45 : 0x97c054, 6), around(i, 5, 0.24, 0.76), [0.16, 0.1, 0.16])),
  ...put(ball(0xa5cb5c, 6), [0, 0.84, 0], [0.17, 0.11, 0.17]),
];

const gumTree: Mesh = [
  ...turned(0xe6d9c6, 5, [0.055, 0], [0.04, 0.5]),
  ...put(turned(0xe6d9c6, 4, [0.03, 0], [0.02, 0.3]), [0.05, 0.36, 0]),
  ...crown([
    [0x7ba66a, [-0.15, 0.62, 0.03], [0.21, 0.14, 0.2]],
    [0x8fb87a, [0.17, 0.7, 0], [0.22, 0.15, 0.21]],
    [0xa0c789, [-0.01, 0.86, -0.02], [0.21, 0.14, 0.2]],
  ]),
];

const kapok: Mesh = [
  ...turned(0xa98a68, 5, [0.1, 0], [0.05, 0.12], [0.045, 0.72]),
  ...crown([
    [0x2f9449, [-0.18, 0.76, 0.05], [0.3, 0.17, 0.27]],
    [0x38a650, [0.18, 0.8, 0], [0.31, 0.18, 0.28]],
    [0x52b95c, [0, 0.94, -0.03], [0.28, 0.16, 0.26]],
  ]),
];

/** A tree of the rainforest in full bloom, higher than those around it. */
const blossoming = (dark: Colour, middle: Colour, bright: Colour): Mesh => [
  ...turned(0x8c6440, 5, [0.08, 0], [0.05, 0.58]),
  ...crown([
    [0x2c8d47, [0, 0.55, 0.05], [0.27, 0.13, 0.25]],
    [dark, [-0.17, 0.72, 0.05], [0.26, 0.18, 0.24]],
    [middle, [0.17, 0.77, 0], [0.27, 0.2, 0.25]],
    [bright, [-0.01, 0.94, -0.02], [0.24, 0.17, 0.23]],
  ]),
];

const banana: Mesh = [
  ...turned(0xa3b45c, 5, [0.07, 0], [0.05, 0.36]),
  ...put(fronds(0x4fb04a, 6, 0.44), [0, 0.38, 0]),
  ...put(fronds(0x82cf5c, 4, 0.3), [0, 0.47, 0], [1, 1.6, 1], 0.5),
];

const jungleTree: Mesh = [
  ...turned(0x8c6440, 5, [0.09, 0], [0.07, 0.36]),
  ...crown([
    [0x258244, [-0.2, 0.42, 0.1], [0.28, 0.23, 0.26]],
    [0x2c8d47, [0.22, 0.46, 0.05], [0.28, 0.24, 0.27]],
    [0x37a04c, [0, 0.64, 0], [0.34, 0.27, 0.32]],
    [0x4cb356, [-0.05, 0.83, -0.03], [0.2, 0.16, 0.2]],
  ]),
];

const armOfCactus = (length: number) =>
  turned(0x4fae63, 6, [0.07, 0], [0.07, length], [0.045, length + 0.06], [0, length + 0.08]);

const saguaro: Mesh = [
  ...turned(0x4fae63, 7, [0.11, 0], [0.12, 0.4], [0.115, 0.8], [0.07, 0.92], [0, 0.95]),
  ...[...put(armOfCactus(0.3), [0.25, 0.36, 0]), ...put(armOfCactus(0.24), [-0.24, 0.26, 0])],
  ...put(ball(0x4fae63, 6), [0.17, 0.36, 0], [0.12, 0.07, 0.07]),
  ...put(ball(0x4fae63, 6), [-0.16, 0.26, 0], [0.12, 0.07, 0.07]),
];

const barrelCactus: Mesh = [
  ...put(ball(0x5fbb6d, 8), [0, 0.17, 0], [0.2, 0.2, 0.2]),
  ...put(ball(0x4fae63, 8), [0.26, 0.11, 0.1], [0.13, 0.13, 0.13]),
  ...put(ball(0xff7fae, 5), [0.02, 0.38, 0.02], [0.07, 0.05, 0.07]),
];

const bush: Mesh = [
  ...put(ball(0x6fae46, 6), [-0.1, 0.1, 0.02], [0.17, 0.15, 0.16]),
  ...put(ball(0x86c153, 6), [0.1, 0.09, 0.05], [0.14, 0.12, 0.14]),
];

const shrub: Mesh = [
  ...put(ball(0xa3a94c, 6), [-0.08, 0.08, 0], [0.14, 0.12, 0.13]),
  ...put(ball(0xb9bb5c, 6), [0.1, 0.06, 0.05], [0.11, 0.09, 0.11]),
];

// ---- Farms

/** Rows of what grows on a field. */
const field = (soil: Colour, dark: Colour, bright: Colour): Mesh => [
  ...block(soil, [1.24, 0.04, 0.9]),
  ...each(5, (i) => put(block(dark, [1.12, 0.1, 0.13], { top: bright, narrow: 0.9 }), [0, 0.04, (i - 2) * 0.172])),
];

/** A roll of hay that lies on its side. */
function bale(at: Vector, turn: number): Mesh {
  const [sides, radius, half] = [9, 0.16, 0.12];
  const edge = (i: number, x: number, size = radius): Vector => {
    const [down, , aside] = around(i, sides, size, 0);
    return [x, radius - down, aside];
  };
  const end = (colour: Colour, x: number, size: number) =>
    flat(colour, ...Array.from({ length: sides }, (_, i) => edge(x > 0 ? i : -i, x, size)));
  const roll = [
    ...each(sides, (i) => flat(0xe3b045, edge(i, -half), edge(i + 1, -half), edge(i + 1, half), edge(i, half))),
    ...[-half, half].flatMap((x) => [...end(0xffdf86, x, radius), ...end(0xe9bb55, 1.02 * x, 0.55 * radius)]),
  ];
  return put(roll, at, 1, turn);
}
const hayBales: Mesh = [...bale([-0.16, 0, -0.06], 0.5), ...bale([0.2, 0, -0.02], -0.5), ...bale([0.0, 0, 0.26], 0.2)];

const barn: Mesh = [
  ...block(0xcf4a38, [0.62, 0.34, 0.44]),
  ...put(gable(0x7d8797, 0xcf4a38, [0.68, 0.24, 0.52]), [0, 0.34, 0]),
  ...put(block(0xfaf3e6, [0.2, 0.25, 0.02]), [0, 0, 0.225]),
  ...put(block(0x8c3427, [0.15, 0.21, 0.02]), [0, 0, 0.24]),
  ...put(turned(0xe3e7ee, 9, [0.12, 0], [0.12, 0.58, 0x9aa5b5], [0.08, 0.68], [0, 0.72]), [0.46, 0, -0.08]),
];

// ---- Stones

/** A stone with flat faces, none of which is like another. */
function stone(seed: number, colour: Colour): Mesh {
  const roll = dice(seed);
  const [low, high] = [
    Array.from({ length: 6 }, (_, i) => around(i + 0.3 * roll(), 6, 0.8 + 0.35 * roll(), 0)),
    Array.from({ length: 6 }, (_, i) => around(i + 0.3 * roll(), 6, 0.5 + 0.3 * roll(), 0.55 + 0.35 * roll())),
  ];
  const top: Vector = [0.1 * roll(), 0.95, 0.1 * roll()];
  return each(6, (i) => {
    const [a, b] = [low[i] as Vector, low[(i + 1) % 6] as Vector];
    const [c, d] = [high[(i + 1) % 6] as Vector, high[i] as Vector];
    return [...flat(colour, a, b, c), ...flat(colour, a, c, d), ...flat(colour, d, c, top)];
  });
}

const stones = (colour: Colour, second: Colour): Mesh => [
  ...put(stone(3, colour), [-0.1, 0, 0], [0.22, 0.24, 0.2]),
  ...put(stone(5, second), [0.18, 0, 0.1], [0.14, 0.13, 0.13]),
  ...put(stone(8, colour), [0.08, 0, -0.16], [0.11, 0.11, 0.1]),
];

// ---- On the water

/** A line that is thick in its middle and lies flat on the water. */
function stroke(colour: Colour, from: number, to: number, thick: number, shape: (x: number) => number): Mesh {
  const steps = Math.max(Math.round((to - from) * 9), 4);
  const at = (i: number, side: number): Vector => {
    const share = i / steps;
    const x = from + (to - from) * share;
    return [x, 0, shape(x) + side * thick * Math.sin(share * Math.PI) ** 0.7];
  };
  return each(steps, (i) => flat(colour, at(i, 1), at(i + 1, 1), at(i + 1, -1), at(i, -1)));
}

const FOAM = 0xffffff;
const RIPPLE = 0xa8def9;
const bows = (often: number, high: number) => (x: number) => high * Math.abs(Math.sin(x * often * Math.PI));

const sail = (colour: Colour, stripe: Colour): Mesh => [
  ...sheet(colour, [0.05, 0.3, 0], [0.54, 0.36, 0], [0.05, 1.18, 0]),
  ...sheet(stripe, [0.05, 0.3, 0.01], [0.54, 0.36, 0.01], [0.42, 0.56, 0.01], [0.05, 0.52, 0.01]),
  ...sheet(colour, [-0.04, 1.02, 0], [-0.42, 0.32, 0], [-0.04, 0.32, 0]),
];

/** A hull that is pointed at both ends, or square behind. */
const hull = (colour: Colour, edge: Colour, long: number, wide: number, high: number, isSquare: boolean): Mesh => {
  const outline: [number, number][] = [
    [-long, isSquare ? 0.8 * wide : 0],
    [-0.7 * long, wide],
    [0.45 * long, wide],
    [long, 0],
    [0.45 * long, -wide],
    [-0.7 * long, -wide],
    ...(isSquare ? ([[-long, -0.8 * wide]] as [number, number][]) : []),
  ];
  const at = ([x, z]: [number, number], size: number, y: number): Vector => [x * size, y, z * size];
  return [
    ...outline.flatMap((point, i) => {
      const next = outline[(i + 1) % outline.length] as [number, number];
      return [
        ...flat(colour, at(point, 0.8, 0), at(next, 0.8, 0), at(next, 0.95, 0.72 * high), at(point, 0.95, 0.72 * high)),
        ...flat(edge, at(point, 0.95, 0.72 * high), at(next, 0.95, 0.72 * high), at(next, 1, high), at(point, 1, high)),
      ];
    }),
    ...flat(0xd9b98a, ...outline.map((point) => at(point, 1, high))),
  ];
};

const wake: Mesh = [
  ...stroke(FOAM, -0.75, 0.55, 0.035, (x) => 0.22 + 0.05 * x),
  ...stroke(FOAM, -1.05, -0.5, 0.03, (x) => 0.02 + 0.1 * x),
];

const sailingBoat = (body: Colour, stripe: Colour): Mesh => [
  ...hull(body, 0xffffff, 0.48, 0.17, 0.2, false),
  ...turned(0x9b6b43, 4, [0.02, 0.18], [0.015, 1.24]),
  ...sail(0xffffff, stripe),
  ...wake,
];

const freighter: Mesh = [
  ...hull(0x2f4f86, 0xd9463d, 0.78, 0.19, 0.22, true),
  ...each(8, (i) => {
    const colours = [0xfb8c4a, 0xffc53d, 0x2f7fe0, 0x63d154, 0xf2f4fa] as const;
    const [x, z] = [-0.24 + 0.2 * Math.floor(i / 2), i % 2 ? 0.075 : -0.085];
    const colour = colours[(i * 3) % 5] as Colour;
    return [
      ...put(block(colour, [0.18, 0.13, 0.14]), [x, 0.22, z]),
      ...(i % 3 ? put(block(colours[(i + 1) % 5] as Colour, [0.18, 0.13, 0.14]), [x, 0.35, z]) : []),
    ];
  }),
  ...put(block(0xffffff, [0.16, 0.34, 0.3], { top: 0xe3e8f3 }), [-0.55, 0.2, 0]),
  ...put(block(0x33415f, [0.165, 0.05, 0.31]), [-0.55, 0.42, 0]),
  ...put(wake, [-0.2, 0, 0.04], [1.5, 1, 1.1]),
];

const liner: Mesh = [
  ...hull(0x24406f, 0xffffff, 0.86, 0.18, 0.22, true),
  ...put(block(0xffffff, [1.02, 0.12, 0.27], { top: 0xe9eef7 }), [-0.12, 0.22, 0]),
  ...put(block(0x3a6fb5, [1.03, 0.035, 0.275]), [-0.12, 0.26, 0]),
  ...put(block(0xffffff, [0.8, 0.12, 0.22], { top: 0xe9eef7 }), [-0.14, 0.34, 0]),
  ...put(block(0x3a6fb5, [0.81, 0.035, 0.225]), [-0.14, 0.38, 0]),
  ...each(2, (i) =>
    put(turned(0xe5533f, 8, [0.055, 0], [0.05, 0.2, 0x2c2f3c], [0.05, 0.25], [0, 0.251]), [-0.3 + 0.3 * i, 0.46, 0]),
  ),
  ...put(wake, [-0.2, 0, 0.04], [1.6, 1, 1.1]),
];

const whale: Mesh = [
  ...put(ball(0x5b80c8, 12, true), [0.1, 0, 0], [0.62, 0.4, 0.34]),
  ...put(ball(0xc9d9f2, 10, true), [0.3, 0, 0.06], [0.42, 0.15, 0.33]),
  ...put(ball(0x20304f, 5), [0.52, 0.15, 0.24], 0.035),
  // Its tail, and the water that it blows out.
  ...sheet(0x5b80c8, [-0.3, 0, 0.06], [-0.62, 0.42, 0], [-0.74, 0.32, 0]),
  ...sheet(0x5b80c8, [-0.3, 0.2, 0], [-0.62, 0.42, 0], [-0.3, 0, 0.06]),
  ...sheet(0x5b80c8, [-0.72, 0.3, 0], [-0.62, 0.44, 0], [-1.12, 0.5, 0.05]),
  ...sheet(0x5b80c8, [-0.72, 0.36, 0], [-0.6, 0.42, 0], [-0.62, 0.86, -0.04]),
  ...put(turned(0xdff3ff, 6, [0.03, 0], [0.026, 0.34]), [0.28, 0.36, 0]),
  ...each(7, (i) => {
    const [x, y, size] = [
      [0, 0.72, 0.075],
      [-0.11, 0.7, 0.06],
      [0.11, 0.7, 0.06],
      [-0.2, 0.61, 0.045],
      [0.2, 0.61, 0.045],
      [-0.25, 0.49, 0.03],
      [0.25, 0.49, 0.03],
    ][i] as Vector;
    return put(ball(i < 3 ? 0xffffff : 0xdff3ff, 7), [0.28 + x, y, 0], size);
  }),
  ...stroke(FOAM, -0.5, 0.85, 0.035, (x) => 0.36 - 0.12 * x * x),
];

const iceberg = (seed: number): Mesh => {
  const roll = dice(seed);
  return [
    ...put(stone(seed, 0xf3faff), [0, 0, 0], [0.5, 0.95, 0.36], roll()),
    ...put(stone(seed + 1, 0xdcedfb), [0.5, 0, 0.12], [0.3, 0.44, 0.24]),
    ...put(stone(seed + 2, 0xf3faff), [-0.52, 0, 0.14], [0.2, 0.2, 0.17]),
    ...stroke(0xbfe8fa, -0.85, 0.95, 0.04, (x) => 0.42 - 0.1 * x * x),
  ];
};

const cloud = (puffs: [x: number, y: number, z: number, wide: number, high: number][]): Mesh =>
  puffs.flatMap(([x, y, z, wide, high]) => put(ball(0xffffff, 12), [x, y, z], [wide, high, 0.82 * wide]));

/** Everything in nature that can stand on the globe. */
export const NATURE = {
  // Woods
  oak: oak(0x3f9a44, 0x53b04a, 0x74c65a),
  wideOak: put(oak(0x4a9f3f, 0x64b549, 0x8acb5c), [0, 0, 0], [1.16, 0.88, 1.12], 1.3),
  elm: elm(0x5cae46, 0x7fc654),
  poplar: spire(0x5fb04b, 0.17, 1.2),
  birch: oak(0x8dbd4c, 0xa8d15c, 0xc4e078, 0xf1eee6),
  slimBirch: put(elm(0x9ac552, 0xc0e07c, 0xf6f3ec), [0, 0, 0], [0.76, 1.2, 0.76]),
  goldenBirch: put(elm(0xe7b43a, 0xf9d768, 0xf6f3ec), [0, 0, 0], [0.84, 1.1, 0.84], 0.9),
  maple: oak(0xd3502f, 0xea7436, 0xf59a43),
  redMaple: elm(0xc7433a, 0xe25f45),
  cherry: oak(0xf08bb0, 0xf8a9c6, 0xfdcadb, 0x8a5b48),
  cypress: spire(0x3f8050, 0.13, 1.18),
  olive: elm(0x8aa35c, 0xa5bb74, 0x8f7354),
  gum: gumTree,
  spruce: fir([0x2f7d55, 0x378a5d, 0x419866], 0.36, 1.12),
  fir: fir([0x2a7250, 0x328059, 0x3a8e61, 0x459c69], 0.29, 1.3),
  snowyFir: fir([0x3a7f66, 0x448c70, 0x4f997b], 0.34, 1.14, 0.55),
  larch: fir([0xd8952f, 0xe6ab39, 0xf3c24d], 0.32, 1.22),
  pine: tallPine,
  kapok,
  jungle: jungleTree,
  goldenTrumpet: blossoming(0xe9ae2a, 0xf6c83a, 0xffe06c),
  pinkTrumpet: blossoming(0xd0609f, 0xe67db6, 0xf6a4cf),
  tulipTree: blossoming(0xd6512b, 0xee6d35, 0xfb9150),
  banana,
  // Farms
  wheat: field(0xb5853a, 0xe9b441, 0xffd866),
  greens: field(0x94703f, 0x5fae45, 0x93d35a),
  ...{ hayBales, barn },
  // Dry land
  palm: coconutPalm,
  datePalm,
  ...{ acacia, baobab, saguaro, barrelCactus, bush, shrub },
  stones: stones(0xb3a69a, 0x9d9189),
  redStones: stones(0xd08a55, 0xb97344),
  ...MOUNTAINS,
  // The sea
  boat: sailingBoat(0xef5b48, 0xffc53d),
  blueBoat: sailingBoat(0x3677d8, 0xfb8c4a),
  freighter,
  liner,
  whale,
  iceberg: iceberg(3),
  brokenIceberg: iceberg(12),
  bow: stroke(FOAM, -0.5, 0.5, 0.045, (x) => 0.55 * x * x),
  bows: stroke(FOAM, -0.75, 0.75, 0.045, bows(1.33, 0.17)),
  ripples: [
    ...stroke(RIPPLE, -0.62, 0.3, 0.036, (x) => 0.1 * Math.sin(4 * x)),
    ...stroke(FOAM, -0.2, 0.72, 0.04, (x) => 0.24 + 0.1 * Math.sin(4 * x + 1)),
    ...stroke(RIPPLE, -0.75, -0.2, 0.034, (x) => 0.45 + 0.06 * Math.sin(5 * x)),
  ],
  swell: [
    ...stroke(FOAM, -1.05, 0.55, 0.05, (x) => 0.16 * Math.sin(2.4 * x)),
    ...stroke(FOAM, 0.72, 1.08, 0.036, (x) => 0.16 * Math.sin(2.4 * x)),
    ...stroke(RIPPLE, -0.5, 0.7, 0.04, (x) => 0.28 + 0.13 * Math.sin(2.4 * x + 0.4)),
  ],
  // The sky
  cloud: cloud([
    [0, 0.1, 0, 0.62, 0.46],
    [0.62, 0, 0.05, 0.44, 0.34],
    [-0.62, 0, 0.02, 0.48, 0.36],
    [0.2, 0.02, 0.35, 0.44, 0.3],
    [-0.98, -0.05, 0.1, 0.26, 0.2],
  ]),
  longCloud: cloud([
    [-0.3, 0.06, 0, 0.5, 0.36],
    [0.32, 0.12, -0.02, 0.56, 0.42],
    [0.94, 0, 0.04, 0.38, 0.26],
    [-0.86, -0.02, 0.05, 0.36, 0.24],
    [1.34, -0.05, 0.08, 0.2, 0.14],
  ]),
} satisfies Record<string, Mesh>;
export type Model = keyof typeof NATURE;
