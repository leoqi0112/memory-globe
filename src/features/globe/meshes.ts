import type { Vector } from "./sphere";

/**
 * A small shape that stands on the globe, in triangles. Seven numbers for each corner: where it is, which way its surface
 * faces there, and what it is painted with. A tree is as high as one, y leads up and z towards us.
 */
export type Mesh = number[];
type Corner = [x: number, y: number, z: number, across: number, up: number, ahead: number, paint: number];

export const PARTS = 7;

export const PAINTS = [
  ...["leaf", "pine", "jungle", "palm", "olive", "cactus", "trunk", "rock", "snow", "hill", "clay"],
  ...["cloud", "sail", "hull", "whale", "foam"],
] as const;
export type Paint = (typeof PAINTS)[number];

const unit = (a: Vector) => a.map((part) => part / (Math.hypot(...a) || 1)) as Vector;
const minus = (a: Vector, b: Vector) => a.map((part, i) => part - (b[i] as number)) as Vector;
const between = (a: Vector, b: Vector, share: number) =>
  a.map((part, i) => part + ((b[i] as number) - part) * share) as Vector;
const corner = (paint: Paint, at: Vector, facing: Vector): Corner => [...at, ...facing, PAINTS.indexOf(paint)];

/** A flat triangle. It faces the side from which its corners run counterclockwise. */
function face(paint: Paint, a: Vector, b: Vector, c: Vector): Mesh {
  const [u, v] = [minus(b, a), minus(c, a)];
  const facing = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  return [a, b, c].flatMap((at) => corner(paint, at, facing));
}

/** The same, for both sides. */
const sheet = (paint: Paint, a: Vector, b: Vector, c: Vector) => [...face(paint, a, b, c), ...face(paint, a, c, b)];

/** One of the points around an axis. */
function around(i: number, sides: number, radius: number, y: number): Vector {
  const angle = (i / sides) * 2 * Math.PI;
  return [radius * Math.cos(angle), y, -radius * Math.sin(angle)];
}

type Ring = [radius: number, height: number];

/** What a potter's wheel makes of this outline, from the bottom to the top. */
const turned = (paint: Paint, sides: number, ...outline: Ring[]) => rounded(paint, sides, outline, false);

/** The same, but the surface of a ball has no edges between its rings: it faces away from its middle everywhere. */
function rounded(paint: Paint, sides: number, outline: Ring[], isBall: boolean): Mesh {
  return outline.slice(1).flatMap(([high, top], ring) => {
    const [low, bottom] = outline[ring] as Ring;
    const point = (i: number, isTop: boolean) => {
      const at = around(i, sides, isTop ? high : low, isTop ? top : bottom);
      return corner(paint, at, unit(isBall ? at : around(i, sides, top - bottom, low - high)));
    };
    return Array.from({ length: sides }, (_, i) => {
      const [a, b, c, d] = [point(i, false), point(i + 1, false), point(i + 1, true), point(i, true)];
      return [...(low ? [...a, ...b, ...c] : []), ...(high ? [...a, ...c, ...d] : [])];
    }).flat();
  });
}

/** The rings of a ball, or of its upper half. */
function ball(paint: Paint, sides: number, isHalf = false): Mesh {
  const [rings, lowest] = isHalf ? [3, 0] : [Math.round(sides / 2), -Math.PI / 2];
  const outline = Array.from({ length: rings + 1 }, (_, i): Ring => {
    const angle = lowest + ((Math.PI / 2 - lowest) * i) / rings;
    // At its poles there is nothing, not a rest of a rounded number.
    return [i === rings || (i === 0 && !isHalf) ? 0 : Math.cos(angle), Math.sin(angle)];
  });
  return rounded(paint, sides, outline, true);
}

/** Puts a shape somewhere else, larger or smaller, or stretched along the axes. */
function put(mesh: Mesh, at: Vector, size: number | Vector = 1): Mesh {
  const by: Vector = typeof size === "number" ? [size, size, size] : size;
  return Array.from({ length: mesh.length / PARTS }, (_, i) => {
    const [x, y, z, across, up, ahead, paint] = mesh.slice(i * PARTS, (i + 1) * PARTS) as Corner;
    const facing = unit([across / by[0], up / by[1], ahead / by[2]]);
    return [x * by[0] + at[0], y * by[1] + at[1], z * by[2] + at[2], ...facing, paint];
  }).flat();
}

const tree = (paint: Paint) => [
  ...turned("trunk", 4, [0.07, 0], [0.06, 0.4]),
  ...put(ball(paint, 7), [0, 0.66, 0], [0.36, 0.38, 0.36]),
];

const PINE = [
  ...turned("trunk", 4, [0.07, 0], [0.07, 0.25]),
  ...turned("pine", 7, [0.36, 0.2], [0, 0.8]),
  ...turned("pine", 7, [0.27, 0.55], [0, 1.13]),
];

/** With snow on it above this share of its height, further down on every other edge. */
function mountain(radius: number, height: number, snowline: number, turn: number): Mesh {
  const wide = [1, 0.86, 1.06, 0.9, 1.04, 0.84, 0.98];
  const top: Vector = [radius * 0.06, height, 0];
  const edge = (n: number) => {
    const i = n % wide.length;
    const foot = around(n + turn, wide.length, radius * (wide[i] as number), 0);
    return [foot, between(foot, top, snowline + (i % 2 ? 0.07 : -0.1))] as const;
  };
  return wide.flatMap((_, i) => {
    const [[a, d], [b, c]] = [edge(i), edge(i + 1)];
    return [...face("rock", a, b, c), ...face("rock", a, c, d), ...face("snow", d, c, top)];
  });
}

function palm(): Mesh {
  const middle: Vector = [0, 0, 0];
  const leaves = Array.from({ length: 7 }, (_, i) => {
    const [tip, bend] = [around(i, 7, 0.6, -0.24), around(i, 7, 0.32, 0.1)];
    const [left, right] = [around(i + 0.55, 7, 0.36, -0.03), around(i - 0.55, 7, 0.36, -0.03)];
    return [
      ...[...sheet("palm", middle, bend, left), ...sheet("palm", bend, tip, left)],
      ...[...sheet("palm", middle, right, bend), ...sheet("palm", bend, right, tip)],
    ];
  }).flat();
  return [
    ...turned("trunk", 5, [0.085, 0], [0.07, 0.46]),
    ...put(turned("trunk", 5, [0.07, 0], [0.055, 0.46]), [0.07, 0.42, 0]),
    ...put(leaves, [0.14, 0.86, 0]),
  ];
}

/** A table mountain, as deserts have them. */
const MESA = turned("clay", 9, [0.5, 0], [0.37, 0.32], [0.3, 0.32], [0.27, 0.52], [0, 0.52]);

const armOfCactus = (length: number) => turned("cactus", 5, [0.075, 0], [0.075, length], [0, length + 0.08]);

/** Two bows in a row that lie flat on the water. */
function wave(): Mesh {
  const steps = 10;
  const at = (i: number, side: number): Vector => {
    const [share, end] = [i / steps, Math.sin((i / steps) * Math.PI)];
    return [(share - 0.5) * 1.5, 0, 0.2 * Math.abs(Math.sin(share * 2 * Math.PI)) + side * (0.02 + 0.055 * end)];
  };
  return Array.from({ length: steps }, (_, i) => [
    ...face("foam", at(i, 1), at(i + 1, 1), at(i + 1, -1)),
    ...face("foam", at(i, 1), at(i + 1, -1), at(i, -1)),
  ]).flat();
}

const HILL = ball("hill", 12, true);
const PUFF = ball("cloud", 12);

/** Everything that can stand on the globe. */
export const MESHES = {
  tree: [
    ...put(tree("leaf"), [-0.3, 0, 0.1], 1.05),
    ...put(tree("leaf"), [0.32, 0, 0.22], 0.82),
    ...put(tree("leaf"), [0.12, 0, -0.32], 0.9),
  ],
  jungle: [
    ...[...put(tree("jungle"), [-0.34, 0, 0.05]), ...put(tree("jungle"), [0.3, 0, 0.26], 0.9)],
    ...[...put(tree("jungle"), [0.14, 0, -0.34], 1.1), ...put(tree("leaf"), [-0.1, 0, 0.46], 0.62)],
  ],
  pine: [...put(PINE, [-0.3, 0, 0.08], 1.1), ...put(PINE, [0.3, 0, 0.2], 0.85), ...put(PINE, [0.08, 0, -0.34], 0.95)],
  palm: put(palm(), [0, 0, 0], 1.15),
  acacia: [...turned("trunk", 4, [0.07, 0], [0.05, 0.5]), ...put(ball("olive", 7), [0, 0.6, 0], [0.5, 0.17, 0.42])],
  cactus: [
    ...turned("cactus", 7, [0.13, 0], [0.13, 0.75], [0.08, 0.86], [0, 0.9]),
    ...[...put(armOfCactus(0.28), [0.24, 0.32, 0]), ...put(armOfCactus(0.24), [-0.23, 0.22, 0])],
  ],
  peak: [...mountain(0.95, 1.5, 0.56, 0.3), ...put(mountain(0.62, 0.92, 0.6, 1.1), [0.78, 0, 0.25])],
  hill: [...put(HILL, [-0.2, 0, -0.1], [0.62, 0.62, 0.5]), ...put(HILL, [0.5, 0, 0.1], [0.46, 0.4, 0.4])],
  mesa: [...put(MESA, [-0.12, 0, 0]), ...put(MESA, [0.5, 0, 0.2], 0.58)],
  boat: [
    ...put(turned("hull", 10, [0.3, 0], [0.46, 0.2], [0, 0.2]), [0, 0, 0], [1, 1, 0.5]),
    ...sheet("sail", [0.05, 0.28, 0], [0.52, 0.34, 0], [0.05, 1.12, 0]),
    ...sheet("sail", [-0.03, 0.96, 0], [-0.4, 0.3, 0], [-0.03, 0.3, 0]),
  ],
  whale: [
    ...put(ball("whale", 12, true), [0.1, 0, 0], [0.62, 0.42, 0.36]),
    // Its tail, and the water that it blows out.
    ...sheet("whale", [-0.3, 0, 0], [-0.62, 0.42, 0], [-0.74, 0.32, 0]),
    ...sheet("whale", [-0.3, 0.2, 0], [-0.62, 0.42, 0], [-0.3, 0, 0]),
    ...sheet("whale", [-0.72, 0.3, 0], [-0.62, 0.44, 0], [-1.14, 0.5, 0]),
    ...sheet("whale", [-0.72, 0.36, 0], [-0.6, 0.42, 0], [-0.62, 0.86, 0]),
    ...sheet("foam", [0.3, 0.42, 0], [0.56, 0.84, 0], [0.34, 0.94, 0]),
    ...sheet("foam", [0.3, 0.42, 0], [0.26, 0.94, 0], [0.04, 0.8, 0]),
  ],
  wave: wave(),
  cloud: [
    ...[...put(PUFF, [0, 0.1, 0], [0.62, 0.46, 0.5]), ...put(PUFF, [0.62, 0, 0.05], [0.44, 0.34, 0.4])],
    ...[...put(PUFF, [-0.62, 0, 0.02], [0.48, 0.36, 0.42]), ...put(PUFF, [0.2, 0.02, 0.35], [0.46, 0.3, 0.34])],
    ...put(PUFF, [-0.98, -0.05, 0.1], [0.26, 0.2, 0.24]),
  ],
} satisfies Record<string, Mesh>;
export type Thing = keyof typeof MESHES;
