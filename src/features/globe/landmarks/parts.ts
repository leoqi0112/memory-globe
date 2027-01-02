import {
  around,
  ball,
  bar,
  block,
  type Colour,
  dice,
  each,
  faceted,
  flat,
  gable,
  type Mesh,
  PARTS,
  put,
  sheet,
  surface,
  turned,
} from "../kit";
import { type Model, NATURE } from "../nature";
import type { Vector } from "../sphere";
import { BOATS } from "./boats";

// The colours that many of them share
export const STONE = 0xf0dfbf;
export const WHITE = 0xffffff;
export const GRASS = 0x8ed45c;
export const SAND = 0xf8d684;
const SOIL = 0xb67c4b;
export const GOLD = 0xffc53d;
export const SLATE = 0x6d86b4;
export const GLASS = 0x6db7e6;
export const DARK = 0x3f4a68;
/** Windows with somebody at home. After dark they shine. */
export const LAMP = -0xffe08a;

/** Turned like this, the front of a building is in the light and its right side in the shade. */
export const TURN = -0.42;
/** How far the ground reaches from its middle. */
const REACH = 0.52;

/** The same colour, but lighter or darker. */
export function toned(colour: Colour, by: number): Colour {
  const part = (shift: number) => Math.min(Math.round(((colour >> shift) & 255) * by), 255) << shift;
  return part(16) | part(8) | part(0);
}

/** The same colour with some white in it. */
export function pale(colour: Colour, white: number): Colour {
  const part = (shift: number) => Math.round(((colour >> shift) & 255) * (1 - white) + 255 * white) << shift;
  return part(16) | part(8) | part(0);
}

/** Everything stands on a round piece of land, whose side reaches down to the sea. */
export const ground = (top: Colour, side = SOIL, radius = REACH): Mesh =>
  turned(
    top,
    36,
    [0.92 * radius, -0.105, toned(side, 0.8)],
    [0.96 * radius, -0.06, side],
    [radius, -0.024, toned(top, 0.86)],
    [radius, 0, top],
    [0, 0.0001],
  );

/** Something round and flat on the ground, such as a square or a pond. */
export const patch = (colour: Colour, [x, z]: [number, number], [wide, deep]: [number, number], high = 0.004): Mesh =>
  put(turned(colour, 24, [1, 0], [1, 1], [0, 1.0001]), [x, 0, z], [wide, high, deep]);

/**
 * A street, a path or water that leads across the whole ground: how wide it is, how far in front of the middle, and how it
 * is turned.
 */
export function strip(colour: Colour, wide: number, ahead: number, turn = TURN, high = 0.005): Mesh {
  const steps = 6;
  const end = (side: number) =>
    Array.from({ length: steps + 1 }, (_, i): Vector => {
      const z = ahead + side * wide * (0.5 - i / steps);
      return [side * Math.sqrt(Math.max((0.985 * REACH) ** 2 - z * z, 0)), high, z];
    });
  return put(flat(colour, ...end(1), ...end(-1)), [0, 0, 0], 1, turn);
}

const SMALL_THINGS = { ...NATURE, ...BOATS };

/** Trees from nature, and boats, but small ones. For each: where it stands and how large it is. */
export const trees = (kinds: (Model | keyof typeof BOATS)[], ...places: [x: number, z: number, size: number][]): Mesh =>
  places.flatMap(([x, z, size], i) => {
    const kind = kinds[i % kinds.length] as keyof typeof SMALL_THINGS;
    return put(SMALL_THINGS[kind], [x, 0, z], size, 1.7 * i);
  });

/** A car that drives to the right. */
export const car = (body: Colour, roof: Colour, high = 0.034): Mesh => [
  ...put(block(body, [0.12, 0.03, 0.056]), [0, 0.012, 0]),
  ...put(block(GLASS, [0.074, high * 0.62, 0.05], { narrow: 0.86 }), [-0.006, 0.042, 0]),
  ...put(block(roof, [0.066, 0.008, 0.046]), [-0.006, 0.042 + high * 0.62, 0]),
  ...row(2, [-0.034, 0.012, 0.028], [0.034, 0.012, 0.028], () => put(ball(DARK, 7), [0, 0, 0], [0.013, 0.013, 0.004])),
];

/** Several things in a line, the first at one end and the last at the other. */
export const row = (count: number, from: Vector, to: Vector, make: (i: number) => Mesh): Mesh =>
  each(count, (i) => {
    const share = count > 1 ? i / (count - 1) : 0.5;
    return put(make(i), from.map((part, axis) => part + ((to[axis] as number) - part) * share) as Vector);
  });

/** A tower with four sides. The numbers are half its width at these heights, and what colour it has from there on. */
export const tower = (colour: Colour, ...outline: [half: number, height: number, colour?: Colour][]): Mesh =>
  put(
    faceted(colour, 4, ...outline.map(([half, ...rest]): [number, number, Colour?] => [half * Math.SQRT2, ...rest])),
    [0, 0, 0],
    1,
    Math.PI / 4,
  );

/** The same things on the four sides or at the four corners of a square. */
export const fourfold = (make: (i: number) => Mesh): Mesh =>
  each(4, (i) => put(make(i), [0, 0, 0], 1, (i * Math.PI) / 2));

type Panes = { across: number; up: number; share?: number; colour?: Colour; round?: boolean };

/** Rows of windows on a wall that faces us, this wide and high. Some of them are lit. */
export function windows(
  { across, up, share = 0.56, colour = GLASS }: Panes,
  [left, low]: [number, number],
  [wide, high]: [number, number],
  z: number,
): Mesh {
  const [stepX, stepY] = [wide / across, high / up];
  return each(across * up, (n) => {
    const [i, j] = [n % across, Math.floor(n / across)];
    const [x, y] = [left + (i + 0.5) * stepX, low + (j + 0.5) * stepY];
    const [w, h] = [(share * stepX) / 2, (share * stepY) / 2];
    const isLit = (3 * i + 5 * j + across) % 4 === 0;
    return flat(isLit ? LAMP : colour, [x - w, y - h, z], [x + w, y - h, z], [x + w, y + h, z], [x - w, y + h, z]);
  });
}

/** The front of something and its right side, which are the two that can be seen. */
export const twoSides = (front: Mesh, side = front): Mesh => [...front, ...put(side, [0, 0, 0], 1, Math.PI / 2)];

type House = Panes & { top?: Colour; margin?: number };

/** A house with a flat roof and windows on the two sides that can be seen. `across` counts those at the front. */
export function building(
  wall: Colour,
  [wide, high, deep]: Vector,
  { top = wall, margin = 0.06, ...panes }: House,
): Mesh {
  const across = Math.max(Math.round((panes.across * deep) / wide), 1);
  const face = (width: number, z: number, count: number) =>
    windows(
      { ...panes, across: count },
      [-width / 2 + margin * width, margin * high],
      [width * (1 - 2 * margin), high * (1 - 2 * margin)],
      z + 0.002,
    );
  return [
    ...block(wall, [wide, high, deep], { top }),
    ...twoSides(face(wide, deep / 2, panes.across), face(deep, wide / 2, across)),
  ];
}

/** A house with a pitched roof, whose ridge runs from left to right. */
export function cottage(
  wall: Colour,
  roof: Colour,
  [wide, high, deep]: Vector,
  { rise = 0.5, ...panes }: Panes & { rise?: number },
): Mesh {
  const top = rise * deep;
  return [
    ...building(wall, [wide, high, deep], panes),
    ...put(gable(roof, wall, [1.0 * wide, top, 1.14 * deep]), [0, high, 0]),
  ];
}

/**
 * A roof as in East Asia: its slopes are hollow, and its corners rise. The ridge is this long; without one, all slopes meet
 * in a point.
 */
export function curvedRoof(colour: Colour, [wide, high, deep]: Vector, ridge: number, lift = 0.05, fine = 8): Mesh {
  const [a, b, r] = [wide / 2, deep / 2, ridge / 2];
  const up = fine > 6 ? 4 : 3;
  const at = (x: number, z: number, corner: number, up: number): Vector => [
    x,
    high * up ** 1.55 + lift * Math.abs(corner) ** 4 * (1 - up) ** 2,
    z,
  ];
  const long = (right: number, up: number) => {
    const s = 2 * right - 1;
    return at(s * (a + (r - a) * up), b * (1 - up), s, up);
  };
  const short = (right: number, up: number) => {
    const s = 2 * right - 1;
    return at(s * b * (1 - up), a + (r - a) * up, s, up);
  };
  const [front, side] = [surface(colour, fine, up, long), surface(colour, fine - 2, up, short)];
  // Below it is dark, and its edge is as thick as its tiles.
  const edge = toned(colour, 0.62);
  const rim = (make: typeof long, steps: number) =>
    each(steps, (i) => {
      const [left, right] = [make(i / steps, 0), make((i + 1) / steps, 0)];
      const down = ([x, y, z]: Vector): Vector => [x, y - 0.14 * high, z];
      return flat(edge, down(left), down(right), right, left);
    });
  const half = [...front, ...rim(long, fine), ...put([...side, ...rim(short, fine - 2)], [0, 0, 0], 1, Math.PI / 2)];
  return [...half, ...put(half, [0, 0, 0], 1, Math.PI)];
}

/** A dome on its drum, with something golden on top. */
export function dome(colour: Colour, radius: number, { drum = 0.3, wall = STONE, pointed = 1, tip = 0.35 } = {}): Mesh {
  // A small one looks as round with fewer sides.
  const [steps, sides] = radius > 0.09 ? [6, 16] : radius > 0.04 ? [4, 12] : [3, 8];
  const base = drum * radius;
  const rings = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const angle = (i / steps) * (Math.PI / 2);
    return [i === steps ? 0 : radius * Math.cos(angle), base + radius * pointed * Math.sin(angle)];
  });
  return [
    ...(drum ? turned(wall, sides, [1.02 * radius, 0], [1.02 * radius, base]) : []),
    ...turned(colour, sides, ...rings),
    ...(tip
      ? put(
          turned(GOLD, 6, [0.07, 0], [0.13, 0.35], [0.03, 0.5], [0, 1]),
          [0, base + 0.98 * radius * pointed, 0],
          tip * radius,
        )
      : []),
  ];
}

// ---- What only a few of them need

/** A bus with two decks. */
export const bus = (colour: Colour): Mesh => [
  ...put(
    building(colour, [0.21, 0.115, 0.075], { across: 5, up: 2, share: 0.66, margin: 0.08, top: toned(colour, 1.12) }),
    [0, 0.018, 0],
  ),
  ...row(2, [-0.062, 0.02, 0.036], [0.062, 0.02, 0.036], () => put(ball(DARK, 8), [0, 0, 0], [0.02, 0.02, 0.006])),
];

/** A dome like an onion, striped in two colours. */
export function onion(colours: [Colour, Colour], radius: number, sides = 12): Mesh {
  const outline = [
    [0.66, 0],
    [0.95, 0.26],
    [1, 0.5],
    [0.82, 0.86],
    [0.42, 1.2],
    [0.13, 1.45],
    [0, 1.75],
  ] as const;
  const at = (i: number, ring: number) => {
    const [wide, high] = outline[ring] as readonly [number, number];
    return around(i, sides, wide * radius, high * radius);
  };
  return [
    ...each(sides, (i) =>
      each(6, (n) =>
        flat(colours[i % 2] as Colour, at(i, n), at(i + 1, n), ...(n < 5 ? [at(i + 1, n + 1)] : []), at(i, n + 1)),
      ),
    ),
    ...put(turned(GOLD, 6, [0.07, 0], [0.12, 0.2], [0.03, 0.34], [0, 0.8]), [0, 1.6 * radius, 0], radius),
  ];
}

/** The same shape, but leaning to the right: by this much for each step up. */
export const leaned = (mesh: Mesh, by: number): Mesh =>
  mesh.map((part, i) => (i % PARTS === 0 ? part + by * (mesh[i + 1] as number) : part));

type Layer = [radius: number, height: number, colour?: Colour];

/** A rock, a hill or a mountain, as rough as if it had grown. Every layer can say what colour it has from there on. */
export function rock(colour: Colour, sides: number, seed: number, ...layers: Layer[]): Mesh {
  const roll = dice(seed);
  const corners = layers.map(([radius, height], n) =>
    Array.from({ length: sides }, (_, i): Vector => {
      const [x, , z] = around(i + (n % 2 ? 0.35 : 0), sides, radius * (0.82 + 0.36 * roll()), 0);
      return [x, n ? height * (0.92 + 0.16 * roll()) : height, z];
    }),
  );
  const at = (n: number, i: number) => corners[n]?.[i % sides] as Vector;
  const last = layers.length - 1;
  const [end, top, cover = colour] = layers[last] as Layer;
  return [
    ...each(last, (n) => {
      const own = layers[n]?.[2] ?? colour;
      const isTip = n === last - 1 && end === 0;
      return each(sides, (i) =>
        isTip
          ? flat(own, at(n, i), at(n, i + 1), [0, top, 0])
          : [
              ...flat(own, at(n, i), at(n, i + 1), at(n + 1, i)),
              ...flat(own, at(n, i + 1), at(n + 1, i + 1), at(n + 1, i)),
            ],
      );
    }),
    ...(end ? each(sides, (i) => flat(cover, at(last, i), at(last, i + 1), [0, top, 0])) : []),
  ];
}

/** A stall on the market, under a roof with stripes. */
export const stall = (cloth: Colour, goods: Colour): Mesh => [
  ...block(0xb98455, [0.1, 0.03, 0.05]),
  ...each(6, (i) => put(ball(goods, 5, true), [-0.036 + 0.015 * i, 0.03, 0.008 * (i % 2)], [0.01, 0.011, 0.01])),
  ...[-1, 1].flatMap((x) => bar(0x8b5a3c, [0.048 * x, 0, 0.024], [0.048 * x, 0.082, 0.024], 0.006)),
  ...each(5, (i) =>
    sheet(
      i % 2 ? WHITE : cloth,
      [-0.06 + 0.024 * i, 0.078, 0.042],
      [-0.036 + 0.024 * i, 0.078, 0.042],
      [-0.036 + 0.024 * i, 0.104, -0.02],
      [-0.06 + 0.024 * i, 0.104, -0.02],
    ),
  ),
];

/** A small taxi with three wheels. */
export const rickshaw = (body: Colour, roof: Colour): Mesh => [
  ...put(block(body, [0.085, 0.032, 0.05]), [0, 0.012, 0]),
  ...put(block(0x6db7e6, [0.05, 0.026, 0.044], { narrow: 0.9 }), [0.0, 0.044, 0]),
  ...put(block(roof, [0.064, 0.012, 0.052]), [-0.006, 0.068, 0]),
  ...row(2, [-0.026, 0.012, 0.026], [0.03, 0.012, 0.026], () => put(ball(DARK, 7), [0, 0, 0], [0.013, 0.013, 0.004])),
];

/** A camel that waits for somebody. */
export const camel = (): Mesh => {
  const fur = 0xcf9352;
  return [
    ...put(ball(fur, 7), [0, 0.075, 0], [0.052, 0.028, 0.026]),
    ...put(ball(fur, 6), [-0.004, 0.105, 0], [0.024, 0.026, 0.018]),
    ...put(block(0xe04a4a, [0.034, 0.012, 0.05]), [0.002, 0.094, 0]),
    ...[-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z) => put(block(toned(fur, 0.9), [0.011, 0.066, 0.011]), [0.033 * x, 0, 0.012 * z])),
    ),
    ...put(block(fur, [0.014, 0.075, 0.014], { narrow: 0.8 }), [0.06, 0.07, 0]),
    ...put(block(fur, [0.036, 0.016, 0.016]), [0.07, 0.14, 0]),
  ];
};

/** A great wheel, with cabins that always hang down. It faces us. */
export function wheel(radius: number, frame: Colour, cabins: Colour[]): Mesh {
  const count = 12;
  const hub: Vector = [0, 1.22 * radius, 0];
  const at = (i: number, far: number, z: number): Vector => {
    const angle = (i / count) * 2 * Math.PI;
    return [far * Math.sin(angle), hub[1] + far * Math.cos(angle), z];
  };
  const z = 0.09 * radius;
  return [
    ...[-z, z].flatMap((side) =>
      each(count, (i) => [
        ...bar(frame, at(i, radius, side), at(i + 1, radius, side), 0.045 * radius),
        ...bar(frame, at(i, 0.8 * radius, side), at(i + 1, 0.8 * radius, side), 0.025 * radius),
        ...bar(frame, [0, hub[1], side], at(i, radius, side), 0.02 * radius),
      ]),
    ),
    ...each(count, (i) => {
      const [x, y] = at(i, radius, 0);
      return put(
        block(cabins[i % cabins.length] as Colour, [0.17 * radius, 0.14 * radius, 0.16 * radius], { top: WHITE }),
        [x, y - 0.09 * radius, 0],
      );
    }),
    ...put(ball(GOLD, 7), hub, [0.1 * radius, 0.1 * radius, 0.16 * radius]),
    ...[-1, 1].flatMap((side) =>
      [-1, 1].flatMap((ahead) =>
        bar(
          toned(frame, 0.8),
          [0, hub[1], ahead * 0.15 * radius],
          [0.5 * radius * side, 0, ahead * 0.26 * radius],
          0.06 * radius,
        ),
      ),
    ),
  ];
}

/** A line with bright flags on it, from one point to another. */
export function bunting(from: Vector, to: Vector, count: number, colours: Colour[], size = 0.026): Mesh {
  const at = (share: number): Vector => {
    const [x, y, z] = from.map((part, i) => part + ((to[i] as number) - part) * share) as Vector;
    return [x, y - 0.12 * Math.sin(share * Math.PI) * Math.hypot(to[0] - from[0], to[1] - from[1]), z];
  };
  return each(count, (i) => {
    const [x, y, z] = at((i + 0.5) / count);
    // Every flag hangs down and faces us, wherever the line leads.
    const half = 0.42 * size;
    return [
      ...bar(0xf4f1ea, at(i / count), at((i + 1) / count), 0.005),
      ...sheet(
        colours[i % colours.length] as Colour,
        [x - half, y - size, z],
        [x + half, y - size, z],
        [x + half, y, z],
        [x - half, y, z],
      ),
    ];
  });
}

/** How many numbers a shape has must be a multiple of this, or it has been put together wrongly. */
export const isWhole = (mesh: Mesh) => mesh.length % (3 * PARTS) === 0 && mesh.every(Number.isFinite);
