import { describe, expect, it } from "vitest";
import { ball, bright, flat, LIGHT, PARTS, shared, sheet } from "@/features/globe/kit";
import { NATURE } from "@/features/globe/nature";
import { CUBE, noiseCube } from "@/features/globe/noise";
import { dot, type Vector } from "@/features/globe/sphere";

const SQUARE: Vector[] = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
];
const facingOf = (mesh: number[], corner: number) => mesh.slice(PARTS * corner + 3, PARTS * corner + 6) as Vector;

describe("the pieces that everything on the globe is made of", () => {
  it("face the side from which their corners run counterclockwise", () => {
    const square = flat(0xffffff, ...SQUARE);
    expect(square).toHaveLength(6 * PARTS);
    expect(facingOf(square, 0)).toEqual([0, 0, 1]);
    expect(facingOf(flat(0xffffff, ...SQUARE.toReversed()), 0)).toEqual([0, 0, -1]);
    // One corner more than needed makes no difference, nor do two in the same place.
    expect(facingOf(flat(0xffffff, SQUARE[0] as Vector, ...SQUARE), 0)).toEqual([0, 0, 1]);
  });

  it("have two sides if they are thin, and neither shows through the other", () => {
    const sail = sheet(0xffffff, ...SQUARE);
    const [front, back] = [sail.slice(0, 6 * PARTS), sail.slice(6 * PARTS)];
    expect(dot(facingOf(front, 0), facingOf(back, 0))).toBeCloseTo(-1);
    expect(front[2]).toBeGreaterThan(0.001);
    expect(back[2]).toBeLessThan(-0.001);
  });

  it("can be in full light, whichever way they lie", () => {
    expect(Math.hypot(...LIGHT)).toBeCloseTo(1);
    for (const corners of [SQUARE, SQUARE.toReversed()])
      expect(facingOf(bright(0xffffff, ...corners), 2)).toEqual(LIGHT);
  });

  it("are sent to the graphics card with every corner only once, and nothing gets lost", () => {
    let [kept, given] = [0, 0];
    for (const mesh of [ball(0xff0000, 8), ...Object.values(NATURE)]) {
      const { corners, order } = shared(mesh);
      const again = [...order].flatMap((corner) => [...corners.slice(PARTS * corner, PARTS * (corner + 1))]);
      expect(again).toEqual([...new Float32Array(mesh)].map((part) => part + 0));
      [kept, given] = [kept + corners.length, given + mesh.length];
      const all = Array.from({ length: corners.length / PARTS }, (_, i) =>
        corners.slice(PARTS * i, PARTS * (i + 1)).join(),
      );
      expect(new Set(all).size).toBe(all.length);
    }
    expect(kept).toBeLessThan(0.75 * given);
  });
});

describe("the irregular patterns on land and at sea", () => {
  const noise = noiseCube();
  const at = (x: number, y: number, z: number, layer: number) =>
    noise[4 * ((((z + CUBE) % CUBE) * CUBE + ((y + CUBE) % CUBE)) * CUBE + ((x + CUBE) % CUBE)) + layer] as number;

  it("use all shades from dark to light", () => {
    expect(noise).toHaveLength(4 * CUBE ** 3);
    for (const layer of [0, 1, 2, 3]) {
      const shades = Array.from({ length: CUBE ** 3 }, (_, i) => noise[4 * i + layer] as number);
      const mean = shades.reduce((sum, shade) => sum + shade) / shades.length;
      expect(shades.reduce((a, b) => Math.min(a, b))).toBeLessThan(40);
      expect(shades.reduce((a, b) => Math.max(a, b))).toBeGreaterThan(215);
      expect(mean).toBeGreaterThan(40);
      expect(mean).toBeLessThan(215);
    }
  });

  it("have no seams where one cube of them meets the next", () => {
    for (const layer of [0, 1, 2, 3]) {
      /** How much the shade changes from this step to the next, on average over the whole side of the cube. */
      const changeAt = (step: number) => {
        let sum = 0;
        for (let a = 0; a < CUBE; a++)
          for (let b = 0; b < CUBE; b++)
            sum +=
              Math.abs(at(step, a, b, layer) - at(step + 1, a, b, layer)) +
              Math.abs(at(a, step, b, layer) - at(a, step + 1, b, layer)) +
              Math.abs(at(a, b, step, layer) - at(a, b, step + 1, layer));
        return sum / 3 / CUBE ** 2;
      };
      const inside = Array.from({ length: CUBE - 1 }, (_, i) => changeAt(i));
      expect(changeAt(CUBE - 1), `layer ${layer}`).toBeLessThan(1.3 * Math.max(...inside));
    }
  });
});
