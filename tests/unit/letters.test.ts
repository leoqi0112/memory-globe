import { describe, expect, it } from "vitest";
import { longestWordIn } from "@/features/atlas/letters";

describe("the width of the longest word in a name", () => {
  it("is never less than what the font takes, and not much more", () => {
    // Measured in Chrome.
    for (const [name, width] of [
      ["Khammam", 5.9],
      ["Thiruvananthapuram", 11.26],
      ["Llanfairpwllgwyngyll", 11.47],
      ["Pindamonhangaba", 10.27],
      ["Sri Jayawardenepura Kotte", 9.41],
      ["Mönchengladbach", 9.59],
      ["Kahramanmaraş", 8.94],
    ] as const) {
      expect(longestWordIn(name), name).toBeGreaterThanOrEqual(width);
      expect(longestWordIn(name), name).toBeLessThan(1.25 * width);
    }
  });

  it("depends on neither accents nor the other words", () => {
    expect(longestWordIn("Sátoraljaújhely")).toBe(longestWordIn("Satoraljaujhely"));
    expect(longestWordIn("New York")).toBe(longestWordIn("York"));
    expect(longestWordIn("Stratford-upon-Avon")).toBe(longestWordIn("Stratford"));
  });
});
