import { ball, bar, block, type Colour, each, flat, type Mesh, put, turned } from "../kit";
import type { Vector } from "../sphere";
import {
  building,
  bus,
  DARK,
  dome,
  fourfold,
  GOLD,
  GRASS,
  ground,
  LAMP,
  patch,
  row,
  SLATE,
  STONE,
  strip,
  TURN,
  toned,
  tower,
  trees,
  twoSides,
  windows,
} from "./parts";

// ---- Paris

const IRON = 0xcf9557;

/** How far from its middle the tower is at this height. It grows thinner the way a flame does. */
const eiffelAt = (y: number) => 0.285 * Math.exp(-2.55 * y) - 0.002;

function eiffelTower(): Mesh {
  const [first, second, third] = [0.25, 0.48, 0.99];
  const corner = (y: number, inset = 0): Vector => [eiffelAt(y) - inset, y, eiffelAt(y) - inset];
  const levels = [first, 0.33, 0.4, second, 0.57, 0.66, 0.76, 0.87, third];
  const deck = (y: number, wide: number, high: number) =>
    put(block(IRON, [wide, high, wide], { top: toned(IRON, 1.12) }), [0, y, 0]);
  return [
    ...fourfold(() => [
      // One leg, on its stone foot
      ...put(block(STONE, [0.12, 0.03, 0.12]), [0.262, 0, 0.262]),
      ...bar(IRON, corner(0.02, 0.025), corner(0.13, 0.025), 0.088),
      ...bar(IRON, corner(0.12, 0.022), corner(first, 0.022), 0.076),
      // The arch between two of them
      ...each(8, (i) => {
        const at = (step: number): Vector => {
          const angle = (step / 8) * Math.PI;
          return [0.165 * Math.cos(angle), 0.05 + 0.155 * Math.sin(angle), eiffelAt(0.1)];
        };
        return bar(IRON, at(i), at(i + 1), 0.022);
      }),
      ...bar(IRON, [-0.17, 0.215, eiffelAt(0.215)], [0.17, 0.215, eiffelAt(0.215)], 0.03),
      // Higher up, everything is a lattice.
      ...levels.slice(1).flatMap((y, i) => {
        const [low, high] = [corner(levels[i] as number), corner(y)];
        const thick = 0.036 - 0.022 * y;
        const mirrored = ([x, up, z]: Vector): Vector => [-x, up, z];
        return [
          ...bar(IRON, low, high, thick),
          ...bar(IRON, low, mirrored(high), 0.55 * thick),
          ...bar(IRON, mirrored(low), high, 0.55 * thick),
        ];
      }),
    ]),
    // What is behind the lattice
    ...tower(
      toned(IRON, 0.74),
      ...[first, 0.36, second, 0.7, third].map((y): [number, number] => [0.93 * eiffelAt(y), y]),
    ),
    ...[...deck(first - 0.02, 0.37, 0.035), ...deck(second - 0.015, 0.215, 0.03), ...deck(third - 0.01, 0.085, 0.05)],
    ...put(ball(LAMP, 8, true), [0, third + 0.04, 0], [0.035, 0.045, 0.035]),
    ...bar(IRON, [0, third + 0.06, 0], [0, 1.16, 0], 0.016),
  ];
}

export const paris = (): Mesh => [
  ...ground(GRASS),
  // The lawn in front of it, with paths on both sides
  ...strip(0xf5e6bf, 0.26, 0, TURN + Math.PI / 2),
  ...strip(0x7acb54, 0.15, 0, TURN + Math.PI / 2, 0.009),
  ...put(eiffelTower(), [0, 0, -0.03], 1, TURN),
  ...trees(
    ["elm", "oak"],
    ...([
      [-0.4, 0.1, 0.19],
      [-0.34, 0.25, 0.17],
      [-0.42, -0.06, 0.16],
      [0.42, 0.03, 0.19],
      [0.36, 0.22, 0.17],
      [0.43, -0.12, 0.15],
    ] as [number, number, number][]),
  ),
];

// ---- London

const SANDSTONE = 0xf0cd8b;
const SHADED_STONE = 0xcfa566;

function bigBen(): Mesh {
  /** A clock in the plane that faces us. */
  const clock = (z: number): Mesh => {
    const disc = (colour: Colour, radius: number, at: number) =>
      flat(
        colour,
        ...Array.from({ length: 20 }, (_, i): Vector => {
          const angle = (i / 20) * 2 * Math.PI;
          return [radius * Math.cos(angle), 0.735 + radius * Math.sin(angle), at];
        }),
      );
    return [
      ...disc(GOLD, 0.092, z),
      ...disc(-0xffffff, 0.077, z + 0.003),
      ...bar(DARK, [0, 0.735, z + 0.006], [0, 0.796, z + 0.006], 0.012),
      ...bar(DARK, [0, 0.735, z + 0.006], [0.04, 0.712, z + 0.006], 0.014),
    ];
  };
  return [
    ...block(SHADED_STONE, [0.235, 0.05, 0.235], { top: SANDSTONE }),
    ...put(block(SANDSTONE, [0.2, 0.58, 0.2]), [0, 0.04, 0]),
    // The strips between its windows
    ...twoSides([
      ...windows({ across: 4, up: 5, share: 0.44, colour: SHADED_STONE }, [-0.084, 0.07], [0.168, 0.52], 0.1015),
    ]),
    ...fourfold(() => put(tower(SANDSTONE, [0.02, 0], [0.02, 0.9], [0, 0.96]), [0.1, 0, 0.1])),
    // The clocks
    ...put(block(SHADED_STONE, [0.232, 0.024, 0.232], { top: SANDSTONE }), [0, 0.61, 0]),
    ...put(block(SANDSTONE, [0.215, 0.2, 0.215]), [0, 0.63, 0]),
    ...twoSides(clock(0.109)),
    ...put(block(SHADED_STONE, [0.24, 0.022, 0.24], { top: SANDSTONE }), [0, 0.83, 0]),
    // The bells, and the roof with its lantern
    ...put(block(SANDSTONE, [0.2, 0.07, 0.2]), [0, 0.85, 0]),
    ...twoSides(windows({ across: 5, up: 1, share: 0.55, colour: DARK }, [-0.09, 0.852], [0.18, 0.066], 0.101)),
    ...tower(SLATE, [0.112, 0.92], [0.05, 1.045, GOLD], [0.05, 1.052, SANDSTONE], [0.042, 1.085, SLATE], [0, 1.24]),
    ...put(ball(GOLD, 6), [0, 1.245, 0], 0.014),
  ];
}

/** A long wing of the palace with a turret at each end of every part. */
const palace = (wide: number, parts: number): Mesh => [
  ...building(SANDSTONE, [wide, 0.17, 0.15], { across: parts * 2, up: 2, share: 0.5, colour: DARK, top: SLATE }),
  ...row(parts + 1, [-wide / 2, 0, 0.075], [wide / 2, 0, 0.075], () =>
    tower(SANDSTONE, [0.012, 0], [0.012, 0.2], [0, 0.25]),
  ),
  ...put(tower(SLATE, [0.075, 0], [0.03, 0.05]), [0, 0.17, 0], [wide / 0.15, 1, 1]),
];

const RED = 0xe8443a;
export const london = (): Mesh => [
  ...ground(GRASS),
  ...strip(0xcdd3dd, 0.15, 0.3),
  ...put(
    [
      ...put(palace(0.5, 5), [-0.24, 0, -0.03]),
      ...put(bigBen(), [0.13, 0, 0]),
      ...put(
        tower(SANDSTONE, [0.055, 0], [0.055, 0.32, SHADED_STONE], [0.06, 0.33, SANDSTONE], [0.05, 0.36], [0, 0.42]),
        [-0.42, 0, -0.06],
      ),
    ],
    [0.03, 0, -0.08],
    0.95,
    TURN,
  ),
  ...put(bus(RED), [0.03, 0.006, 0.32], 1, TURN),
  ...trees(["elm", "oak"], [0.4, -0.02, 0.17], [0.43, 0.12, 0.13], [-0.42, 0.14, 0.14], [-0.3, 0.27, 0.11]),
];

// ---- Istanbul

const MARBLE = 0xf1e6d2;
const LEAD = 0x7c9ccb;

const minaret = (high: number): Mesh => [
  ...turned(
    MARBLE,
    9,
    ...([
      [0.03, 0],
      [0.03, 0.12],
      [0.021, 0.15],
      [0.021, 0.5 * high, toned(MARBLE, 0.82)],
      [0.034, 0.53 * high, MARBLE],
      [0.034, 0.55 * high],
      [0.019, 0.55 * high],
      [0.019, 0.74 * high, toned(MARBLE, 0.82)],
      [0.031, 0.77 * high, MARBLE],
      [0.031, 0.79 * high],
      [0.017, 0.79 * high],
      [0.017, 0.88 * high, LEAD],
      [0.022, 0.885 * high],
      [0, high],
    ] as [number, number, Colour?][]),
  ),
  ...put(ball(GOLD, 5), [0, high + 0.008, 0], 0.011),
];

const mosque = (): Mesh => [
  // The hall below, with two rows of windows
  ...building(MARBLE, [0.46, 0.16, 0.42], { across: 7, up: 2, share: 0.46, colour: 0x5d7fb0 }),
  ...put(block(MARBLE, [0.36, 0.09, 0.34]), [0, 0.16, 0]),
  // Half domes on all four sides, small ones at the corners, and the great one above them
  ...fourfold(() => [
    ...put(dome(LEAD, 0.115, { drum: 0.2, wall: MARBLE, tip: 0 }), [0, 0.16, 0.12]),
    ...put(dome(LEAD, 0.055, { drum: 0.6, wall: MARBLE, tip: 0.5 }), [0.17, 0.16, 0.15]),
  ]),
  ...put(turned(MARBLE, 16, [0.158, 0], [0.158, 0.075]), [0, 0.24, 0]),
  ...each(16, (i) => {
    const angle = ((i + 0.5) / 16) * 2 * Math.PI;
    const at: Vector = [0.157 * Math.cos(angle), 0.262, 0.157 * Math.sin(angle)];
    return put(ball(0x5d7fb0, 5), at, [0.014, 0.02, 0.014]);
  }),
  ...put(dome(LEAD, 0.152, { drum: 0, tip: 0.42 }), [0, 0.315, 0]),
  // The court in front of it, with a row of small domes around
  ...put(
    [
      ...building(MARBLE, [0.44, 0.085, 0.2], { across: 9, up: 1, share: 0.6, colour: 0x5d7fb0, top: 0xddd0ba }),
      ...row(7, [-0.195, 0.085, 0.085], [0.195, 0.085, 0.085], () => dome(LEAD, 0.03, { drum: 0, tip: 0 })),
      ...row(3, [0.198, 0.085, -0.06], [0.198, 0.085, 0.045], () => dome(LEAD, 0.03, { drum: 0, tip: 0 })),
    ],
    [0, 0, 0.31],
  ),
  ...[
    [-0.25, -0.22],
    [0.25, -0.22],
    [-0.25, 0.215],
    [0.25, 0.215],
  ].flatMap(([x, z]) => put(minaret(0.8), [x as number, 0, z as number])),
];

export const istanbul = (): Mesh => [
  ...ground(0x9bd467),
  ...patch(0xf3e6cb, [0, 0.02], [0.44, 0.44]),
  ...put(mosque(), [0, 0, -0.1], 1, TURN),
  ...trees(
    ["cypress", "elm", "cypress"],
    [-0.42, 0.12, 0.17],
    [-0.34, 0.27, 0.13],
    [0.44, 0.02, 0.18],
    [0.4, 0.2, 0.13],
    [0.46, -0.1, 0.15],
  ),
];
