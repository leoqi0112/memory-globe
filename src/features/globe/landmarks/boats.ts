import { type Colour, flat, type Mesh, sheet, turned } from "../kit";
import { FOAM, stroke } from "../nature";
import type { Vector } from "../sphere";

const sail = (colour: Colour, stripe: Colour): Mesh => [
  ...sheet(colour, [0.05, 0.3, 0], [0.54, 0.36, 0], [0.05, 1.18, 0]),
  ...sheet(stripe, [0.05, 0.3, 0.01], [0.54, 0.36, 0.01], [0.42, 0.56, 0.01], [0.05, 0.52, 0.01]),
  ...sheet(colour, [-0.04, 1.02, 0], [-0.42, 0.32, 0], [-0.04, 0.32, 0]),
];

/** A hull that is pointed at both ends, and its deck. */
const hull = (colour: Colour, edge: Colour): Mesh => {
  const outline: [x: number, z: number][] = [
    [-0.48, 0],
    [-0.336, 0.17],
    [0.216, 0.17],
    [0.48, 0],
    [0.216, -0.17],
    [-0.336, -0.17],
  ];
  const at = ([x, z]: [number, number], size: number, y: number): Vector => [x * size, y, z * size];
  return [
    ...outline.flatMap((point, i) => {
      const next = outline[(i + 1) % outline.length] as [number, number];
      return [
        ...flat(colour, at(point, 0.8, 0), at(next, 0.8, 0), at(next, 0.95, 0.144), at(point, 0.95, 0.144)),
        ...flat(edge, at(point, 0.95, 0.144), at(next, 0.95, 0.144), at(next, 1, 0.2), at(point, 1, 0.2)),
      ];
    }),
    ...flat(0xd9b98a, ...outline.map((point) => at(point, 1, 0.2))),
  ];
};

const sailingBoat = (body: Colour, stripe: Colour): Mesh => [
  ...hull(body, 0xffffff),
  ...turned(0x9b6b43, 4, [0.02, 0.18], [0.015, 1.24]),
  ...sail(0xffffff, stripe),
  // What it leaves behind on the water.
  ...stroke(FOAM, -0.75, 0.55, 0.035, (x) => 0.22 + 0.05 * x),
  ...stroke(FOAM, -1.05, -0.5, 0.03, (x) => 0.02 + 0.1 * x),
];

/** The boats in the harbours of the cities. There are none on the globe itself. */
export const BOATS = {
  boat: sailingBoat(0xef5b48, 0xffc53d),
  blueBoat: sailingBoat(0x3677d8, 0xfb8c4a),
};
