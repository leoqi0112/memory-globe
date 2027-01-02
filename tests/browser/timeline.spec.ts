import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { card, expect, openByName, openView, plate, rowOf, stopClock, test } from "./fixtures";
import { look } from "./look";
import { distance, dots, expectRest, LINE, openAtlas, skipWithoutGraphics } from "./on-globe";

const rows = (page: Page) => page.locator("[data-part=list]").getByRole("listitem").getByRole("button");
/** The large number beside the globe. For screen readers it is a message of its own. */
const numeral = (page: Page) => page.locator("main > p[aria-hidden]");
const pressed = (page: Page) => rows(page).and(page.locator("[aria-pressed=true]"));
const button = (page: Page, name: string) =>
  page.locator("[data-part=list]").getByRole("button", { name, exact: true });

async function openTimeline(page: Page) {
  await openAtlas(page);
  await openView(page, "Timeline");
}

test("lists the years in which someone travelled, and says which cities have no date", async ({ page }) => {
  await openTimeline(page);
  await expect(rows(page)).toHaveText([
    /^2018\s*New York$/,
    /^2022\s*Cape Town$/,
    /^2023\s*New York$/,
    /^2024\s*London to Cairo\s*New York, London, Paris, Istanbul, Cairo$/,
  ]);
  await expect(page.getByText("Sydney is missing here, because no date is recorded.")).toBeVisible();
  // What lies ahead is not part of it.
  await expect
    .poll(async () => {
      const { wishes, dashes, dots: found } = await look(page);
      return { wishes, dashes, dots: found.length };
    })
    .toEqual({ wishes: [], dashes: [], dots: 6 });
  expect((await look(page)).lines.length).toBeGreaterThan(LINE);
});

test("shows a single year on the globe, and everything again afterwards", async ({ page }) => {
  await openTimeline(page);
  await rowOf(page, "2018").click();
  await expect(numeral(page)).toHaveText("2018");
  await expect(pressed(page)).toHaveText([/^2018/]);
  await expect(page.getByRole("status").filter({ hasText: /^2018$/ })).toHaveCount(1);
  // Only New York, and no trip.
  await expect.poll(async () => (await dots(page)).length).toBe(1);
  expect((await look(page)).lines.length).toBe(0);

  await rowOf(page, "2024").click();
  await expect(numeral(page)).toHaveText("2024");
  // The dot of Cape Town, two years earlier, is a small one.
  await expect.poll(async () => (await look(page)).lines.length).toBeGreaterThan(LINE);
  await expect.poll(async () => (await dots(page)).length).toBeGreaterThanOrEqual(5);

  await rowOf(page, "2024").click();
  await expect(numeral(page)).toHaveCount(0);
  await expect(pressed(page)).toHaveCount(0);
  await expect(rowOf(page, "2024")).toBeFocused();
});

test("puts every name where there is room for it, wherever it was before", async ({ page }) => {
  await openAtlas(page);
  await openView(page, "Trips");
  await rowOf(page, "Across the Pacific").click();
  await expect(plate(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await openView(page, "Timeline");
  // From there, New York lies at the right edge of the globe, and on a phone at that of the window too.
  const names = async () => (await dots(page)).toSorted((a, b) => a.x - b.x).map(({ x, name }) => name && name.x - x);
  await expect.poll(async () => (await names()).length).toBe(2);
  await rowOf(page, "2024").click();
  // Now it lies at the left edge. Beside it there can already be the name of London, but not on its left.
  await expect.poll(async () => (await names()).length).toBeGreaterThanOrEqual(5);
  await expect.poll(async () => (await names())[0]).toBeGreaterThanOrEqual(0);
});

test("replays the years one after another, and can be paused", async ({ page }) => {
  await page.clock.install();
  await openTimeline(page);
  await stopClock(page);
  /** For whoever prefers less movement, each year stays for two and a half seconds. */
  const later = () => page.clock.fastForward(2600);
  await button(page, "Replay all years").click();
  await expect(numeral(page)).toHaveText("2018");
  await later();
  await expect(numeral(page)).toHaveText("2022");
  await expect(pressed(page)).toHaveText([/^2022/]);
  // It is the same button, so it can be pressed again at once.
  await expect(button(page, "Pause")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, "Continue")).toBeFocused();
  await later();
  await later();
  await expect(numeral(page)).toHaveText("2022");
  await page.keyboard.press("Enter");
  await expect(button(page, "Pause")).toBeFocused();
  await later();
  await expect(numeral(page)).toHaveText("2023");
  await later();
  await expect(numeral(page)).toHaveText("2024");
  await later();
  await expect(numeral(page)).toHaveCount(0);
  await expect(button(page, "Replay all years")).toBeFocused();
});

test("waits while someone looks at a city, and then goes on from the same year", async ({ page }) => {
  await page.clock.install();
  await openTimeline(page);
  await stopClock(page);
  await button(page, "Replay all years").click();
  await expect(numeral(page)).toHaveText("2018");
  await openByName(page, "Paris");
  await expect(numeral(page)).toHaveCount(0);
  await page.clock.fastForward(10_000);
  await page.keyboard.press("Escape");
  await expect(card(page)).toHaveCount(0);
  await expect(numeral(page)).toHaveText("2018");
  await button(page, "Continue").click();
  await page.clock.fastForward(2600);
  await expect(numeral(page)).toHaveText("2022");

  await page.keyboard.press("Escape");
  await expect(numeral(page)).toHaveCount(0);
  await expect(button(page, "Replay all years")).toBeVisible();
  // Nothing goes on in the background.
  await page.clock.fastForward(10_000);
  await expect(numeral(page)).toHaveCount(0);
});

test("leaves a year in which nothing is left", async ({ page }) => {
  await openTimeline(page);
  await rowOf(page, "2022").click();
  await expect(numeral(page)).toHaveText("2022");
  await openByName(page, "Cape Town");
  for (const name of ["Edit", "Delete visit", "Close"])
    await card(page).getByRole("button", { name, exact: true }).click();
  await expect(rows(page).filter({ hasText: "2023" })).toBeVisible();
  await expect(rows(page).filter({ hasText: "2022" })).toHaveCount(0);
  await expect(numeral(page)).toHaveCount(0);
});

test("ends the replay when someone goes to another part of the list", async ({ page }) => {
  await openTimeline(page);
  await rowOf(page, "2022").click();
  await expect(numeral(page)).toHaveText("2022");
  await openView(page, "Trips");
  await expect(numeral(page)).toHaveCount(0);
  await openView(page, "Timeline");
  await expect(pressed(page)).toHaveCount(0);
  await expect(numeral(page)).toHaveCount(0);
});

test("opens a trip by its line in the year when it was made", async ({ page, hasTouch }) => {
  await openTimeline(page);
  await rowOf(page, "2024").click();
  await expect.poll(async () => (await look(page)).planes.length).toBe(1);
  const [plane = { x: 0, y: 0 }] = (await look(page)).planes;
  await (hasTouch ? page.touchscreen.tap(plane.x, plane.y) : page.mouse.click(plane.x, plane.y));
  await expect(plate(page).getByRole("heading", { level: 2 })).toHaveText("London to Cairo");
  await page.keyboard.press("Escape");
  await expect(numeral(page)).toHaveText("2024");
});

test("works from the keyboard alone", async ({ page }) => {
  await openTimeline(page);
  await button(page, "Replay all years").focus();
  await page.keyboard.press("Tab");
  // All years are one stop, and the arrow keys lead from one to the next.
  await expect(rowOf(page, "2018")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(rowOf(page, "2022")).toBeFocused();
  await page.keyboard.press("End");
  await expect(rowOf(page, "2024")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(numeral(page)).toHaveText("2024");
  await page.keyboard.press("Escape");
  await expect(numeral(page)).toHaveCount(0);
  await expect(rowOf(page, "2024")).toBeFocused();
});

test("begins empty, and says how it begins", async ({ page }) => {
  await openAtlas(page);
  await page.getByRole("button", { name: "Remove the samples" }).click();
  await openView(page, "Timeline");
  const text = "The timeline begins with the first visit or completed trip that has a date.";
  await expect(page.getByText(text)).toBeVisible();
  await expect(rows(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Replay all years" })).toHaveCount(0);
  await openView(page, "Trips");
  await expect(page.getByText(/^No trips yet\./)).toBeVisible();
});

test("has no accessibility violations", async ({ page }) => {
  const violations = async () => (await new AxeBuilder({ page }).analyze()).violations;
  await openTimeline(page);
  expect(await violations()).toEqual([]);
  await rowOf(page, "2024").click();
  await expect(numeral(page)).toHaveCSS("opacity", "1");
  expect(await violations()).toEqual([]);
});

test.describe("with movement", () => {
  test.use({ reducedMotion: "no-preference" });
  test.beforeEach(({ page }) => skipWithoutGraphics(page));

  test("lets a plane draw the trips of a year", async ({ page }) => {
    await openTimeline(page);
    await rowOf(page, "2018").click();
    await expectRest(page);
    expect((await look(page)).lines.length).toBe(0);
    await rowOf(page, "2024").click();
    /** How much there is of the line, and how much of that is close to Cairo, where it ends. */
    const drawn = async () => {
      const { dots: found, lines } = await look(page);
      const [cairo = { x: 0, y: 0 }] = found.toSorted((a, b) => b.y - a.y);
      return { line: lines.length, end: lines.filter((point) => distance(point, cairo) < 25).length };
    };
    let first = await drawn();
    const begins = async () => {
      first = await drawn();
      return first.line;
    };
    await expect.poll(begins, { intervals: [10] }).toBeGreaterThan(0);
    await expectRest(page);
    expect(first.end).toBe(0);
    expect((await drawn()).end).toBeGreaterThan(5);
  });
});
