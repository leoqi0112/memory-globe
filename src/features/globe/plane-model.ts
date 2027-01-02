import { type Colour, flat, type Mesh, put, turned } from "./kit";
import type { Vector } from "./sphere";

/**
 * An airliner. It is one long, its nose points to -z, its wings to both sides and its tail up. Unlike everything that stands
 * on the globe it is smooth all over: each corner faces the way the surface does there.
 */

const WHITE = 0xffffff;
const METAL = 0xdfe7f0;
const BELLY = 0xc9d5e2;
const GLASS = 0x24384c;
const AQUA = 0x35dcec;
const TEAL = 0x12a9c6;

const minus = (a: Vector, b: Vector) => a.map((part, i) => part - (b[i] as number)) as Vector;
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vector) => a.map((part) => part / (Math.hypot(...a) || 1)) as Vector;

/** A closed line around a part of the plane. All of a part's ribs have the same number of points. */
type Rib = Vector[];

/** The skin over these ribs, whose points run to the left for whoever looks along the part. Every piece has its colour. */
function skin(ribs: Rib[], colour: (rib: number, point: number) => Colour): Mesh {
  const count = ribs[0]?.length ?? 0;
  const at = (rib: number, point: number) =>
    ribs[Math.min(Math.max(rib, 0), ribs.length - 1)]?.[(point + count) % count] as Vector;
  const facing = (rib: number, point: number): Vector => {
    const along = minus(at(rib + 1, point), at(rib - 1, point));
    const around = minus(at(rib, point + 1), at(rib, point - 1));
    // Where all points of a rib are one, it looks the way the part ends.
    return unit(Math.hypot(...around) < 1e-6 ? (rib === 0 ? minus([0, 0, 0], along) : along) : cross(along, around));
  };
  return ribs.slice(1).flatMap((_, rib) =>
    Array.from({ length: count }, (_, point) => {
      const own = colour(rib, point);
      const corner = (r: number, p: number) => [...at(r, p), ...facing(r, p), own];
      const [a, b, c, d] = [
        corner(rib, point),
        corner(rib, point + 1),
        corner(rib + 1, point + 1),
        corner(rib + 1, point),
      ];
      return [...a, ...c, ...b, ...a, ...d, ...c];
    }).flat(),
  );
}

// ---- The body

const SIDES = 20;
const ROUND = 0.066;
/** Where the nose ends and where the tail begins. */
const [NOSE, TAIL] = [-0.33, 0.1];

/** How thick the body is there, and how far its middle is above the ground it would stand on. */
function bodyAt(z: number): { radius: number; middle: number } {
  const nose = Math.min((z + 0.5) / (NOSE + 0.5), 1);
  const tail = Math.max((z - TAIL) / (0.5 - TAIL), 0);
  const front = (1 - (1 - nose) ** 2.3) ** 0.58;
  const back = 1 - 0.84 * tail ** 1.75;
  // The nose droops a little, and the tail rises until its upper edge is straight.
  return { radius: ROUND * front * back, middle: ROUND * (0.74 * tail ** 1.75 - 0.2 * (1 - nose) ** 2) };
}

const STATIONS = [
  ...[-0.5, -0.497, -0.49, -0.478, -0.462, -0.442, -0.42, -0.39, -0.36, NOSE, -0.2, -0.05, TAIL],
  ...[0.17, 0.24, 0.31, 0.37, 0.42, 0.46, 0.485, 0.497, 0.5],
];

const body = skin(
  STATIONS.map((z, i) => {
    const { radius, middle } = bodyAt(z);
    const size = i === STATIONS.length - 1 ? 0 : radius;
    return Array.from({ length: SIDES }, (_, n): Vector => {
      const angle = (n / SIDES) * 2 * Math.PI;
      return [size * Math.sin(angle), middle + size * Math.cos(angle), z];
    });
  }),
  (rib, point) => {
    const z = STATIONS[rib] as number;
    // Counted from the top, on both sides.
    const down = Math.min(point, SIDES - 1 - point);
    if (z >= -0.462 && z < -0.442 && down <= 2) return GLASS;
    return down >= 7 ? BELLY : WHITE;
  },
);

/** A row of windows on each side, as a fine line. */
const windows = [-1, 1].flatMap((side) => {
  const x = side * ROUND * 1.004;
  const row: [number, number][] = [
    [-0.34, 0.012],
    [0.13, 0.012],
    [0.13, 0.021],
    [-0.34, 0.021],
  ];
  const corners = row.map(([z, y]): Vector => [x * Math.sqrt(1 - (y / ROUND) ** 2), y, z]);
  return flat(0x6f8aa5, ...(side > 0 ? corners.toReversed() : corners));
});

// ---- Its wings

/** One section of a wing: where its front edge is, how long it is from there to its back edge, and how thick. */
type Section = { front: Vector; long: number; thick: number };

/** Half of the outline of a wing's section from its front to its back: how far back, and how thick it is there. */
const PROFILE = [
  [0, 0],
  [0.03, 0.38],
  [0.12, 0.78],
  [0.32, 1],
  [0.6, 0.74],
  [0.84, 0.3],
  [1, 0.03],
] as const;

/** A wing through these sections, the last of which is its tip. `up` leads to the side on which its upper surface is. */
function wing(sections: Section[], up: Vector, colour: (section: number) => Colour): Mesh {
  const outline = [...PROFILE, ...PROFILE.slice(1, -1).toReversed()];
  const ribs = sections.map(({ front, long, thick }) =>
    outline.map(([back, high], i): Vector => {
      const side = i < PROFILE.length ? -0.38 : 0.5;
      return [0, 1, 2].map(
        (axis) => (front[axis] as number) + (axis === 2 ? long * back : 0) + side * high * thick * (up[axis] as number),
      ) as Vector;
    }),
  );
  return skin(ribs, colour);
}

const turnedOver = (mesh: Mesh): Mesh => {
  const result: Mesh = [];
  for (let i = 0; i < mesh.length; i += 21)
    for (const corner of [0, 2, 1]) {
      const [x, y, z, across, up, ahead, colour] = mesh.slice(i + 7 * corner, i + 7 * corner + 7) as [
        ...[number, number, number, number, number, number, number],
      ];
      result.push(-x, y, z, -across, up, ahead, colour);
    }
  return result;
};
/** The same on both sides. */
const pair = (mesh: Mesh): Mesh => [...mesh, ...turnedOver(mesh)];

const mainWing = wing(
  [
    { front: [0.02, -0.032, -0.155], long: 0.27, thick: 0.036 },
    { front: [0.075, -0.029, -0.112], long: 0.218, thick: 0.028 },
    { front: [0.165, -0.022, -0.046], long: 0.145, thick: 0.018 },
    { front: [0.3, -0.007, 0.05], long: 0.099, thick: 0.011 },
    { front: [0.425, 0.014, 0.139], long: 0.058, thick: 0.007 },
    { front: [0.458, 0.026, 0.166], long: 0.046, thick: 0.006 },
    { front: [0.477, 0.05, 0.19], long: 0.036, thick: 0.005 },
    { front: [0.488, 0.088, 0.216], long: 0.022, thick: 0 },
  ],
  [0, 1, 0],
  (section) => (section >= 5 ? AQUA : section === 0 ? WHITE : METAL),
);

const tailWing = wing(
  [
    { front: [0.008, 0.043, 0.355], long: 0.118, thick: 0.014 },
    { front: [0.1, 0.05, 0.418], long: 0.073, thick: 0.009 },
    { front: [0.176, 0.056, 0.47], long: 0.038, thick: 0 },
  ],
  [0, 1, 0],
  () => METAL,
);

const fin = wing(
  [
    { front: [0, 0.045, 0.285], long: 0.185, thick: 0.015 },
    { front: [0, 0.075, 0.325], long: 0.145, thick: 0.014 },
    { front: [0, 0.14, 0.385], long: 0.108, thick: 0.011 },
    { front: [0, 0.212, 0.449], long: 0.066, thick: 0 },
  ],
  [-1, 0, 0],
  () => AQUA,
);

// ---- Its engines

const engine: Mesh = [
  // On its back: what is up on the wheel points ahead.
  ...lying(
    turned(
      WHITE,
      16,
      [0.016, -0.072, BELLY],
      [0.024, -0.045, METAL],
      [0.0315, 0, WHITE],
      [0.034, 0.03, WHITE],
      [0.032, 0.05, AQUA],
      [0.0285, 0.057, TEAL],
    ),
  ),
  ...lying(turned(GLASS, 16, [0.0285, 0.056], [0, 0.049])),
  ...lying(turned(METAL, 10, [0.009, 0.05], [0, 0.06])),
];

/** Turns a shape so that what was its top is its front. */
function lying(mesh: Mesh): Mesh {
  const result: Mesh = [];
  for (let i = 0; i < mesh.length; i += 7) {
    const [x, y, z, across, up, ahead, colour] = mesh.slice(i, i + 7) as [
      ...[number, number, number, number, number, number, number],
    ];
    result.push(x, z, -y, across, ahead, -up, colour);
  }
  return result;
}

const pylon = wing(
  [
    { front: [0.158, -0.046, -0.1], long: 0.13, thick: 0.01 },
    { front: [0.158, -0.02, -0.055], long: 0.1, thick: 0.01 },
  ],
  [-1, 0, 0],
  () => METAL,
);

export const AIRLINER: Mesh = [
  ...body,
  ...windows,
  ...pair(mainWing),
  ...pair(tailWing),
  ...fin,
  ...pair([...put(engine, [0.158, -0.064, -0.085]), ...pylon]),
];
