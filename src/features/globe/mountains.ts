import { around, ball, bright, type Colour, dice, each, flat, type Mesh, put } from "./kit";
import type { Vector } from "./sphere";

type Roll = () => number;

const mix = (from: Vector, to: Vector, share: number) =>
  from.map((part, i) => part + share * ((to[i] as number) - part)) as Vector;

// ---- Rock

/** What a mountain is made of, from its foot to its top. */
type Rock = {
  foot: Colour;
  slope: Colour;
  cliff: Colour;
  top: Colour;
  /** How much of the highest summit that takes up. All the others have it from the same height on. */
  cap: number;
};

const ALPINE: Rock = { foot: 0x79ab62, slope: 0xaaa0bd, cliff: 0x968ab0, top: 0xffffff, cap: 0.42 };
const ARID: Rock = { foot: 0xe3b877, slope: 0xd99f6f, cliff: 0xc78a60, top: 0xefc793, cap: 0.26 };
const HIGH_ARID: Rock = { foot: 0xd8ba84, slope: 0xc9ab92, cliff: 0xb79882, top: 0xffffff, cap: 0.34 };
const HIGHLAND: Rock = { foot: 0x8cc35d, slope: 0xbfa984, cliff: 0xab9672, top: 0xd9c897, cap: 0.3 };
const ICY: Rock = { foot: 0xdceafa, slope: 0xa3b1d3, cliff: 0x8f9ec4, top: 0xffffff, cap: 0.6 };

type Summit = [x: number, z: number, radius: number, height: number];

/** One summit. Ridges run down from it, with gullies between them, in which the snow reaches further down. */
function summit(roll: Roll, { foot, slope, cliff, top }: Rock, radius: number, height: number, line: number): Mesh {
  const sides = 2 * (4 + Math.floor(roll() * 2));
  const start = roll();
  const peak: Vector = [(roll() - 0.5) * 0.3 * radius, height, (roll() - 0.5) * 0.2 * radius];
  const ring = (share: number, ridge: number, gully: number, sink: number) =>
    Array.from({ length: sides }, (_, i) => {
      const isRidge = i % 2 === 0;
      const wide = (isRidge ? ridge : gully) * radius * (0.88 + 0.24 * roll());
      const point = around(i + start + 0.35 * (roll() - 0.5), sides, wide, height * (share - (isRidge ? 0 : sink)));
      return [point[0] + share * peak[0], Math.max(point[1], 0), point[2] + share * peak[2]] as Vector;
    });
  // Below that line there is no snow, however high the summit is.
  const isBare = line > 0.86 * height;
  const share = isBare ? 0.68 : Math.max(line / height, 0.42);
  // The slopes are steeper the higher they are.
  const wide = 0.12 + 0.78 * (1 - share) ** 1.12;
  const rings = [ring(0, 1, 0.84, 0), ring(0.27, 0.7, 0.52, 0.04), ring(share, wide, 0.66 * wide, 0.13)];
  const at = (level: number, i: number) => (rings[level] as Vector[])[i % sides] as Vector;
  return each(sides, (i) => {
    const rock = roll() < 0.4 ? cliff : slope;
    return [
      ...flat(roll() < 0.8 ? foot : slope, at(0, i), at(0, i + 1), at(1, i + 1), at(1, i)),
      ...flat(rock, at(1, i), at(1, i + 1), at(2, i + 1)),
      ...flat(slope, at(1, i), at(2, i + 1), at(2, i)),
      ...flat(isBare ? rock : top, at(2, i), at(2, i + 1), peak),
    ];
  });
}

/** Several summits that belong together. */
function range(seed: number, rock: Rock, summits: Summit[]): Mesh {
  const roll = dice(seed);
  const line = (1 - rock.cap) * Math.max(...summits.map(([, , , height]) => height));
  return summits.flatMap(([x, z, radius, height]) => put(summit(roll, rock, radius, height, line), [x, 0, z]));
}

const GREAT: Summit[] = [
  [0, 0, 0.96, 1.6],
  [-0.8, 0.12, 0.62, 0.98],
  [0.74, 0.2, 0.7, 1.14],
  [0.2, 0.56, 0.46, 0.46],
];
const LONG: Summit[] = [
  [-0.98, -0.06, 0.58, 0.9],
  [-0.3, 0, 0.8, 1.44],
  [0.52, -0.08, 0.68, 1.12],
  [1.16, 0.12, 0.48, 0.68],
  [-0.66, 0.46, 0.4, 0.38],
];
const TWIN: Summit[] = [
  [-0.38, 0, 0.78, 1.5],
  [0.46, 0.1, 0.72, 1.24],
  [0.02, 0.52, 0.4, 0.4],
];
const LONE: Summit[] = [
  [0.04, -0.04, 0.86, 1.72],
  [-0.62, 0.26, 0.46, 0.52],
  [0.66, 0.3, 0.42, 0.4],
];

/**
 * A long wall of rock with a jagged crest, whose heights are given from left to right. From its peaks spurs run down on
 * both sides, and between them there are gullies.
 */
function wall(
  seed: number,
  { foot, slope, cliff, top, cap }: Rock,
  long: number,
  deep: number,
  heights: number[],
): Mesh {
  const roll = dice(seed);
  const [last, highest] = [heights.length - 1, Math.max(...heights)];
  const line = (1 - cap) * highest;
  const columns = heights.map((height, i) => {
    const isSpur = height >= Math.max(heights[i - 1] ?? 0, heights[i + 1] ?? 0);
    const crest: Vector = [
      long * ((2 * i) / last - 1) + 0.12 * (roll() - 0.5),
      height,
      0.16 * Math.sin(1.4 * i + seed) + 0.08 * (roll() - 0.5),
    ];
    return [1, -1].map((way) => {
      const far = way * deep * (isSpur ? 1.05 : 0.6) * (0.36 + (0.64 * height) / highest) * (0.78 + 0.44 * roll());
      const low: Vector = [crest[0] + (isSpur ? 0.34 : 0.14) * (roll() - 0.5), 0, crest[2] + far];
      const half = mix(crest, low, isSpur ? 0.56 : 0.4);
      const middle: Vector = [half[0] + 0.1 * (roll() - 0.5), height * (isSpur ? 0.46 : 0.26), half[2]];
      const snow = line - (isSpur ? 0 : 0.14);
      const share = Math.min(Math.max((height - snow) / Math.max(height - middle[1], 0.01), 0), 1);
      return [crest, mix(crest, middle, share), middle, low];
    });
  });
  return [0, 1].flatMap((side) =>
    each(last, (i) => {
      // Seen from its own side, the next one is on the right in front, and on the left behind.
      const [left, right] = (side ? [i + 1, i] : [i, i + 1]).map((at) => columns[at]?.[side]) as [Vector[], Vector[]];
      const rock = roll() < 0.4 ? cliff : slope;
      const colours = [top, rock, roll() < 0.85 ? foot : rock];
      return colours.flatMap((colour, level) => {
        const [a, b] = [left[level + 1], right[level + 1]] as [Vector, Vector];
        const [c, d] = [right[level], left[level]] as [Vector, Vector];
        return a[1] === d[1] && b[1] === c[1] ? [] : flat(colour, a, b, c, d);
      });
    }),
  );
}

const JAGGED = [0, 0.42, 0.34, 0.92, 0.66, 1.46, 0.9, 1.16, 0.56, 0.72, 0.3, 0];
const SPLIT = [0, 0.6, 0.46, 1.22, 0.8, 0.98, 0.42, 0.56, 0.4, 0.86, 0.3, 0];

/** One of the layers from which the weather has made a mountain: how wide it is, how high it reaches, and its colour. */
type Layer = [share: number, high: number, colour: Colour];

/** Layers of several colours one over the other, steep in the hard ones and flat on top of them. None is quite like the next. */
function layered(seed: number, sides: number, [wide, tall, deep]: Vector, layers: Layer[], rough = 0.08): Mesh {
  const roll = dice(seed);
  // Ribs that run down all layers
  const ribs = Array.from({ length: sides }, (_, i) => ({
    far: (i % 2 ? 0.84 : 1.02) * (0.88 + 0.24 * roll()),
    turn: i + 0.4 * (roll() - 0.5),
  }));
  const rings = layers.map(([share, y]) =>
    ribs.map(({ far, turn }): Vector => {
      const [x, , z] = around(turn, sides, share * far * (1 + rough * (roll() - 0.5)), 0);
      return [x * wide, y * tall, z * deep];
    }),
  );
  return rings.flatMap((ring, level) => {
    const above = rings[level + 1];
    const [, high, colour] = layers[level] as Layer;
    const at = (list: Vector[], i: number) => list[i % sides] as Vector;
    // The ribs reach further out than what is between them, so the top is only whole around its middle.
    if (!above) return each(sides, (i) => flat(colour, at(ring, i), at(ring, i + 1), [0, high * tall, 0]));
    return each(sides, (i) => flat(colour, at(ring, i), at(ring, i + 1), at(above, i + 1), at(above, i)));
  });
}

const [SCREE, RUST, CREAM, OCHRE] = [0xe2b16e, 0xc97c4b, 0xf2d09a, 0xd9975c] as const;

/** Steps that lead up to a point. */
const STEPPED: Layer[] = [
  [1.14, 0, SCREE],
  [0.86, 0.2, RUST],
  [0.78, 0.42, CREAM],
  [0.7, 0.46, OCHRE],
  [0.6, 0.66, CREAM],
  [0.51, 0.7, RUST],
  [0.34, 0.92, CREAM],
  [0.12, 1, CREAM],
];
/** A table: its cliffs are high and its top is flat. */
const TABLE: Layer[] = [
  [1.24, 0, SCREE],
  [1, 0.3, RUST],
  [0.97, 0.52, CREAM],
  [0.92, 0.6, OCHRE],
  [0.9, 0.86, RUST],
  [0.87, 1, 0xf0c184],
];

// ---- Green hills

type Greens = { low: Colour; middle: Colour; high: Colour; trees: Colour };

const MEADOWS: Greens = { low: 0x8bd05c, middle: 0x8ed05c, high: 0xa9e06f, trees: 0x4a9f45 };
const FORESTS: Greens = { low: 0x6ab65a, middle: 0x6cb65c, high: 0x89c96c, trees: 0x35814b };
const DRY: Greens = { low: 0xd3cb70, middle: 0xd3ca6a, high: 0xe6df8c, trees: 0x7d9a4c };

/** A round hill that rises softly out of the ground. No two sides of it are quite the same. */
function hill(roll: Roll, { low, middle, high }: Greens, radius: number, height: number): Mesh {
  const [sides, start] = [16, 6 * roll()];
  const colours = [low, low, middle, high, high];
  const outline = [1.18, 0.96, 0.74, 0.5, 0.26, 0];
  const heightAt = (share: number) => height * Math.cos(Math.min(share / 1.18, 1) * (Math.PI / 2)) ** 1.5;
  const corner = (level: number, i: number, colour: Colour) => {
    const [share, turn] = [outline[level] as number, (2 * Math.PI * i) / sides];
    const wobble = 1 + 0.08 * Math.sin(3 * turn + start) + 0.05 * Math.sin(5 * turn - start);
    const [x, , z] = around(i, sides, 1, 0);
    // Its surface has no edges, so that light and shade have a round border.
    const steep = (heightAt(share - 0.02) - heightAt(share + 0.02)) / (0.04 * radius);
    const facing = Math.hypot(steep, 1);
    const far = share * radius * wobble;
    return [x * far, heightAt(share), z * far, (x * steep) / facing, 1 / facing, (z * steep) / facing, colour];
  };
  return colours.flatMap((colour, level) =>
    each(sides, (i) => {
      const [a, b] = [corner(level, i, colour), corner(level, i + 1, colour)];
      const [c, d] = [corner(level + 1, i + 1, colour), corner(level + 1, i, colour)];
      return level < colours.length - 1 ? [...a, ...b, ...c, ...a, ...c, ...d] : [...a, ...b, ...c];
    }),
  );
}

/** Round hills one behind the other, with little woods on them. */
function downs(
  seed: number,
  greens: Greens,
  hills: Summit[],
  woods: [x: number, y: number, z: number, size: number][],
): Mesh {
  const roll = dice(seed);
  return [
    ...hills.flatMap(([x, z, radius, height]) => put(hill(roll, greens, radius, height), [x, 0, z])),
    ...woods.flatMap(([x, y, z, size]) =>
      put(ball(greens.trees, 6), [x, y, z], [size, 1.1 * size * (0.9 + 0.3 * roll()), size]),
    ),
  ];
}

const ROUND: Summit[] = [
  [-0.4, -0.12, 0.74, 0.66],
  [0.5, -0.02, 0.66, 0.5],
  [0.02, 0.4, 0.5, 0.3],
];
const ROUND_WOODS: [number, number, number, number][] = [
  ...([
    [-0.86, 0.36, 0.14, 0.1],
    [-0.72, 0.4, 0.26, 0.12],
    [-0.92, 0.22, 0.3, 0.09],
  ] as [number, number, number, number][]),
  ...([
    [0.86, 0.3, 0.2, 0.11],
    [0.98, 0.2, 0.24, 0.09],
  ] as [number, number, number, number][]),
  ...([
    [0.1, 0.34, 0.44, 0.09],
    [0.24, 0.27, 0.5, 0.1],
  ] as [number, number, number, number][]),
];
const FAR: Summit[] = [
  [-0.86, 0, 0.5, 0.36],
  [0.02, -0.12, 0.76, 0.6],
  [0.86, 0.04, 0.56, 0.44],
  [-0.4, 0.36, 0.44, 0.26],
];
const FAR_WOODS: [number, number, number, number][] = [
  ...([
    [0.36, 0.42, 0.24, 0.12],
    [0.22, 0.44, 0.32, 0.1],
    [0.48, 0.28, 0.34, 0.1],
  ] as [number, number, number, number][]),
  ...([
    [-1.08, 0.24, 0.26, 0.1],
    [-0.94, 0.26, 0.32, 0.09],
  ] as [number, number, number, number][]),
  ...([
    [1.18, 0.26, 0.26, 0.09],
    [-0.3, 0.27, 0.46, 0.09],
  ] as [number, number, number, number][]),
];

/** Towers of limestone with woods on top, as in the south of China. */
function karst(seed: number, towers: Summit[]): Mesh {
  const layers: Layer[] = [
    [1.2, 0, 0x5cab4f],
    [0.92, 0.16, 0xc9c5b2],
    [0.86, 0.46, 0xb3ae9b],
    [0.8, 0.62, 0x4da04b],
    [0.62, 0.84, 0x5fb353],
    [0.28, 0.98, 0x7ac764],
  ];
  return towers.flatMap(([x, z, radius, height], i) =>
    put(layered(seed + i, 8, [radius, height, radius], layers), [x, 0, z]),
  );
}

/** Fields that lead up a hill like stairs. In some of them there is water, in which one can see the sky. */
function terraces(seed: number, [wide, high, deep]: Vector, count: number): Mesh {
  const roll = dice(seed);
  return each(count, (i) => {
    const [share, step] = [1 - (0.86 * i) / count, high / count];
    const field = (i + seed) % 3 === 1 ? 0xa9dff0 : i % 2 ? 0xb9e06a : 0x9bd45a;
    const layers: Layer[] = [
      [share + 0.02, 0, 0x6ba648],
      [share, 0.86, 0xd8ec96],
      [share - 0.045, 1, field],
    ];
    const aside = 0.1 * i * (roll() - 0.3);
    return put(layered(seed, 11, [wide, step, deep], layers, 0.03), [aside, i * step, -0.07 * i]);
  });
}

// ---- Fire

/** A cone whose snow reaches further down in its gullies, with a hole in its top. */
function volcano(seed: number, isActive: boolean): Mesh {
  const roll = dice(seed);
  const [foot, slope, dark, cap] = isActive
    ? [0x97b562, 0xa78c86, 0x8b7276, 0xb79a90]
    : [0x79ab62, 0x9c91a8, 0x867b96, 0xffffff];
  const sides = 14;
  const ring = (ridge: number, gully: number, high: number, sink: number) =>
    Array.from({ length: sides }, (_, i) => {
      const isRidge = i % 2 === 0;
      return around(
        i + 0.3 * (roll() - 0.5),
        sides,
        (isRidge ? ridge : gully) * (0.94 + 0.12 * roll()),
        high - (isRidge ? 0 : sink),
      );
    });
  const rings = [
    ring(1.06, 0.9, 0, 0),
    ring(0.7, 0.58, 0.24, 0.03),
    ring(0.36, 0.34, 0.72, 0.18),
    ring(0.17, 0.16, 1.16, 0.03),
  ];
  const inside = ring(0.1, 0.1, 1.06, 0);
  const at = (list: Vector[] | undefined, i: number) => (list as Vector[])[i % sides] as Vector;
  return [
    ...each(sides, (i) => {
      const rock = roll() < 0.45 ? dark : slope;
      return [foot, rock, cap].flatMap((colour, level) => {
        const [low, high] = [rings[level], rings[level + 1]];
        return flat(colour, at(low, i), at(low, i + 1), at(high, i + 1), at(high, i));
      });
    }),
    ...each(sides, (i) =>
      flat(isActive ? dark : 0xd5e3f5, at(rings[3], i), at(rings[3], i + 1), at(inside, i + 1), at(inside, i)),
    ),
    ...bright(isActive ? 0xff8a4c : 0xe9f1fb, ...inside),
    ...(isActive ? SMOKE : []),
  ];
}

const SMOKE: Mesh = [
  ...put(ball(0xe9e6ee, 8), [0.05, 1.3, 0], [0.16, 0.13, 0.15]),
  ...put(ball(0xf4f2f7, 8), [0.2, 1.52, 0], [0.22, 0.17, 0.2]),
  ...put(ball(0xffffff, 8), [0.44, 1.74, 0], [0.28, 0.2, 0.25]),
];

// ---- Sand

/** A long wave of sand: its crest winds about, one slope lies in the light and the other in the shade. */
function dune(long: number, high: number, bend: number): Mesh {
  const steps = 14;
  const at = (i: number) => {
    const along = (2 * i) / steps - 1;
    const rise = (1 - along ** 2) ** 0.7;
    const z = 0.16 * Math.sin(along * bend + 0.5);
    return {
      back: [along * long, 0, z - 0.34 * rise] as Vector,
      crest: [along * long, high * rise, z] as Vector,
      front: [along * long, 0, z + 0.2 * rise] as Vector,
    };
  };
  return each(steps, (i) => {
    const [a, b] = [at(i), at(i + 1)];
    return [
      ...bright(0xf9c564, a.front, b.front, b.crest, a.crest),
      ...bright(0xffedbb, a.crest, b.crest, b.back, a.back),
    ];
  });
}

export const MOUNTAINS = {
  greatAlp: range(4, ALPINE, GREAT),
  longAlp: range(9, ALPINE, LONG),
  twinAlp: range(17, ALPINE, TWIN),
  loneAlp: range(26, ALPINE, LONE),
  wideAlp: wall(3, ALPINE, 1.4, 0.66, JAGGED),
  greatCrag: range(5, ARID, GREAT),
  wideCrag: wall(6, ARID, 1.4, 0.6, SPLIT),
  jaggedCrag: wall(11, ARID, 1.3, 0.62, JAGGED),
  steppedCrag: [
    ...put(layered(8, 10, [0.98, 1.16, 0.74], STEPPED), [-0.2, 0, 0]),
    ...put(layered(21, 9, [0.5, 0.62, 0.42], STEPPED), [0.86, 0, 0.18]),
  ],
  highCrag: range(21, HIGH_ARID, TWIN),
  wideHighCrag: wall(19, HIGH_ARID, 1.4, 0.64, JAGGED),
  greatHighland: range(8, HIGHLAND, GREAT),
  longHighland: range(18, HIGHLAND, LONG),
  wideHighland: wall(9, HIGHLAND, 1.45, 0.68, SPLIT),
  greatGlacier: range(6, ICY, GREAT),
  longGlacier: range(14, ICY, LONG),
  wideGlacier: wall(5, ICY, 1.4, 0.66, SPLIT),
  volcano: volcano(3, false),
  smokingVolcano: volcano(12, true),
  hills: downs(7, MEADOWS, ROUND, ROUND_WOODS),
  longHills: downs(15, MEADOWS, FAR, FAR_WOODS),
  darkHills: downs(23, FORESTS, ROUND, [...ROUND_WOODS, ...FAR_WOODS.slice(3, 5)]),
  longDarkHills: downs(31, FORESTS, FAR, FAR_WOODS),
  dryHills: downs(11, DRY, ROUND, ROUND_WOODS.slice(1, 6)),
  longDryHills: downs(19, DRY, FAR, FAR_WOODS.slice(0, 5)),
  karst: karst(5, [
    [-0.52, -0.1, 0.34, 1.12],
    [0.06, -0.22, 0.38, 1.4],
    [0.6, 0, 0.33, 0.92],
    [-0.16, 0.26, 0.28, 0.7],
    [0.98, 0.2, 0.22, 0.5],
  ]),
  longKarst: karst(40, [
    [-0.94, 0, 0.3, 0.74],
    [-0.36, -0.14, 0.38, 1.26],
    [0.3, 0.08, 0.3, 0.84],
    [0.82, -0.08, 0.35, 1.08],
    [-0.62, 0.32, 0.24, 0.46],
  ]),
  terraces: terraces(3, [1.05, 0.72, 0.78], 6),
  wideTerraces: terraces(7, [1.3, 0.58, 0.72], 5),
  mesa: [
    ...put(layered(3, 11, [0.78, 0.42, 0.56], TABLE), [-0.2, 0, 0]),
    ...put(layered(7, 9, [0.28, 0.32, 0.24], TABLE), [0.8, 0, 0.24]),
  ],
  buttes: [
    ...put(layered(4, 8, [0.3, 0.68, 0.24], TABLE), [-0.52, 0, 0]),
    ...put(layered(9, 10, [0.48, 0.4, 0.36], TABLE), [0.34, 0, 0.12]),
    ...put(layered(13, 7, [0.13, 0.46, 0.12], TABLE), [-0.04, 0, 0.44]),
  ],
  dunes: [
    ...dune(1.05, 0.26, 3.4),
    ...put(dune(0.7, 0.18, 2.6), [0.34, 0, 0.62]),
    ...put(dune(0.55, 0.15, 3), [-0.55, 0, -0.6]),
  ],
  longDunes: [...dune(1.3, 0.24, 4.4), ...put(dune(0.8, 0.19, 3.2), [-0.42, 0, 0.58])],
} satisfies Record<string, Mesh>;
