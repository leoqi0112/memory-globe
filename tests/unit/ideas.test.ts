import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import { DOSSIERS } from "@/data/dossiers";
import { IDEAS, IDEAS_ANYWHERE, type Idea } from "@/data/ideas";
import { Activity, INTERESTS, TIMES } from "@/domain/plan";

const count = (ideas: Idea[], time: string) => ideas.filter((idea) => idea.time === time).length;

function checkEach(ideas: Idea[]) {
  expect(new Set(ideas.map(({ name }) => name)).size).toBe(ideas.length);
  for (const { interests, name, ...activity } of ideas) {
    expect(Activity.safeParse(activity).success).toBe(true);
    expect(activity.text).toMatch(/^.{20,110}[.]$/);
    // Two of them make the title of a day.
    expect(name).toMatch(/^.{3,31}([^.]|Co\.)$/);
    expect(interests.length).toBeGreaterThan(0);
    expect(new Set(interests).size).toBe(interests.length);
  }
}

describe("the ideas for a sample plan", () => {
  it("exist for the curated cities and no others", () => {
    expect([...IDEAS.keys()].toSorted()).toEqual(CURATED_CITIES.map(({ id }) => id).toSorted());
  });

  it.each(CURATED_CITIES)("lead to the same places and restaurants as the dossier in $name", ({ id }) => {
    const { sights, meals } = IDEAS.get(id) ?? expect.fail("no ideas");
    const { places, restaurants } = DOSSIERS.get(id) ?? expect.fail("no dossier");
    const pairs = [...sights.map((idea, i) => [idea, places[i]]), ...meals.map((idea, i) => [idea, restaurants[i]])];
    expect([sights.length, meals.length]).toEqual([places.length, restaurants.length]);
    for (const [idea, highlight] of pairs) expect((idea as Idea).place).toContain((highlight as { name: string }).name);
  });

  it.each(CURATED_CITIES)("suit everyone at every time of the day in $name", ({ id }) => {
    const { sights, meals, others } = IDEAS.get(id) ?? expect.fail("no ideas");
    const all = [...sights, ...others, ...meals];
    checkEach(all);
    expect(new Set(all.flatMap(({ interests }) => interests))).toEqual(new Set(INTERESTS));
    // Enough for three full days, with something to eat on the first evening.
    for (const time of TIMES) expect(count(all, time)).toBeGreaterThanOrEqual(3);
    expect(all.some(({ time, interests }) => time === "evening" && interests.includes("food"))).toBe(true);
  });

  it("are there for a city that nobody has described, too", () => {
    checkEach(IDEAS_ANYWHERE);
    for (const time of TIMES) expect(count(IDEAS_ANYWHERE, time)).toBeGreaterThanOrEqual(5);
    expect(new Set(IDEAS_ANYWHERE.flatMap(({ interests }) => interests))).toEqual(new Set(INTERESTS));
  });
});
