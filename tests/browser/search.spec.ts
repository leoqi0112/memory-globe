import type { Page } from "@playwright/test";
import { choose, expect, results, rowOf, searchField, searchFor, test, withDatabase } from "./fixtures";

const summary = "7 visited, 4 on the wishlist, all invented samples";

async function openAtlas(page: Page) {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
}

const found = (page: Page) => results(page).getByRole("button");
const cityName = (page: Page) => page.getByRole("region", { name: "Selected city" }).getByRole("heading", { level: 2 });

test("finds cities in the atlas and beyond it, by any of their names", async ({ page }) => {
  await openAtlas(page);
  await searchFor(page, "bombay");
  await expect(found(page)).toHaveText([/^Mumbai\s*India$/]);
  await expect(page.getByText("1 city found")).toBeAttached();

  await searchField(page).fill("Tok");
  await expect(found(page).nth(1)).toBeVisible();
  await expect(found(page).first()).toHaveAccessibleName("Tokyo Japan Wishlist Planned 2027");
  await expect(results(page).getByRole("heading")).toHaveText("Not in your atlas yet");

  await searchField(page).fill("münchen");
  await expect(found(page).first()).toHaveAccessibleName("Munich Germany");
  await searchField(page).fill("qqqq");
  await expect(page.getByRole("status").filter({ hasText: "Nothing found." })).toBeVisible();
});

test("fetches the list of places only once, and only when someone searches", async ({ page }) => {
  const fetched: string[] = [];
  page.on("request", (request) => {
    if (/places\..*json$/.test(request.url())) fetched.push(request.url());
  });
  await openAtlas(page);
  await choose(page, "Istanbul");
  await page.waitForLoadState("networkidle");
  expect(fetched).toEqual([]);
  for (const text of ["oslo", "lima"]) {
    await searchFor(page, text);
    await expect(found(page).first()).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(cityName(page)).toHaveText(text, { ignoreCase: true });
  }
  expect(fetched).toHaveLength(1);
});

test("adds a place to the atlas, still has it after a reload, and removes it again", async ({ page }) => {
  await openAtlas(page);
  await searchFor(page, "kyoto");
  await found(page).first().click();
  await expect(cityName(page)).toHaveText("Kyoto");
  await expect(page.getByText("35.01° N, 135.77° E")).toBeVisible();
  // Merely looking at it changes nothing.
  await expect(rowOf(page, "Kyoto")).toHaveCount(0);
  expect(await withDatabase(page)).toMatchObject({ cities: 0 });

  await page.getByRole("button", { name: "Add to atlas" }).click();
  await expect(page.getByRole("button", { name: "Remove from atlas" })).toBeFocused();
  await expect(rowOf(page, "Kyoto")).toHaveAttribute("aria-current", "true");
  expect(await withDatabase(page)).toMatchObject({ cities: 1 });

  await page.reload();
  await expect(page.getByText(summary)).toBeVisible();
  await searchFor(page, "kyoto");
  await expect(found(page)).toHaveCount(1);
  await expect(results(page).getByRole("heading")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Remove from atlas" }).click();
  await expect(page.getByRole("button", { name: "Add to atlas" })).toBeFocused();
  await expect(rowOf(page, "Kyoto")).toHaveCount(0);
  expect(await withDatabase(page)).toMatchObject({ cities: 0 });
});

test("does not take a place out again when someone clicks twice", async ({ page }) => {
  await openAtlas(page);
  await searchFor(page, "kyoto");
  await found(page).first().click();
  await page.getByRole("button", { name: "Add to atlas" }).click();
  // The second click hits the button that has just taken the place of the first.
  await expect(page.getByRole("button", { name: "Remove from atlas" })).toBeVisible();
  await page.mouse.down({ clickCount: 2 });
  await page.mouse.up({ clickCount: 2 });
  await page.waitForTimeout(300);
  await expect(rowOf(page, "Kyoto")).toHaveCount(1);
});

test("offers to remove neither the curated cities nor one that has something recorded", async ({ page }) => {
  await openAtlas(page);
  const kyoto = {
    ...{ id: "Q34600", name: "Kyoto", region: null, country: "Japan", countryCode: "JP", lat: 35.01, lng: 135.77 },
    ...{ source: "place-list", addedAt: "2026-01-02T03:04:05.000Z" },
  };
  const wish = { cityId: "Q34600", addedAt: "2026-01-02T03:04:05.000Z", origin: "user" };
  await withDatabase(page, { cities: [kyoto], wishes: [wish] });
  await page.reload();
  for (const name of ["Kyoto", "Mumbai"]) {
    await choose(page, name);
    await expect(page.getByRole("link", { name: "Google Maps" })).toBeVisible();
    await expect(page.getByRole("button", { name: /atlas$/ })).toHaveCount(0);
  }
});

test("can be searched from the keyboard alone", async ({ page, isMobile }) => {
  await openAtlas(page);
  await page.keyboard.press("Tab");
  await page.keyboard.type("ro");
  await expect(found(page).first()).toHaveAccessibleName("Rome Italy");
  await page.keyboard.press("ArrowDown");
  await expect(found(page).first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(found(page).nth(1)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect(searchField(page)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(cityName(page)).toHaveText("Rome");
  const card = page.getByRole("region", { name: "Selected city" });
  await expect(card).toBeFocused();
  // The line at its edge turns as pale as the text, which shows where the focus is.
  const colours = await card.evaluate((element) => [
    getComputedStyle(element).borderColor,
    getComputedStyle(element).color,
  ]);
  expect(colours[0]).toBe(colours[1]);

  // Escape first clears the search and only then closes the city. On a phone, the search has to go in between.
  await searchFor(page, "par");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  await expect(searchField(page)).toBeFocused();
  await expect(searchField(page)).toHaveValue("");
  if (isMobile) await page.keyboard.press("Escape");
  await expect(cityName(page)).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(cityName(page)).toHaveCount(0);
});

test("leaves the arrow keys to someone who is still composing a word", async ({ page }) => {
  await openAtlas(page);
  await searchField(page).click();
  const devtools = await page.context().newCDPSession(page);
  await devtools.send("Input.imeSetComposition", { text: "kyoto", selectionStart: 5, selectionEnd: 5 });
  await expect(found(page).first()).toHaveAccessibleName("Kyoto Japan");
  await page.keyboard.press("ArrowDown");
  await expect(searchField(page)).toBeFocused();
});

test("keeps the list in its place under the results on a wide screen", async ({ page, isMobile }) => {
  test.skip(isMobile, "on a phone the search covers everything");
  await openAtlas(page);
  const list = page.locator("[data-part=list]");
  const before = await list.boundingBox();
  // However few there are, the card does not become smaller.
  await searchFor(page, "reykjavik");
  await expect(found(page)).toHaveCount(1);
  await expect(list).toBeHidden();
  expect(await list.boundingBox()).toEqual(before);
  expect(await results(page).boundingBox()).toEqual(before);
  await page.getByRole("button", { name: "Clear the search" }).click();
  await expect(list).toBeVisible();
  await expect(searchField(page)).toBeFocused();
});

test("fills the screen of a phone with the search, and then gives it back", async ({ page, isMobile }) => {
  test.skip(!isMobile, "on a wide screen the search has its place beside the globe");
  await openAtlas(page);
  const title = page.getByRole("heading", { level: 1 });
  const small = await searchField(page).boundingBox();
  expect(small?.width).toBe(44);
  await searchField(page).tap();
  await expect(title).toBeHidden();
  await expect(page.getByText("Type the name of a city or a country.")).toBeVisible();
  expect((await searchField(page).boundingBox())?.width).toBeGreaterThan(250);
  const area = await results(page).boundingBox();
  expect((area?.y ?? 0) + (area?.height ?? 0)).toBeGreaterThanOrEqual(844);
  expect(area?.y).toBeLessThan(120);

  await searchField(page).fill("cairo");
  await page.getByRole("button", { name: "Cancel" }).tap();
  await expect(title).toBeVisible();
  await expect(rowOf(page, "Buenos Aires")).toBeFocused();
  expect(await searchField(page).boundingBox()).toEqual(small);
  await expect(searchField(page)).toHaveValue("");

  await searchField(page).tap();
  await searchField(page).fill("cairo");
  await found(page).first().tap();
  await expect(cityName(page)).toBeInViewport();
  await expect(results(page)).toHaveCount(0);
  await expect(searchField(page)).not.toBeFocused();
});

test.describe("when something goes wrong", () => {
  test.use({
    // Playwright takes a list of two for something else.
    expectedConsole: [
      /^warning: The (list of places could not be loaded|atlas could not be changed)|^error: Failed to load resource/,
    ],
  });

  test("still searches the atlas without the list of places, and can try to load it again", async ({
    page,
    isMobile,
  }) => {
    await openAtlas(page);
    await page.route(/places\..*json$/, (route) => route.fulfill({ status: 503, body: "" }));
    await searchFor(page, "to");
    await expect(page.getByText("The list of further places could not be loaded.")).toBeVisible();
    await expect(found(page).first()).toHaveAccessibleName(/^Tokyo/);
    await page.unrouteAll();
    // On a phone this has to work before anything has been typed.
    await searchField(page).fill(isMobile ? "" : "oslo");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByText("could not be loaded")).toHaveCount(0);
    await expect(searchField(page)).toBeFocused();
    await searchField(page).fill("oslo");
    await expect(found(page).first()).toHaveAccessibleName("Oslo Norway");
  });

  test("says when a place could not be saved, and leaves the atlas as it was", async ({ page }) => {
    await openAtlas(page);
    await searchFor(page, "kyoto");
    await found(page).first().click();
    await page.evaluate(() => {
      const { put } = IDBObjectStore.prototype;
      Object.assign(window, { allowSaving: () => Object.assign(IDBObjectStore.prototype, { put }) });
      IDBObjectStore.prototype.put = () => {
        throw new DOMException("The disk is full", "QuotaExceededError");
      };
    });
    await page.getByRole("button", { name: "Add to atlas" }).click();
    const alert = page.getByText("This change could not be saved. Reload the page and try again.");
    await expect(alert).toBeVisible();
    await expect(alert).toHaveRole("alert");
    await expect(rowOf(page, "Kyoto")).toHaveCount(0);

    await page.evaluate(() => (window as unknown as { allowSaving: () => void }).allowSaving());
    await page.getByRole("button", { name: "Add to atlas" }).click();
    await expect(rowOf(page, "Kyoto")).toHaveCount(1);
    await expect(alert).toHaveCount(0);
  });
});

test("filters the list by what has been recorded", async ({ page }) => {
  await openAtlas(page);
  const filter = (name: string) => page.getByRole("button", { name, exact: true });
  const rows = page.locator("[data-part=list]").getByRole("listitem");
  for (const [name, count] of [
    ["Visited", 7],
    ["Wishlist", 4],
    ["Planned", 4],
  ] as const) {
    await filter(name).click();
    await expect(rows).toHaveCount(count);
    await expect(page.locator("[aria-pressed=true]")).toHaveText(name);
  }
  await filter("Planned").click();
  await expect(rows).toHaveCount(12);
  await expect(page.locator("[aria-pressed=true]")).toHaveCount(0);
});

test("says so when a filter leaves nothing", async ({ page }) => {
  await openAtlas(page);
  const trip = (id: string) => ({
    ...{ id: `trip-sample-${id}`, name: id, status: "completed", start: "2024", end: null, notes: "", origin: "user" },
    ...{ createdAt: "2026-01-02T03:04:05.000Z", updatedAt: "2026-01-02T03:04:05.000Z" },
    stops: [{ id: `stop-${id}`, cityId: "Q90" }],
  });
  await withDatabase(page, { trips: ["london-to-cairo", "across-the-pacific"].map(trip) });
  await page.reload();
  await page.getByRole("button", { name: "Planned", exact: true }).click();
  await expect(page.getByText("No trip planned yet.")).toBeVisible();
});
