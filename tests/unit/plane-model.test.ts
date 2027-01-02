import { describe, expect, it } from "vitest";
import { PARTS } from "@/features/globe/kit";
import { AIRLINER } from "@/features/globe/plane-model";
import { cross, dot, type Vector } from "@/features/globe/sphere";
import { OF_TRAVELS } from "./views";

const corners = Array.from({ length: AIRLINER.length / PARTS }, (_, i) => {
  const [x = 0, y = 0, z = 0, across = 0, up = 0, ahead = 0, colour = -1] = AIRLINER.slice(i * PARTS, (i + 1) * PARTS);
  return { at: [x, y, z] as Vector, facing: [across, up, ahead] as Vector, colour };
});
type Corner = (typeof corners)[0];
const triangles = Array.from(
  { length: corners.length / 3 },
  (_, i) => corners.slice(3 * i, 3 * i + 3) as [Corner, Corner, Corner],
);
const minus = (a: Vector, b: Vector) => a.map((part, i) => part - (b[i] as number)) as Vector;
const reach = (axis: 0 | 1 | 2) => {
  const places = corners.map(({ at }) => at[axis]);
  return [Math.min(...places), Math.max(...places)] as const;
};

describe("the plane", () => {
  it("is smooth, and yet simple enough for a phone", () => {
    expect(triangles.length).toBeGreaterThan(1000);
    expect(triangles.length).toBeLessThan(4000);
    for (const { at, facing, colour } of corners) {
      expect(at.every(Number.isFinite)).toBe(true);
      expect(Math.hypot(...facing)).toBeCloseTo(1);
      expect(Number.isInteger(colour) && colour >= 0 && colour <= 0xffffff).toBe(true);
    }
  });

  it("is one long from its nose to its tail, about as wide, and the same on both sides", () => {
    expect(reach(2)).toEqual([-0.5, expect.closeTo(0.5, 1)]);
    const [left, right] = reach(0);
    expect(right - left).toBeGreaterThan(0.9);
    expect(right - left).toBeLessThan(1.1);
    expect(left).toBeCloseTo(-right);
    const [belly, fin] = reach(1);
    expect(belly).toBeGreaterThan(-0.13);
    expect(fin).toBeGreaterThan(0.18);
    expect(fin).toBeLessThan(0.25);
  });

  it("faces outwards all over, or the light would come from the wrong side", () => {
    const wrong = triangles.filter(([a, b, c]) => {
      const way = cross(minus(b.at, a.at), minus(c.at, a.at));
      const facing = [0, 1, 2].map((i) => [a, b, c].reduce((sum, corner) => sum + (corner.facing[i] as number), 0));
      // Where the tips of its wings run out, some have no size.
      return Math.hypot(...way) > 1e-9 && dot(way, facing as Vector) <= 0;
    });
    expect(wrong).toEqual([]);
  });

  it("is white with a little aqua, but never in the very colour of its route", () => {
    const colours = corners.map(({ colour }) => colour);
    expect(colours.filter((colour) => colour === 0xffffff).length).toBeGreaterThan(0.25 * colours.length);
    expect(colours.filter((colour) => OF_TRAVELS.includes(colour))).toEqual([]);
  });
});
