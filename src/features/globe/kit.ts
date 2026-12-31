import type { Vector } from "./sphere";

/**
 * A shape that stands on the globe, in triangles. Seven numbers for each corner: where it is, which way its surface faces
 * there, and its colour. A tree is as high as one, y leads up and z towards us.
 */
export type Mesh = number[];
/** Written as in CSS, such as 0xffffff for white. */
export type Colour = number;
type Corner = [x: number, y: number, z: number, across: number, up: number, ahead: number, colour: Colour];

export const PARTS = 7;

const unit = (a: Vector) => a.map((part) => part / (Math.hypot(...a) || 1)) as Vector;
const minus = (a: Vector, b: Vector) => a.map((part, i) => part - (b[i] as number)) as Vector;
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** Always the same numbers from 0 to 1 in the same order, for whatever should look as if it had grown. */
export function dice(seed: number): () => number {
  const most = 2147483647;
  let state = (Math.abs(Math.round(seed)) * 7919 + 13) % most;
  return () => {
    state = (state * 48271) % most;
    return state / most;
  };
}

// ---- Flat pieces

/** A flat piece with straight edges, seen from the side from which its corners run counterclockwise. */
export function flat(colour: Colour, ...corners: Vector[]): Mesh {
  const [first] = corners as [Vector];
  // Every corner has a part in this, so it does not matter if some of them are in the same place.
  const facing = unit(
    corners.reduce<Vector>(
      (sum, corner, i) => {
        const turn = cross(minus(corner, first), minus(corners[(i + 1) % corners.length] as Vector, first));
        return sum.map((part, axis) => part + (turn[axis] as number)) as Vector;
      },
      [0, 0, 0],
    ),
  );
  return corners
    .slice(2)
    .flatMap((_, i) => [first, corners[i + 1] as Vector, corners[i + 2] as Vector])
    .flatMap((at): Corner => [...at, ...facing, colour]);
}

/** Where the light on everything that stands on the globe comes from: the left, above and a little from our side. */
export const LIGHT = unit([-0.58, 0.62, 0.5]);

/** The same, but always in full light, so that it has exactly this colour. */
export const bright = (colour: Colour, ...corners: Vector[]): Mesh =>
  flat(colour, ...corners).map((part, i) => [part, part, part, ...LIGHT, part][i % PARTS] as number);

/** Something thin, such as a sail or a leaf. It has two sides that lie so far apart that neither shows through the other. */
export function sheet(colour: Colour, ...corners: Vector[]): Mesh {
  const front = flat(colour, ...corners);
  const facing = front.slice(3, 6) as Vector;
  const away = (by: number) => (corner: Vector) => corner.map((part, i) => part + by * (facing[i] as number)) as Vector;
  return [...flat(colour, ...corners.map(away(THIN))), ...flat(colour, ...corners.map(away(-THIN)).toReversed())];
}
const THIN = 0.0015;

/**
 * A curved surface out of so many flat pieces. `at` leads from two shares, both from 0 to 1, to a point: the first one runs
 * from left to right and the second one up, seen from outside.
 */
export function surface(colour: Colour, across: number, up: number, at: (right: number, high: number) => Vector): Mesh {
  return Array.from({ length: across * up }, (_, n) => {
    const [i, j] = [n % across, Math.floor(n / across)];
    const [left, right, low, high] = [i / across, (i + 1) / across, j / up, (j + 1) / up];
    return flat(colour, at(left, low), at(right, low), at(right, high), at(left, high));
  }).flat();
}

// ---- Round pieces

/** One of the points around an axis. */
export function around(i: number, sides: number, radius: number, y: number): Vector {
  const angle = (i / sides) * 2 * Math.PI;
  return [radius * Math.cos(angle), y, -radius * Math.sin(angle)];
}

type Ring = [radius: number, height: number, colour?: Colour];

/**
 * What a potter's wheel makes of this outline, from the bottom to the top. Every ring can say what colour the part above
 * it has.
 */
export const turned = (colour: Colour, sides: number, ...outline: Ring[]): Mesh => round(colour, sides, outline, false);

/** The same with edges, such as a tower with few sides. A roof with four of them is a pyramid. */
export function faceted(colour: Colour, sides: number, ...outline: Ring[]): Mesh {
  return outline.slice(1).flatMap(([high, top], ring) => {
    const [low, bottom, own = colour] = outline[ring] as Ring;
    return Array.from({ length: sides }, (_, i) => {
      const corners = [around(i, sides, low, bottom), around(i + 1, sides, low, bottom)];
      const above = [around(i + 1, sides, high, top), around(i, sides, high, top)];
      if (!high) return flat(own, ...corners, above[0] as Vector);
      return low ? flat(own, ...corners, ...above) : flat(own, corners[0] as Vector, ...above);
    }).flat();
  });
}

function round(colour: Colour, sides: number, outline: Ring[], isBall: boolean): Mesh {
  return outline.slice(1).flatMap(([high, top], ring) => {
    const [low, bottom, own = colour] = outline[ring] as Ring;
    const point = (i: number, isTop: boolean): Corner => {
      const at = around(i, sides, isTop ? high : low, isTop ? top : bottom);
      // The surface of a ball has no edges between its rings: it faces away from its middle everywhere.
      return [...at, ...unit(isBall ? at : around(i, sides, top - bottom, low - high)), own];
    };
    return Array.from({ length: sides }, (_, i) => {
      const [a, b, c, d] = [point(i, false), point(i + 1, false), point(i + 1, true), point(i, true)];
      return [...(low ? [...a, ...b, ...c] : []), ...(high ? [...a, ...c, ...d] : [])];
    }).flat();
  });
}

/** A ball with a radius of one, or its upper half. */
export function ball(colour: Colour, sides = 8, isHalf = false): Mesh {
  const [rings, lowest] = isHalf ? [Math.ceil(sides / 4), 0] : [Math.round(sides / 2), -Math.PI / 2];
  const outline = Array.from({ length: rings + 1 }, (_, i): Ring => {
    const angle = lowest + ((Math.PI / 2 - lowest) * i) / rings;
    // At its poles there is nothing, not a rest of a rounded number.
    return [i === rings || (i === 0 && !isHalf) ? 0 : Math.cos(angle), Math.sin(angle)];
  });
  return round(colour, sides, outline, true);
}

// ---- What houses are made of

/** A block that stands on its ground, this wide, high and deep. Its top can have another colour and another size. */
export function block(
  colour: Colour,
  [wide, high, deep]: Vector,
  { top = colour, narrow = 1 }: { top?: Colour; narrow?: number } = {},
): Mesh {
  const at = (x: number, z: number, isTop: boolean): Vector => {
    const size = isTop ? narrow / 2 : 0.5;
    return [x * wide * size, isTop ? high : 0, z * deep * size];
  };
  const sides = [
    [-1, 1, 1, 1],
    [1, 1, 1, -1],
    [1, -1, -1, -1],
    [-1, -1, -1, 1],
  ] as const;
  return [
    ...sides.flatMap(([x, z, x2, z2]) =>
      narrow
        ? flat(colour, at(x, z, false), at(x2, z2, false), at(x2, z2, true), at(x, z, true))
        : flat(colour, at(x, z, false), at(x2, z2, false), [0, high, 0]),
    ),
    ...(narrow ? flat(top, at(-1, 1, true), at(1, 1, true), at(1, -1, true), at(-1, -1, true)) : []),
  ];
}

/** A roof with two slopes, whose ridge runs from left to right, and the gables below it. */
export function gable(colour: Colour, wall: Colour, [wide, high, deep]: Vector): Mesh {
  const [x, z] = [wide / 2, deep / 2];
  return [
    ...flat(colour, [-x, 0, z], [x, 0, z], [x, high, 0], [-x, high, 0]),
    ...flat(colour, [x, 0, -z], [-x, 0, -z], [-x, high, 0], [x, high, 0]),
    ...flat(wall, [x, 0, z], [x, 0, -z], [x, high, 0]),
    ...flat(wall, [-x, 0, -z], [-x, 0, z], [-x, high, 0]),
  ];
}

/** A straight bar from one point to another. */
export function bar(colour: Colour, from: Vector, to: Vector, thick: number): Mesh {
  const along = unit(minus(to, from));
  const side = unit(cross(along, Math.abs(along[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]));
  const up = cross(side, along);
  const edge = (at: Vector, x: number, y: number) =>
    at.map((part, i) => part + (thick / 2) * (x * (side[i] as number) + y * (up[i] as number))) as Vector;
  const turns = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ] as const;
  return turns.flatMap(([x, y], i) => {
    const [x2, y2] = turns[(i + 1) % 4] as readonly [number, number];
    return flat(colour, edge(from, x2, y2), edge(from, x, y), edge(to, x, y), edge(to, x2, y2));
  });
}

/**
 * A wall with an arch in it, which can be pointed. The arch is as wide and as high as `gate` says, and goes right through
 * the wall, unless it is `blind`: then there is only something dark in it.
 */
export function gateway(
  colour: Colour,
  [wide, high, deep]: Vector,
  gate: { wide: number; high: number; pointed?: boolean; blind?: Colour },
): Mesh {
  const steps = 8;
  const [half, side] = [gate.wide / 2, wide / 2];
  const spring = gate.high - (gate.pointed ? 1.25 : 1) * half;
  // From the right to the left over the top of the arch.
  const curve = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const angle = (i / steps) * Math.PI;
    const rise = gate.pointed ? 1.25 * (1 - Math.abs(Math.cos(angle)) ** 1.6) : Math.sin(angle);
    return [half * Math.cos(angle), spring + half * rise];
  });
  const outline: [number, number][] = [[half, 0], ...curve, [-half, 0]];
  const [front, back] = [deep / 2, -deep / 2];
  const faces = (z: number, flip: boolean) => {
    const piece = (...corners: [number, number][]) => {
      const points = corners.map(([x, y]): Vector => [x, y, z]);
      return flat(colour, ...(flip ? points.toReversed() : points));
    };
    return [
      ...[
        ...piece([half, 0], [side, 0], [side, high], [half, high]),
        ...piece([-side, 0], [-half, 0], [-half, high], [-side, high]),
      ],
      ...curve.slice(1).flatMap((point, i) => {
        const before = curve[i] as [number, number];
        return piece(point, before, [before[0], high], [point[0], high]);
      }),
    ];
  };
  const inside = outline.slice(1).flatMap((point, i) => {
    const before = outline[i] as [number, number];
    return flat(colour, [...before, front], [...point, front], [...point, back], [...before, back]);
  });
  const shell = [
    ...flat(colour, [side, 0, front], [side, 0, back], [side, high, back], [side, high, front]),
    ...flat(colour, [-side, 0, back], [-side, 0, front], [-side, high, front], [-side, high, back]),
    ...flat(colour, [-side, high, front], [side, high, front], [side, high, back], [-side, high, back]),
  ];
  const door =
    gate.blind === undefined ? [] : flat(gate.blind, ...outline.map(([x, y]): Vector => [x, y, front - 0.12 * deep]));
  return [...faces(front, false), ...faces(back, true), ...inside, ...shell, ...door];
}

// ---- Putting them together

/** Puts a shape somewhere else, turned to its left by an angle, larger or smaller, or stretched along its axes. */
export function put(mesh: Mesh, at: Vector, size: number | Vector = 1, turn = 0): Mesh {
  const by: Vector = typeof size === "number" ? [size, size, size] : size;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const result: Mesh = new Array(mesh.length);
  for (let i = 0; i < mesh.length; i += PARTS) {
    const [x, y, z, across, up, ahead, colour] = mesh.slice(i, i + PARTS) as Corner;
    const [wide, deep] = [x * by[0], z * by[2]];
    const facing = unit([across / by[0], up / by[1], ahead / by[2]]);
    const corner: Corner = [
      ...[cos * wide + sin * deep + at[0], y * by[1] + at[1], cos * deep - sin * wide + at[2]],
      ...[cos * facing[0] + sin * facing[2], facing[1], cos * facing[2] - sin * facing[0]],
      colour,
    ] as Corner;
    for (let part = 0; part < PARTS; part++) result[i + part] = corner[part] as number;
  }
  return result;
}

/** The same shape several times, wherever the numbers from 0 on lead to. */
export const each = (count: number, make: (i: number) => Mesh): Mesh =>
  Array.from({ length: count }, (_, i) => make(i)).flat();

/**
 * Every corner only once, and the order in which they make up the triangles. A graphics card has much less to do then,
 * because most corners belong to several triangles.
 */
export function shared(mesh: Mesh): { corners: Float32Array; order: Uint16Array } {
  // There are two kinds of zero, and only one is left after this.
  const all = Float32Array.from(mesh, (part) => part + 0);
  // The same numbers as whole ones, which can be compared and mixed quickly.
  const bits = new Uint32Array(all.buffer);
  const count = mesh.length / PARTS;
  const order = new Uint16Array(count);
  const table = new Int32Array(2 ** Math.ceil(Math.log2(2 * count + 1))).fill(-1);
  let length = 0;
  for (let i = 0; i < count; i++) {
    let place = 0;
    for (let part = 0; part < PARTS; part++) place = Math.imul(place ^ (bits[i * PARTS + part] as number), 0x9e3779b1);
    place = (place ^ (place >>> 15)) & (table.length - 1);
    const isSame = (known: number) => {
      for (let part = 0; part < PARTS; part++) if (bits[known * PARTS + part] !== bits[i * PARTS + part]) return false;
      return true;
    };
    while (table[place] !== -1 && !isSame(table[place] as number)) place = (place + 1) % table.length;
    if (table[place] === -1) {
      // Those that are kept move to the front, over others that have been read already.
      all.copyWithin(length * PARTS, i * PARTS, (i + 1) * PARTS);
      table[place] = length++;
    }
    order[i] = table[place] as number;
  }
  return { corners: all.slice(0, length * PARTS), order };
}
