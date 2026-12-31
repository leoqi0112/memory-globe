import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { card, choose, expect, openView, rowOf, stopClock, test, withDatabase } from "./fixtures";
import { dots, middleOfFreeSpace, openAtlas } from "./on-globe";

const score = (page: Page) => page.locator("header").first();
const points = (page: Page) => score(page).getByText(/ XP$/);
const visited = (page: Page) => card(page).getByRole("button", { name: "Visited" });
/** What someone has just earned. For screen readers it has to be there before there is anything to say. */
const news = (page: Page) => page.locator("main > div[role=status]");
const badge = (page: Page, name: string) => page.getByRole("listitem").filter({ hasText: name });

const aVisit = (cityId: string) => ({
  ...{ id: `visit-${cityId}`, cityId, stopId: null, start: null, end: null, rating: null, note: "", origin: "user" },
  ...{ createdAt: "2026-01-02T03:04:05.000Z", updatedAt: "2026-01-02T03:04:05.000Z" },
});

test("shows the level and the points that someone has earned", async ({ page }) => {
  await openAtlas(page);
  await expect(score(page)).toContainText("Level 6, Navigator");
  await expect(points(page)).toHaveText("2,300 XP");
  await expect(page.getByRole("progressbar", { name: "Way to the next level" })).toHaveAttribute(
    "aria-valuetext",
    "300 of 700 XP",
  );
});

test("lists all badges, and says what is missing for the next star", async ({ page }) => {
  await openAtlas(page);
  await openView(page, "Badges");
  await expect(page.getByRole("listitem")).toHaveCount(12);
  await expect(badge(page, "City Hopper")).toHaveText(/1 of 3 stars\s*7 of 10 cities visited/);
  await expect(badge(page, "Time Traveller")).toHaveText(/1 of 3 stars\s*4 of 5 years of travel/);
  // All cities stay on the globe, and lead from there to what is recorded about them.
  await expect.poll(async () => (await dots(page)).length).toBe(6);

  // Nothing on this page can be pressed, but the keyboard has to be able to scroll it.
  const last = badge(page, "Trip Planner");
  await expect(last).not.toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Badges" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("group", { name: "Badges" })).toBeFocused();
  await page.keyboard.press("End");
  await expect(last).toBeInViewport({ ratio: 1 });
});

test("says what a visit brings, before and after", async ({ page, isMobile }) => {
  await page.clock.install();
  await openAtlas(page);
  await choose(page, "Mumbai");
  await stopClock(page);
  await expect(visited(page)).toHaveAccessibleName("Visited +150 XP");
  await expect(news(page)).toBeEmpty();
  await visited(page).click();
  await expect(points(page)).toHaveText("2,450 XP");
  await expect(visited(page)).toHaveAccessibleName("Visited");
  await page.clock.fastForward(1000);
  await expect(news(page)).toContainText(/\+150 XP\s*Mumbai.*New country: India/);

  // It lies in front of the globe, but does not keep anyone from using it, and on a phone it leaves most of it free.
  const { x, y, width, height } = (await news(page).locator("div").boundingBox()) as DOMRect;
  const inFront = () =>
    page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName, [x + 20, y + height / 2] as const);
  expect(await inFront()).toBe("CANVAS");
  if (isMobile) expect(height).toBeLessThan(60);
  expect(Math.abs(x + width / 2 - (await middleOfFreeSpace(page)).x)).toBeLessThan(1);
  await page.clock.fastForward(6000);
  await expect(news(page)).toBeEmpty();

  // Whoever takes it back loses the points as well, and nobody makes a fuss about it.
  await visited(page).click();
  await expect(points(page)).toHaveText("2,300 XP");
  await page.clock.fastForward(1000);
  await expect(news(page)).toBeEmpty();
});

test("celebrates a new level, and everything that has led to it", async ({ page }) => {
  await openAtlas(page);
  await withDatabase(page, { visits: ["Q1490", "Q1489"].map(aVisit) });
  await openAtlas(page);
  await expect(points(page)).toHaveText("2,600 XP");
  // What was there already is no news.
  await page.waitForTimeout(1000);
  await expect(news(page)).toBeEmpty();
  await choose(page, "Buenos Aires");
  await visited(page).click();
  await expect(news(page)).toContainText(/Level 7!\s*Adventurer\s*\+450 XP/);
  await expect(news(page).getByRole("listitem")).toHaveText([
    ...[/^Buenos Aires/, /^New country: Argentina/, /^New continent: South America/],
    ...[/^Badge: City Hopper/, /^Badge: Border Crosser/, /^and 2 more$/],
  ]);
  await expect(score(page)).toContainText("Level 7, Adventurer");
  // Not for whoever prefers less movement.
  await expect(page.locator(".confetti").first()).toBeHidden();
});

test("begins at the first level, without points", async ({ page }) => {
  await openAtlas(page);
  await page.getByRole("button", { name: "Remove the samples" }).click();
  await expect(score(page)).toContainText("Level 1, Newcomer");
  await expect(points(page)).toHaveText("0 XP");
  await openView(page, "Badges");
  await expect(badge(page, "City Hopper")).toHaveText(/0 of 3 stars\s*0 of 3 cities visited/);
});

test("has no accessibility violations", async ({ page }) => {
  const violations = async () => (await new AxeBuilder({ page }).analyze()).violations;
  await openAtlas(page);
  await openView(page, "Badges");
  expect(await violations()).toEqual([]);
  await openView(page, "Cities");
  await rowOf(page, "Mumbai").click();
  expect(await violations()).toEqual([]);
  await visited(page).click();
  await expect(news(page)).toContainText("+150 XP");
  expect(await violations()).toEqual([]);
});

test.describe("with movement", () => {
  test.use({ reducedMotion: "no-preference" });

  test("throws confetti between the globe and the windows", async ({ page }) => {
    await openAtlas(page);
    await choose(page, "Mumbai");
    await visited(page).click();
    const pieces = page.locator(".confetti");
    await expect(pieces).toHaveCount(30);
    await expect(pieces.first()).toBeVisible();
    // It never covers a text, and it is gone together with the message.
    const depth = await pieces.first().evaluate((piece) => getComputedStyle(piece.parentElement as Element).zIndex);
    expect(Number(depth)).toBeLessThan(0);
    await expect(pieces).toHaveCount(0, { timeout: 10_000 });
  });
});
