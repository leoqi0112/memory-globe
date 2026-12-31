import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import {
  card,
  choose,
  expect,
  openByName,
  openView,
  plate,
  results,
  rowOf,
  rowsOf,
  searchField,
  stored,
  test,
  withDatabase,
} from "./fixtures";
import { look, type Point } from "./look";
import {
  canvasOf,
  countDrawings,
  distance,
  dots,
  expectDotInPlace,
  expectRest,
  LINE,
  middleOfFreeSpace,
  openAtlas,
  skipWithoutGraphics,
} from "./on-globe";

const heading = (page: Page) => plate(page).getByRole("heading", { level: 2 });
const button = (page: Page, name: string) => plate(page).getByRole("button", { name, exact: true });
const stops = (page: Page) => plate(page).getByRole("listitem");
const status = (page: Page, name: "Planned" | "Completed") =>
  plate(page).getByRole("group", { name: "Status" }).getByText(name, { exact: true });
const from = (page: Page, name: string) => plate(page).getByRole("group", { name: "From" }).getByLabel(name);

async function openTrip(page: Page, name: string) {
  await openView(page, "Trips");
  await rowOf(page, name).click();
  await expect(heading(page)).toHaveText(name);
}

async function startTrip(page: Page) {
  await openView(page, "Trips");
  await page.getByRole("button", { name: "New trip" }).click();
  await expect(heading(page)).toHaveText("New trip");
}

/** Adds a city to the trip that is being put together. The list of places has to arrive first. */
async function add(page: Page, name: string) {
  const count = await stops(page).count();
  await button(page, "find it by name").click();
  await expect(searchField(page)).toBeFocused();
  await page.keyboard.type(name);
  await results(page).getByRole("button", { name }).first().waitFor();
  await page.keyboard.press("Enter");
  await expect(stops(page)).toHaveCount(count + 1);
  await expect(stops(page).last()).toContainText(name);
}

/** What the list says. An open city or trip hides it on a phone. */
const expectRow = (page: Page, name: string) =>
  expect(page.locator("[data-part=list]").getByRole("button", { name, exact: true, includeHidden: true })).toHaveCount(
    1,
  );

/** Closes whatever is open on a phone, where it covers the list. */
async function backToList(page: Page) {
  const close = page.getByRole("button", { name: "Close" });
  if (await close.isVisible()) await close.click();
}

const click = (page: Page, { x, y }: Point, hasTouch: boolean) =>
  hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);

const aTrip = (change: Record<string, unknown> = {}) => ({
  ...{ id: "trip-mine", name: "Mine", status: "planned", start: null, end: null, notes: "", origin: "user", stops: [] },
  ...{ createdAt: "2026-01-02T03:04:05.000Z", updatedAt: "2026-01-02T03:04:05.000Z" },
  ...change,
});
const stopsAt = (cities: string[]) => cities.map((cityId, i) => ({ id: `stop-mine-${i}`, cityId }));

test("lists the trips, those to come first, and tells about each", async ({ page }) => {
  await openAtlas(page);
  await openView(page, "Trips");
  await expect(page.locator("[data-part=list]").getByRole("listitem").getByRole("button")).toHaveText([
    /^Across the Pacific\s*Planned 2027\s*Seoul, Tokyo, Mexico City, Buenos Aires$/,
    /^London to Cairo\s*Completed 2024\s*London, Paris, Istanbul, Cairo$/,
  ]);

  await rowOf(page, "London to Cairo").click();
  await expect(heading(page)).toHaveText("London to Cairo");
  await expect(plate(page).getByText(/^Completed, 4\s–\s21 October 2024$/)).toBeVisible();
  await expect(stops(page)).toHaveText([
    /London\s*4\s–\s7 October 2024$/,
    /Paris\s*7\s–\s11 October 2024$/,
    /Istanbul\s*11\s–\s16 October 2024$/,
    /Cairo\s*16\s–\s21 October 2024$/,
  ]);
  await expect(plate(page).getByText(/^Train under the Channel/)).toBeVisible();
  // Whoever has made it knows the way.
  await expect(plate(page).getByRole("link")).toHaveCount(0);

  // From there to one of its cities, and from the city back to the trip.
  await stops(page)
    .getByRole("button", { name: /^Istanbul/ })
    .click();
  await expect(card(page).getByRole("heading", { level: 2 })).toHaveText("Istanbul");
  await card(page).getByRole("button", { name: "London to Cairo" }).click();
  await expect(heading(page)).toHaveText("London to Cairo");
  await page.keyboard.press("Escape");
  await expect(plate(page)).toHaveCount(0);
  await expect(rowOf(page, "London to Cairo")).toBeFocused();
});

test("leads to the directions for each leg of a planned trip", async ({ page }) => {
  await openAtlas(page);
  // Nobody needs directions to where they are, or to a place that the app does not know.
  await withDatabase(page, { trips: [aTrip({ stops: stopsAt(["Q84", "Q84", "Q90", "Q404", "Q85"]) })] });
  await openAtlas(page);
  await openTrip(page, "Mine");
  const directions = plate(page).getByRole("link", { name: /^Directions from/ });
  await expect(directions).toHaveText(["Directions from London to Paris"]);
  await backToList(page);
  await openTrip(page, "Across the Pacific");
  await expect(directions).toHaveCount(3);
  await expect(directions.first()).toHaveAttribute(
    "href",
    "https://www.google.com/maps/dir/?api=1&origin=Seoul%2C+South+Korea&destination=Tokyo%2C+Japan",
  );
});

test("shows a trip as a whole, and nothing beside it", async ({ page }) => {
  await openAtlas(page);
  await openTrip(page, "London to Cairo");
  await expect.poll(async () => (await dots(page)).length).toBe(4);
  const { dots: found, line, dashes, wishes, planes } = await look(page);
  expect(line).toBeGreaterThan(LINE);
  expect({ dashes, wishes, planes: planes.length }).toEqual({ dashes: [], wishes: [], planes: 1 });
  const { x, y } = await middleOfFreeSpace(page);
  // As large as possible, with some room at the edges.
  const [first, last] = [Math.min(...found.map((dot) => dot.y)), Math.max(...found.map((dot) => dot.y))];
  expect(Math.abs((first + last) / 2 - y)).toBeLessThan(0.2 * y);
  expect(Math.max(...found.map((dot) => distance(dot, { x, y })))).toBeGreaterThan(90);
  // Afterwards, all trips are there again. The other one is further to the west.
  await page.keyboard.press("Escape");
  await page.getByRole("region", { name: /^Globe/ }).focus();
  const dashesFurtherWest = async () => {
    await page.keyboard.press("ArrowLeft");
    return (await look(page)).dashes.length;
  };
  await expect.poll(dashesFurtherWest).toBeGreaterThan(3);
});

test("puts a trip together from the globe, the list and the search", async ({ page, isMobile, hasTouch }) => {
  await openAtlas(page);
  await startTrip(page);
  await expect(plate(page).getByText(/^Choose the first city on the globe/)).toBeVisible();
  // Of all dots in sight, New York is the one furthest to the left.
  await expect.poll(async () => (await dots(page)).length).toBe(6);
  const newYork = (await dots(page)).sort((a, b) => a.x - b.x)[0] as Point;
  await click(page, newYork, hasTouch);
  await expect(stops(page)).toHaveText([/New York$/]);
  if (isMobile) await add(page, "London");
  else await rowOf(page, "London").click();
  await expect(plate(page).getByText(/^After London, choose the next city on the globe/)).toBeVisible();
  // Not in the atlas before.
  await add(page, "Kyoto");
  await expect(stops(page)).toHaveText([/New York$/, /London$/, /Kyoto$/]);
  await expect(heading(page)).toHaveText("New York to Kyoto");
  await button(page, "Done").click();
  await expect(plate(page).getByText("Planned", { exact: true })).toBeVisible();

  await page.reload();
  await openView(page, "Trips");
  await expectRow(page, "New York to Kyoto Planned New York, London, Kyoto");
  await openView(page, "Cities");
  await expectRow(page, "Kyoto Japan Planned");
  await expectRow(page, "London United Kingdom Planned Visited 2024");
});

test("offers the cities while someone puts a trip together, and then goes back to the trips", async ({ page }) => {
  await openAtlas(page);
  const current = page.getByRole("navigation", { name: "Views", includeHidden: true }).locator("[aria-current]");
  await startTrip(page);
  await expect(current).toHaveText("Cities");
  await add(page, "Paris");
  await button(page, "Done").click();
  await expect(current).toHaveText("Trips");
  await backToList(page);
  await expect(rowOf(page, "Paris")).toBeVisible();
});

test("changes the order of the stops and takes them out, from the keyboard alone", async ({ page }) => {
  await openAtlas(page);
  await openTrip(page, "London to Cairo");
  await button(page, "Edit").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Done")).toBeFocused();
  await button(page, "Move Cairo up").focus();
  await page.keyboard.press("Enter");
  await expect(stops(page)).toHaveText([/London$/, /Paris$/, /Cairo$/, /Istanbul$/]);
  await expect(button(page, "Move Cairo up")).toBeFocused();
  await expect(plate(page).getByRole("status").filter({ hasText: "Cairo is now stop 3 of 4." })).toHaveCount(1);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  // It has arrived at the top, but keeps the focus.
  await expect(button(page, "Move Cairo up")).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Enter");
  await expect(button(page, "Move Cairo up")).toBeFocused();
  await expect(stops(page)).toHaveText([/Cairo$/, /London$/, /Paris$/, /Istanbul$/]);
  // Nobody has given it a name of its own, so that goes with the stops.
  await expect(heading(page)).toHaveText("Cairo to Istanbul");

  await button(page, "Remove London").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Remove Paris")).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(button(page, "Remove Cairo")).toBeFocused();
  await expect(stops(page)).toHaveText([/Cairo$/]);
  await page.keyboard.press("Enter");
  await expect(button(page, "find it by name")).toBeFocused();
  // It still has its dates and notes, so it stays.
  await page.keyboard.press("Escape");
  await expect(button(page, "Edit")).toBeVisible();
  await page.reload();
  await openView(page, "Trips");
  await expectRow(page, "New trip Completed 2024 No stops yet");
});

test("names a trip after its ends until someone finds a better name", async ({ page }) => {
  await openAtlas(page);
  await openTrip(page, "Across the Pacific");
  await button(page, "Edit").click();
  const name = plate(page).getByLabel("Name");
  await expect(name).toHaveValue("Across the Pacific");
  await name.fill("  Cherry blossom ");
  await expect(heading(page)).toHaveText("Cherry blossom");
  await button(page, "Remove Buenos Aires").click();
  await expect(heading(page)).toHaveText("Cherry blossom");
  await name.fill("");
  await expect(heading(page)).toHaveText("Seoul to Mexico City");
  await expect(name).toHaveAttribute("placeholder", "Seoul to Mexico City");
  await add(page, "Lima");
  await expect(heading(page)).toHaveText("Seoul to Lima");
  await page.reload();
  await openView(page, "Trips");
  await expectRow(page, "Seoul to Lima Planned 2027 Seoul, Tokyo, Mexico City, Lima");
});

test("counts the cities of a completed trip as visited when it was made", async ({ page }) => {
  await openAtlas(page);
  await startTrip(page);
  await add(page, "Mumbai");
  await add(page, "Seoul");
  await expect(page.getByText("7 visited, 4 on the wishlist, some samples")).toBeVisible();
  await status(page, "Completed").click();
  await expect(plate(page).getByText("The cities on it count as visited.")).toBeVisible();
  await expect(page.getByText("9 visited, 4 on the wishlist, some samples")).toBeVisible();

  await from(page, "Year").fill(String(new Date().getFullYear() + 2));
  await expect(plate(page).getByText("This date is still to come.")).toBeVisible();
  await from(page, "Year").fill("2025");
  await expect(plate(page).getByText("This date is still to come.")).toHaveCount(0);
  await button(page, "Done").click();
  await expect(plate(page).getByText("Completed, 2025")).toBeVisible();
  await backToList(page);
  await openView(page, "Timeline");
  await expectRow(page, "2025 Mumbai to Seoul Mumbai, Seoul");
  await openView(page, "Cities");
  await expectRow(page, "Mumbai India Visited 2025");

  // There is no visit of its own to delete. That takes a change to the trip.
  await choose(page, "Mumbai");
  await card(page).getByRole("button", { name: "Mumbai to Seoul" }).click();
  await button(page, "Edit").click();
  await status(page, "Planned").click();
  await expect(page.getByText("7 visited, 4 on the wishlist, some samples")).toBeVisible();
  await backToList(page);
  await openView(page, "Cities");
  await expectRow(page, "Mumbai India Planned 2025");
});

test("opens a trip by its line on the globe", async ({ page, hasTouch }) => {
  await openAtlas(page);
  await choose(page, "Istanbul");
  await expectDotInPlace(page);
  // It lies on the line from Paris.
  const plane = (await look(page)).planes[0] as Point;
  if (!hasTouch) {
    await page.mouse.move(plane.x, plane.y);
    await expect(canvasOf(page)).toHaveCSS("cursor", "pointer");
    await page.mouse.move(plane.x + 60, plane.y - 60);
    await expect(canvasOf(page)).not.toHaveCSS("cursor", "pointer");
  }
  // A fingertip rarely hits a thin line.
  await click(page, { x: plane.x + 5, y: plane.y - 5 }, hasTouch);
  await expect(heading(page)).toHaveText("London to Cairo");
});

test("leaves the globe where someone has turned it to look for cities", async ({ page, hasTouch }) => {
  await openAtlas(page);
  await startTrip(page);
  await expect.poll(async () => (await dots(page)).length).toBe(6);
  const { x, y } = await middleOfFreeSpace(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 40, y + 20, { steps: 5 });
  await page.mouse.up();
  await expectRest(page);
  const before = await dots(page);
  // Of all dots in sight, Cairo is the one furthest to the right.
  const cairo = before.toSorted((a, b) => b.x - a.x)[0] as Point;
  await click(page, cairo, hasTouch);
  await expect(stops(page)).toHaveText([/Cairo$/]);
  await expectRest(page);
  const after = await dots(page);
  expect(after).toHaveLength(before.length);
  for (const [i, dot] of after.entries()) expect(distance(dot, before[i] as Point)).toBeLessThan(1);

  // Where a city is out of sight, the globe turns to it.
  await add(page, "Sydney");
  await expect.poll(async () => (await dots(page)).length).toBeLessThan(4);
});

test("moves neither the globe nor the panel while stops are added", async ({ page }) => {
  await openAtlas(page);
  const before = await rowsOf(page);
  await startTrip(page);
  for (const name of ["Paris", "Cairo", "Mumbai", "Seoul", "Tokyo"]) await add(page, name);
  await status(page, "Completed").click();
  expect(await rowsOf(page)).toEqual(before);
});

test("draws the globe again only when a trip leads somewhere else", async ({ page }) => {
  const { drawings, drawingsAtRest } = await countDrawings(page);
  await openAtlas(page);
  await openTrip(page, "London to Cairo");
  await button(page, "Edit").click();
  await plate(page).getByLabel("Notes").focus();
  await page.evaluate(() => document.fonts.ready);
  const before = await drawingsAtRest();
  expect(before).toBeGreaterThan(0);
  await page.keyboard.type("Cats, tea and the ferry.");
  await plate(page).getByLabel("Name").fill("Four cities");
  await expect(heading(page)).toHaveText("Four cities");
  expect(await drawingsAtRest()).toBe(before);
  await button(page, "Remove Paris").click();
  await expect.poll(drawings).toBeGreaterThan(before);
});

test("deletes a trip, and brings it back unharmed", async ({ page }) => {
  await openAtlas(page);
  const before = await stored(page, "trips");
  expect(before).toHaveLength(2);
  await openTrip(page, "London to Cairo");
  await button(page, "Edit").click();
  await button(page, "Delete trip").click();
  await expect(plate(page)).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "“London to Cairo” deleted" })).toBeVisible();
  await expect(rowOf(page, "London to Cairo")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Undo" })).toBeFocused();
  await expect.poll(async () => (await stored(page, "trips")).length).toBe(1);
  // The globe goes along.
  await expect.poll(async () => (await look(page)).line).toBe(0);
  await page.keyboard.press("Enter");
  await expect(heading(page)).toHaveText("London to Cairo");
  await expect.poll(() => stored(page, "trips")).toEqual(before);
});

test("leaves nothing behind when someone thinks better of a new trip", async ({ page }) => {
  await openAtlas(page);
  await startTrip(page);
  await page.keyboard.press("Escape");
  await expect(plate(page)).toHaveCount(0);
  await expect(page.locator("[data-part=list]").getByRole("listitem")).toHaveCount(2);
  await expect(rowOf(page, "Across the Pacific")).toBeFocused();

  await startTrip(page);
  await add(page, "Paris");
  await button(page, "Remove Paris").click();
  await button(page, "Done").click();
  await expect(plate(page)).toHaveCount(0);
  await page.reload();
  await openView(page, "Trips");
  await expect(page.locator("[data-part=list]").getByRole("listitem")).toHaveCount(2);
});

test("closes the search first, then the fields and then the trip", async ({ page, isMobile }) => {
  await openAtlas(page);
  await openTrip(page, "London to Cairo");
  await button(page, "Edit").click();
  await button(page, "find it by name").click();
  await page.keyboard.type("Ky");
  await page.keyboard.press("Escape");
  await expect(searchField(page)).toHaveValue("");
  // There, even the empty search lies on top of the trip.
  if (isMobile) await page.keyboard.press("Escape");
  await expect(button(page, "Done")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button(page, "Edit")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(plate(page)).toHaveCount(0);
});

test("has room for sixty stops, and says so when it is full", async ({ page }) => {
  await openAtlas(page);
  const cities = Array.from({ length: 60 }, (_, i) => (i % 2 ? "Q84" : "Q90"));
  await withDatabase(page, { trips: [aTrip({ stops: stopsAt(cities) })] });
  await openAtlas(page);
  await openTrip(page, "Mine");
  await button(page, "Edit").click();
  await expect(plate(page).getByText("A trip can have 60 stops, and this one is full.")).toBeVisible();
  await expect(button(page, "find it by name")).toHaveCount(0);
  await expect(stops(page)).toHaveCount(60);
  await button(page, "Remove London").first().click();
  await add(page, "Cairo");
  await expect(plate(page).getByText("A trip can have 60 stops, and this one is full.")).toBeVisible();
});

test("keeps a place for a stop whose city it does not know", async ({ page }) => {
  await openAtlas(page);
  await withDatabase(page, { trips: [aTrip({ stops: stopsAt(["Q84", "Q404", "Q90"]) })] });
  await openAtlas(page);
  await expect(page.getByText("1 saved entry could not be shown. Nothing was deleted.")).toBeVisible();
  await openTrip(page, "Mine");
  await expect(stops(page)).toHaveText([/London$/, /Unknown place$/, /Paris$/]);
  await button(page, "Edit").click();
  await button(page, "Remove Unknown place").click();
  await expect(stops(page)).toHaveText([/London$/, /Paris$/]);
  await expect(page.getByText("1 saved entry could not be shown. Nothing was deleted.")).toHaveCount(0);
});

test("opens the search for a city that is on no trip yet, and does not lose the trip", async ({ page }) => {
  await openAtlas(page);
  await openTrip(page, "London to Cairo");
  // Whoever only reads about a trip and looks for a city wants to see that city.
  await openByName(page, "Nairobi");
  await expect(card(page)).toBeVisible();
  expect(await stored(page, "cities")).toEqual([]);
});

test("keeps long names in their column, down to the narrowest phones", async ({ page }) => {
  await openAtlas(page);
  const name = "Thiruvananthapuram".repeat(6);
  const notes = "Donaudampfschifffahrtsgesellschaft".repeat(5);
  const village = {
    id: "Q219414",
    name: "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch",
    ...{ region: "Anglesey", country: "United Kingdom", countryCode: "GB", lat: 53.22, lng: -4.2 },
    ...{ source: "place-list", addedAt: "2026-01-02T03:04:05.000Z" },
  };
  const stops = stopsAt(["Q84", "Q90", "Q1156", village.id]);
  const made = aTrip({ id: "trip-made", name: `${name}!`, notes, status: "completed", start: "2020", stops });
  await withDatabase(page, { trips: [aTrip({ name, notes, stops }), made], cities: [village] });
  for (const width of [320, 390, 844, 1024, 1440]) {
    await page.setViewportSize({ width, height: width === 844 ? 390 : 800 });
    await openAtlas(page);
    const tooWide = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("header, [data-part=list], section[aria-label^='Selected']")].flatMap((part) => {
          const { left, right } = part.getBoundingClientRect();
          return [...part.querySelectorAll("*:not(svg *, .sr-only, .band > svg)")]
            .map((element) => ({ element, box: element.getBoundingClientRect() }))
            .filter(({ box }) => box.width > 0 && (box.left < left - 0.5 || box.right > right + 0.5))
            .map(({ element }) => `${element.tagName} ${element.textContent.slice(0, 40)}`);
        }),
      );
    await openView(page, "Timeline");
    await expect(rowOf(page, "2020")).toBeVisible();
    expect(await tooWide(), `the years at ${width}px`).toEqual([]);
    await openByName(page, "Mumbai");
    await expect(card(page).getByRole("button", { name })).not.toHaveCount(0);
    await card(page).getByRole("button", { name: "Visited", exact: true }).click();
    await expect(card(page).getByText("so it stays visited")).toBeVisible();
    expect(await tooWide(), `a city on both trips at ${width}px`).toEqual([]);
    await card(page).getByRole("button", { name: "Close" }).click();
    await openView(page, "Trips");
    expect(await tooWide(), `the trips at ${width}px`).toEqual([]);
    await rowOf(page, name).first().click();
    expect(await tooWide(), `a trip at ${width}px`).toEqual([]);
    await button(page, "Edit").click();
    expect(await tooWide(), `the fields of a trip at ${width}px`).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("has no accessibility violations, whether it lists the trips, shows one or lets someone change it", async ({
  page,
}) => {
  const violations = async () => (await new AxeBuilder({ page }).analyze()).violations;
  await openAtlas(page);
  await openView(page, "Trips");
  expect(await violations()).toEqual([]);
  await rowOf(page, "Across the Pacific").click();
  await expect(heading(page)).toBeVisible();
  expect(await violations()).toEqual([]);
  await button(page, "Edit").click();
  expect(await violations()).toEqual([]);
  await button(page, "Delete trip").click();
  await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
  expect(await violations()).toEqual([]);
});

test.describe("with movement", () => {
  test.use({ reducedMotion: "no-preference" });
  test.beforeEach(({ page }) => skipWithoutGraphics(page));

  test("lets a plane draw the line of a chosen trip once more", async ({ page }) => {
    await openAtlas(page);
    await page.keyboard.press("Shift");
    await expectRest(page);
    await openTrip(page, "London to Cairo");
    let before = await look(page);
    const cities = async () => {
      before = await look(page);
      return before.dots.length;
    };
    await expect.poll(cities, { intervals: [10] }).toBe(4);
    await expectRest(page);
    const after = await look(page);
    expect(after.dots).toHaveLength(4);
    expect(after.line).toBeGreaterThan(2 * before.line);
    expect(after.planes).toHaveLength(1);
  });

  test("goes along with the plane where no side of the globe shows the whole trip", async ({ page }) => {
    await openAtlas(page);
    await page.keyboard.press("Shift");
    await openTrip(page, "Across the Pacific");
    // It comes to rest above the last stop, Buenos Aires. On the way there it passes over Mexico City.
    const isThere = async () => {
      const middle = await middleOfFreeSpace(page);
      const { wishes } = await look(page);
      await page.waitForTimeout(400);
      const after = await look(page);
      const isStill = wishes.every((ring, i) => distance(ring, after.wishes[i] ?? middle) < 0.5);
      return isStill && after.planes.length === 0 && wishes.some((ring) => distance(ring, middle) < 4);
    };
    await expect.poll(isThere, { timeout: 20_000 }).toBe(true);
  });

  test("leaves the globe to someone who takes hold of it on the way", async ({ page }) => {
    await openAtlas(page);
    await page.keyboard.press("Shift");
    await openTrip(page, "Across the Pacific");
    // The plane has set off as soon as there are dashes.
    await expect.poll(async () => (await look(page)).dashes.length, { timeout: 15_000 }).toBeGreaterThan(3);
    const { x, y } = await middleOfFreeSpace(page);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(500);
    const rings = async () => (await look(page)).wishes;
    const before = await rings();
    await page.waitForTimeout(1500);
    const after = await rings();
    expect(before.length).toBeGreaterThan(0);
    expect(after.map(({ x }) => Math.round(x))).toEqual(before.map(({ x }) => Math.round(x)));
  });
});
