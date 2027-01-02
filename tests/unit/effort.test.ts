import { describe, expect, it } from "vitest";
import { type Effort, learn, newEffort, shareInMotion } from "@/features/globe/effort";

/** What the app thinks of a chip after seeing it draw these pictures, each with this share of its dots. */
function seeing(times: number[], effort = newEffort(false), share = 1): Effort {
  for (const time of times) learn(effort, time * share, share);
  return effort;
}
const often = (time: number, pictures = 7) => Array.from({ length: pictures }, () => time);

describe("how much work the Earth may be for a device", () => {
  it("counts a chip as slow when its pictures take too long, but not before it has seen a few", () => {
    expect(seeing(often(60, 6)).isSlow).toBe(false);
    expect(seeing(often(60)).isSlow).toBe(true);
    expect(seeing(often(22, 100)).isSlow).toBe(false);
  });

  it("does not mind a few pictures that were late", () => {
    expect(seeing([4, 300, 5, 4, 500, 4, 90, 5, 4, 5]).isSlow).toBe(false);
    expect(seeing([60, 3, 62, 61, 2, 64, 60]).isSlow).toBe(true);
  });

  it("is not in two minds about a chip that is neither fast nor slow", () => {
    expect(seeing(often(25)).isSlow).toBe(false);
    expect(seeing(often(25), seeing(often(60))).isSlow).toBe(true);
  });

  it("notices when a chip has become faster, also from pictures with fewer dots", () => {
    expect(seeing(often(5), seeing(often(60)), 0.25).isSlow).toBe(false);
    expect(seeing(often(60), seeing(often(60)), 0.25).isSlow).toBe(true);
  });

  it("knows from the start that a computer without graphics hardware is slow", () => {
    expect(shareInMotion(newEffort(true), 0.25)).toBe(0.25);
    expect(shareInMotion(newEffort(false), 0.25)).toBe(1);
  });

  it("gives the moving Earth as many dots as there is time for", () => {
    const share = (time: number, least = 0.05) => shareInMotion(seeing(often(time)), least);
    expect(share(25)).toBe(1);
    expect(share(64)).toBeCloseTo(0.25);
    expect(share(160)).toBeCloseTo(0.1);
    // Fewer than these would be too few, however slow it is.
    expect(share(4000)).toBe(0.05);
    // A page that was made very small has fewer dots than that to begin with.
    expect(share(4000, 2.3)).toBe(1);
  });

  it("settles on what a chip can do, even if a part of its work does not depend on the dots", () => {
    for (const [fixed, rest] of [
      [1, 30],
      [5, 60],
      [3, 200],
    ] as const) {
      const effort = seeing(often(fixed + rest));
      let share = 1;
      for (let picture = 0; picture < 100; picture++) {
        share = shareInMotion(effort, 0.01);
        learn(effort, fixed + rest * share, share);
      }
      expect(fixed + rest * share).toBeGreaterThan(15);
      expect(fixed + rest * share).toBeLessThan(17);
      expect(effort.isSlow).toBe(true);
    }
  });

  it("finds back to all dots when it was wrong about a chip", () => {
    // Until the page hears of it, each picture takes a moment, however few dots it has. That looks slow at first.
    const effort = seeing(often(60));
    let pictures = 0;
    while (effort.isSlow && pictures < 200) {
      const share = shareInMotion(effort, 0.0625);
      learn(effort, 8 + 5 * share, share);
      pictures++;
    }
    expect(pictures).toBeLessThan(40);
  });
});
