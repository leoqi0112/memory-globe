import { around, ball, bar, block, type Colour, dice, each, flat, type Mesh, put, surface, turned } from "../kit";
import type { Vector } from "../sphere";
import { building, ground, patch, rock, row, strip, TURN, toned, tower, trees, WHITE, windows } from "./parts";
import { house } from "./town-parts";

// ---- Sydney

/** One of the shells: how long, how high and how wide it is. It opens to the right. */
function shell(long: number, high: number, wide: number): Mesh {
  const lean = 0.32 * high;
  /** A pointed arch, from the ground in front to the ridge. */
  const at = (back: number, up: number, side: number): Vector => {
    const size = Math.cos((back * Math.PI) / 2) ** 0.8;
    const y = high * size * (1 - (1 - up) ** 1.7);
    return [-long * back + (lean * y) / high, y, side * (wide / 2) * size * (1 - up) ** 0.72];
  };
  const [cream, joint] = [0xfffdf6, 0xe4e8f2];
  return [
    // Seen from the front, the first share leads to the left on one side and to the right on the other.
    ...surface(cream, 6, 5, (share, up) => at(1 - share, up, 1)),
    ...surface(cream, 6, 5, (share, up) => at(share, up, -1)),
    // The ribs that run up to the ridge
    ...each(2, (i) =>
      each(5, (n) => bar(joint, at(0.26 + 0.3 * i, n / 5, 1.01), at(0.26 + 0.3 * i, (n + 1) / 5, 1.01), 0.005)),
    ),
    // Glass, a little inside
    ...each(5, (n) => {
      const [low, up] = [n / 5, (n + 1) / 5];
      const inside = ([x, y, z]: Vector): Vector => [x - 0.03, y, z];
      return flat(0x7f6a58, inside(at(0, low, 1)), inside(at(0, low, -1)), inside(at(0, up, -1)), inside(at(0, up, 1)));
    }),
  ];
}

function operaHouse(): Mesh {
  const podium = 0xe2b795;
  const hall = (size: number): Mesh => [
    ...put(shell(0.17, 0.2, 0.17), [0.215, 0, 0], size),
    ...put(shell(0.22, 0.3, 0.22), [0.08, 0, 0], size),
    ...put(shell(0.21, 0.37, 0.24), [-0.075, 0, 0], size),
    ...put(shell(0.16, 0.23, 0.19), [-0.175, 0, 0], size, Math.PI),
  ];
  return [
    ...block(toned(podium, 0.9), [0.72, 0.035, 0.42], { top: podium }),
    ...put(block(toned(podium, 0.94), [0.62, 0.035, 0.36], { top: toned(podium, 1.05) }), [0.0, 0.035, 0]),
    ...windows({ across: 14, up: 1, share: 0.62, colour: 0x8b5f4b }, [-0.29, 0.04], [0.58, 0.026], 0.182),
    ...put(hall(1), [0.03, 0.07, -0.07]),
    ...put(hall(0.8), [0.04, 0.07, 0.1]),
    ...put(shell(0.08, 0.1, 0.09), [-0.27, 0.07, 0.11], 1, 0),
  ];
}

/** "The coathanger", between its two pairs of towers. */
function harbourBridge(): Mesh {
  const steel = 0x77879f;
  const half = 0.52;
  const steps = 12;
  const arc = (i: number, high: number, foot: number): Vector => {
    const x = (2 * i) / steps - 1;
    return [half * x, foot + (high - foot) * (1 - x * x), 0];
  };
  const truss = [
    ...each(steps, (i) => [
      ...bar(steel, arc(i, 0.38, 0.1), arc(i + 1, 0.38, 0.1), 0.018),
      ...bar(steel, arc(i, 0.3, 0.02), arc(i + 1, 0.3, 0.02), 0.018),
      ...bar(steel, arc(i, 0.38, 0.1), arc(i + 1, 0.3, 0.02), 0.01),
    ]),
    ...each(steps - 1, (i) => {
      const [x, y] = arc(i + 1, 0.3, 0.02);
      return bar(steel, [x, 0.14, 0], [x, Math.max(y, 0.14) + 0.07, 0], 0.009);
    }),
  ];
  return [
    ...[...put(truss, [0, 0, 0.04]), ...put(truss, [0, 0, -0.04])],
    ...put(block(toned(steel, 0.86), [1.0, 0.02, 0.1], { top: 0xa9b4c6 }), [0, 0.13, 0]),
    ...row(2, [-half - 0.01, 0, 0], [half + 0.01, 0, 0], () =>
      [-1, 1].flatMap((side) =>
        put(tower(0xe6d2ab, [0.036, 0], [0.032, 0.24, 0xd2bc92], [0.036, 0.245, 0xe6d2ab], [0.03, 0.27], [0, 0.271]), [
          0,
          0,
          0.07 * side,
        ]),
      ),
    ),
  ];
}

export const sydney = (): Mesh => [
  // The harbour, with foam around the point on which the opera house stands
  ...ground(0x4cc6f3, 0x2f8fd4),
  ...strip(0x74d8f7, 0.05, 0.4),
  ...strip(0x74d8f7, 0.03, -0.42),
  ...patch(0x9bd467, [-0.4, -0.18], [0.1, 0.085], 0.014),
  ...patch(0x9bd467, [0.42, -0.2], [0.09, 0.085], 0.014),
  ...put(harbourBridge(), [0.005, 0.01, -0.19], [0.79, 0.95, 0.8], 0.04),
  ...put(block(WHITE, [0.8, 0.004, 0.49]), [-0.02, 0, 0.09], 1, TURN),
  ...put(operaHouse(), [-0.02, 0, 0.09], 1.06, TURN),
  // A ferry
  ...put(
    [
      ...block(0x2f8a5c, [0.13, 0.022, 0.05], { top: 0xf6e2a5 }),
      ...put(block(0xf8e6ad, [0.09, 0.024, 0.036]), [0, 0.022, 0]),
      ...put(block(WHITE, [0.04, 0.016, 0.026]), [0.01, 0.046, 0]),
    ],
    [0.36, 0, 0.24],
    1,
    0.6,
  ),
  ...trees(["gum"], [-0.45, -0.12, 0.12], [0.47, -0.15, 0.12]),
];

// ---- Uluru

/** A kangaroo that hops to the right. */
const kangaroo = (): Mesh => {
  const [fur, belly] = [0xc9794a, 0xf0cfa6];
  return [
    ...put(ball(fur, 8), [0, 0.062, 0], [0.025, 0.034, 0.02]),
    ...put(ball(belly, 7), [0.009, 0.06, 0], [0.019, 0.027, 0.016]),
    ...put(ball(fur, 7), [0.014, 0.093, 0], [0.013, 0.02, 0.012]),
    ...put(ball(fur, 7), [0.028, 0.115, 0], [0.018, 0.011, 0.01]),
    ...[-1, 1].flatMap((z) => [
      ...bar(fur, [0.018, 0.12, 0.005 * z], [0.01, 0.142, 0.008 * z], 0.0065),
      ...put(ball(fur, 7), [-0.004, 0.038, 0.015 * z], [0.02, 0.022, 0.009]),
      ...bar(toned(fur, 0.86), [-0.008, 0.024, 0.016 * z], [0.004, 0.006, 0.016 * z], 0.009),
      ...put(block(toned(fur, 0.86), [0.04, 0.007, 0.01]), [0.014, 0, 0.016 * z]),
      ...bar(fur, [0.02, 0.084, 0.011 * z], [0.038, 0.068, 0.011 * z], 0.0065),
    ]),
    ...bar(fur, [-0.016, 0.042, 0], [-0.052, 0.012, 0], 0.015),
    ...bar(fur, [-0.05, 0.013, 0], [-0.088, 0.008, 0], 0.01),
  ];
};

export const uluru = (): Mesh => {
  const [light, middle, dark] = [0xea7a48, 0xd9603a, 0xb9472f];
  const roll = dice(11);
  const sides = 46;
  // Rain has cut grooves into its sides, from the top to the ground.
  const grooves = Array.from({ length: sides }, (_, i) => 1 - (i % 2 ? 0.04 + 0.07 * roll() : 0.035 * roll()));
  const layers = [
    [0.36, 0],
    [0.352, 0.06],
    [0.335, 0.115],
    [0.295, 0.15],
    [0.16, 0.166],
  ] as const;
  const at = (i: number, n: number): Vector => {
    const [far, y] = layers[n] as readonly [number, number];
    const [x, , z] = around(i, sides, far * (1 - (1 - (grooves[i % sides] as number)) * (1 - n / 6)), 0);
    // One end is a little higher than the other.
    return [x, y * (1 + 0.1 * (x / 0.36) + 0.07 * Math.sin(9 * x)), z];
  };
  return [
    ...ground(0xe88a4c, 0xa9482f),
    ...strip(0x8a7f86, 0.075, 0.33, TURN),
    ...strip(0xfff0c8, 0.005, 0.33, TURN, 0.007),
    ...put(
      [
        // Only its walls have stripes. On top it is smooth.
        ...each(3, (n) =>
          each(sides, (i) =>
            flat(i % 2 ? dark : i % 3 ? middle : light, at(i, n), at(i + 1, n), at(i + 1, n + 1), at(i, n + 1)),
          ),
        ),
        ...each(sides, (i) =>
          flat(toned(light, 0.97 + 0.03 * Math.sin(0.4 * i)), at(i, 3), at(i + 1, 3), at(i + 1, 4), at(i, 4)),
        ),
        ...flat(light, ...Array.from({ length: sides }, (_, i) => at(i, 4))),
      ],
      [0, 0, -0.13],
      [1.27, 1.2, 0.66],
      -0.1,
    ),
    ...put(kangaroo(), [-0.15, 0, 0.2], 1.35, -0.2),
    ...put(kangaroo(), [-0.32, 0, 0.19], 1.0, 0.1),
    // A van that goes around the whole country
    ...put(
      [
        ...put(block(0xfaf5ea, [0.14, 0.034, 0.062]), [0, 0.014, 0]),
        ...put(block(0x35b6c4, [0.142, 0.014, 0.064]), [0, 0.03, 0]),
        ...put(block(0xfaf5ea, [0.128, 0.034, 0.058], { narrow: 0.92 }), [-0.006, 0.048, 0]),
        ...windows({ across: 4, up: 1, share: 0.7, colour: 0x7fc4e4 }, [-0.062, 0.05], [0.112, 0.028], 0.0302),
        ...put(block(0xffa35c, [0.09, 0.012, 0.014]), [-0.01, 0.082, 0]),
        ...row(2, [-0.04, 0.014, 0.031], [0.042, 0.014, 0.031], () =>
          put(ball(0x3f4a68, 8), [0, 0, 0], [0.015, 0.015, 0.005]),
        ),
      ],
      [0.1, 0.006, 0.34],
      1.05,
      TURN,
    ),
    // The sign that warns of what jumps
    ...put(
      [
        ...bar(0x9aa3b4, [0, 0, 0], [0, 0.1, 0], 0.008),
        ...flat(0x3f4a68, [0, 0.068, 0.005], [0.043, 0.111, 0.005], [0, 0.154, 0.005], [-0.043, 0.111, 0.005]),
        ...flat(0xffc53d, [0, 0.074, 0.007], [0.037, 0.111, 0.007], [0, 0.148, 0.007], [-0.037, 0.111, 0.007]),
        ...put(
          kangaroo().map((part, i) => (i % 7 === 6 ? 0x3f4a68 : part)),
          [-0.002, 0.092, 0.009],
          [0.32, 0.3, 0.05],
        ),
      ],
      [0.33, 0, 0.17],
      1.1,
    ),
    ...trees(
      ["shrub", "bush", "gum"],
      [-0.42, 0.06, 0.13],
      [-0.03, 0.17, 0.11],
      [0.45, 0.06, 0.17],
      [-0.24, 0.35, 0.12],
      [0.22, 0.17, 0.1],
      [0.3, 0.38, 0.13],
      [-0.05, 0.36, 0.08],
    ),
  ];
};

// ---- Auckland

export const auckland = (): Mesh => {
  const skyTower = (): Mesh => [
    ...each(8, (i) => bar(0xd6deea, around(i, 8, 0.06, 0), around(i, 8, 0.02, 0.09), 0.014)),
    ...turned(
      0xeef2f8,
      12,
      [0.026, 0],
      [0.021, 0.09],
      [0.019, 0.44],
      [0.045, 0.475, 0x5f8fc0],
      [0.051, 0.484, 0x5f8fc0],
      [0.051, 0.497, WHITE],
      [0.047, 0.5, 0x8fc4e8],
      [0.047, 0.516, WHITE],
      [0.053, 0.52, 0x5f8fc0],
      [0.053, 0.53, WHITE],
      [0.036, 0.55],
      [0.024, 0.555],
      [0.023, 0.61, 0xd6deea],
      [0.03, 0.613, 0xd6deea],
      [0.03, 0.622, WHITE],
      [0.011, 0.63],
      [0.009, 0.72, 0xe8443a],
      [0.006, 0.722, WHITE],
      [0.004, 0.8],
      [0, 0.86],
    ),
  ];
  const villa = (roof: Colour): Mesh =>
    house(WHITE, roof, [0.12, 0.07, 0.1], { across: 3, up: 1, share: 0.5, rise: 0.55, door: 0x3f7fc0 });
  return [
    ...ground(0x7fd05c),
    ...strip(0x2fa6dc, 0.3, 0.34, TURN, 0.006),
    ...strip(0x86d2f2, 0.012, 0.29, TURN, 0.009),
    ...strip(0x86d2f2, 0.012, 0.44, TURN, 0.009),
    ...strip(0xdfe3ea, 0.05, 0.165),
    // One of the fifty volcanoes under the city, with terraces around its crater
    ...put(
      [
        ...rock(
          0x5fb24c,
          15,
          9,
          [0.27, 0],
          [0.215, 0.07, 0x74c659],
          [0.205, 0.075, 0x5fb24c],
          [0.15, 0.15, 0x74c659],
          [0.14, 0.155, 0x5fb24c],
          [0.095, 0.225, 0x4f9c42],
        ),
        ...put(turned(0x4a8f40, 12, [0.085, 0], [0, 0.0001]), [0, 0.228, 0]),
      ],
      [0.23, 0, -0.22],
      [1.0, 1, 0.8],
    ),
    ...put(skyTower(), [-0.11, 0, -0.1], 1.02),
    ...put(
      [
        ...put(
          building(0x7fb8dc, [0.1, 0.27, 0.09], { across: 3, up: 6, share: 0.66, colour: 0xd4eef8, top: WHITE }),
          [-0.3, 0, -0.17],
        ),
        ...put(
          building(0x3f6f9f, [0.09, 0.33, 0.09], { across: 3, up: 8, share: 0.62, colour: 0x9fd0ec, top: 0x7fa8cc }),
          [-0.2, 0, -0.25],
        ),
        ...put(building(0xf0e2c8, [0.1, 0.19, 0.09], { across: 3, up: 4, share: 0.55, top: WHITE }), [-0.38, 0, -0.06]),
        ...put(
          building(0xa9d6e0, [0.1, 0.23, 0.09], { across: 3, up: 5, share: 0.66, colour: 0xe6f6fa, top: WHITE }),
          [0.02, 0, -0.2],
        ),
        ...put(villa(0xe8543f), [-0.2, 0, 0.08]),
        ...put(villa(0x3f9a8a), [0.09, 0, 0.05]),
        ...put(villa(0xe8543f), [0.24, 0, 0.07]),
      ],
      [0, 0, 0],
      1,
      TURN,
    ),
    ...trees(["boat"], [-0.27, 0.23, 0.15]),
    ...trees(["boat"], [0.12, 0.37, 0.15]),
    ...trees(["blueBoat"], [-0.09, 0.36, 0.13]),
    ...trees(["blueBoat"], [0.26, 0.32, 0.1]),
    ...trees(
      ["redMaple", "palm", "oak"],
      [0.41, 0.06, 0.17],
      [-0.43, 0.06, 0.16],
      [0.03, 0.13, 0.12],
      [0.33, 0.17, 0.12],
    ),
  ];
};
