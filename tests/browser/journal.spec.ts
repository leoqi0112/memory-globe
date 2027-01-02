import { readFile } from "node:fs/promises";
import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import {
  card,
  choose,
  expect,
  openByName,
  openView,
  refuseToSave,
  rowOf,
  rowsOf,
  stored,
  test,
  withDatabase,
} from "./fixtures";
import { countDrawings } from "./on-globe";

const summary = "7 visited, 4 on the wishlist, all samples";

async function openAtlas(page: Page) {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
}

const visited = (page: Page) => card(page).getByRole("button", { name: "Visited" });
const wishlist = (page: Page) => card(page).getByRole("button", { name: "Wishlist" });
const button = (page: Page, name: string) => card(page).getByRole("button", { name, exact: true });
const visits = (page: Page) => card(page).getByRole("list", { name: "Visits" }).getByRole("listitem");
const from = (page: Page, name: string) => card(page).getByRole("group", { name: "From" }).getByLabel(name);
const until = (page: Page, name: string) => card(page).getByRole("group", { name: "Until" }).getByLabel(name);
const note = (page: Page) => card(page).getByLabel("Note");
async function rate(page: Page, rating: string) {
  const star = card(page).getByRole("group", { name: "Rating" }).locator("label", { hasText: rating });
  // On a phone the panel grows once someone scrolls in it. A person sees that before they press, but a test is faster.
  await star.scrollIntoViewIfNeeded();
  await star.click();
}

/** What the list says about a city. On a phone, an open city hides it. */
const expectRow = (page: Page, text: string) =>
  expect(page.getByRole("button", { name: text, exact: true, includeHidden: true })).toHaveCount(1);

const visitTo = async (page: Page, cityId: string) =>
  (await stored(page, "visits")).filter((visit) => visit.cityId === cityId);

/** On a phone, an open city lies where the end of the list would be. */
async function endOfList(page: Page) {
  const close = page.getByRole("button", { name: "Close" });
  if (await close.isVisible()) await close.click();
  return page.locator("[data-part=list] footer");
}

async function importFile(page: Page, name: string, buffer: Buffer) {
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.getByRole("button", { name: "Import" }).click(),
  ]);
  await chooser.setFiles({ name, mimeType: "application/json", buffer });
}

test("marks a city as visited, and asks for no more than that", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Mumbai");
  await expect(visited(page)).toHaveAttribute("aria-pressed", "false");
  await visited(page).click();
  await expect(visited(page)).toHaveAttribute("aria-pressed", "true");
  await expect(visited(page)).toBeFocused();
  await expect(page.getByText("8 visited, 4 on the wishlist, some samples")).toBeVisible();

  await page.reload();
  await expectRow(page, "Mumbai India Visited");
  await choose(page, "Mumbai");
  await expect(card(page).getByText("Date not recorded")).toBeVisible();
});

test("adds a city that the search has found together with its first mark", async ({ page }) => {
  await openAtlas(page);
  await openByName(page, "Kyoto");
  await wishlist(page).click();
  await expectRow(page, "Kyoto Japan Wishlist");
  // Only a city that has nothing recorded can go again.
  await expect(button(page, "Remove from atlas")).toHaveCount(0);
  await page.reload();
  await expectRow(page, "Kyoto Japan Wishlist");

  await choose(page, "Kyoto");
  await wishlist(page).click();
  await button(page, "Remove from atlas").click();
  await expect(rowOf(page, "Kyoto")).toHaveCount(0);
  await expect.poll(() => withDatabase(page)).toMatchObject({ cities: 0, wishes: 4 });
});

test("takes a mark back with all visits, and brings them back unharmed", async ({ page }) => {
  await openAtlas(page);
  const before = await visitTo(page, "Q60");
  await choose(page, "New York");
  await visited(page).click();
  await expectRow(page, "New York United States Wishlist");
  await expect.poll(() => visitTo(page, "Q60")).toEqual([]);

  // Even after looking at something else.
  await choose(page, "Paris");
  await expect(card(page).getByText("deleted")).toHaveCount(0);
  await choose(page, "New York");
  await expect(card(page).getByText("2 visits deleted")).toBeVisible();
  await button(page, "Undo").click();
  await expect(visited(page)).toBeFocused();
  await expect(card(page).getByText(/^First time\. Walked from Harlem/)).toBeVisible();
  await expect(page.getByText(summary)).toBeVisible();

  // Someone who presses it once more expects the same.
  await visited(page).click();
  await visited(page).click();
  await expect(visits(page)).toHaveCount(2);
  await expect.poll(() => visitTo(page, "Q60")).toEqual(before);
});

test("keeps a change even if the page goes at that very moment", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Mumbai");
  await visited(page).evaluate((mark: HTMLElement) => {
    mark.click();
    location.reload();
    // Until it goes, the page is too busy for anything else.
    const end = performance.now() + 1000;
    while (performance.now() < end);
  });
  await expectRow(page, "Mumbai India Visited");
});

test("ignores the second click of a double click", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Mumbai");
  await visited(page).dblclick();
  await wishlist(page).dblclick();
  await expectRow(page, "Mumbai India Wishlist Visited");
});

test("saves dates, a rating and a note while someone fills them in", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Mumbai");
  await visited(page).click();
  await from(page, "Day").fill("5");
  await from(page, "Month").selectOption("November");
  await from(page, "Year").fill("2025");
  await until(page, "Day").fill("12");
  await until(page, "Month").selectOption("November");
  await until(page, "Year").fill("2025");
  await rate(page, "4");
  await note(page).pressSequentially("First light on Marine Drive.\nThen tea.");
  await expect(card(page).getByText(/5\s–\s12 November 2025/)).toBeVisible();
  await expectRow(page, "Mumbai India Visited 2025");

  // Nobody has pressed a button to save.
  await page.reload();
  await choose(page, "Mumbai");
  await expect(card(page).getByText("Rated 4 out of 5")).toBeVisible();
  await expect(card(page).getByText("First light on Marine Drive.\nThen tea.")).toBeVisible();
  expect(await visitTo(page, "Q1156")).toMatchObject([
    { start: "2025-11-05", end: "2025-11-12", rating: 4, stopId: null, origin: "user" },
  ]);
});

test("takes a date as far as it is known, and says what is still missing", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Mumbai");
  await visited(page).click();
  const start = async () => (await visitTo(page, "Q1156"))[0]?.start;
  // Both at the same moment, because the panel may still be on its way to the note.
  const ratingBelowDates = () =>
    card(page)
      .getByRole("group", { name: /^(From|Rating)$/ })
      .evaluateAll((groups) => {
        const [dates, rating] = groups.map((group) => group.getBoundingClientRect().top);
        return Number(rating) - Number(dates);
      });
  await from(page, "Year").fill("2019");
  await expectRow(page, "Mumbai India Visited 2019");
  await from(page, "Day").fill("31");
  // Not while someone is still at it.
  await from(page, "Month").focus();
  await expect(card(page).getByText("The year alone is enough.")).toBeVisible();
  const distance = await ratingBelowDates();
  await note(page).focus();
  await expect(card(page).getByText("Choose the month as well, or leave out the day.")).toBeVisible();
  await expect(from(page, "Day")).toHaveAttribute("aria-invalid", "true");
  // Nothing moves away from under a finger that is on its way to the next field.
  expect(await ratingBelowDates()).toBeCloseTo(distance, 0);
  expect(await start()).toBe("2019");

  // It cannot be put away like this.
  await button(page, "Done").click();
  await expect(from(page, "Day")).toBeFocused();
  await from(page, "Month").selectOption("April");
  await expect(card(page).getByText("April 2019 has no day 31.")).toBeVisible();
  await from(page, "Day").fill("30");
  await expect(card(page).getByText("The year alone is enough.")).toBeVisible();
  await expect.poll(start).toBe("2019-04-30");

  await from(page, "Year").fill("2099");
  await note(page).focus();
  await expect(card(page).getByText("This date is still to come.")).toBeVisible();
  // Escape gives up the change, but closes only the fields.
  await page.keyboard.press("Escape");
  await expect(note(page)).toHaveCount(0);
  await expect(card(page).getByText("30 April 2019")).toBeVisible();
});

test("keeps a visit in its place until someone is done with it, and then puts it in order", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "New York");
  await visits(page).nth(1).getByRole("button", { name: "Edit" }).click();
  await expect(button(page, "Done")).toBeFocused();
  await from(page, "Year").fill("2025");
  await expect(visits(page).nth(1)).toContainText("May 2025");
  await button(page, "Done").click();
  await expect(visits(page).first()).toContainText("May 2025");
  await expect(visits(page).first().getByRole("button", { name: "Edit" })).toBeFocused();
  await expect(visits(page).first().getByRole("button", { name: "Edit" })).toBeInViewport({ ratio: 1 });
  await expectRow(page, "New York United States Wishlist Visited 2025");
});

test("adds another visit, but not an empty one", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Istanbul");
  await button(page, "Add another visit").click();
  await expect(visits(page)).toHaveCount(2);
  await expect(button(page, "Done")).toBeFocused();
  await button(page, "Done").click();
  await expect(visits(page)).toHaveCount(1);
  await expect(button(page, "Add another visit")).toBeFocused();

  // Nor one that has become empty again.
  await button(page, "Add another visit").click();
  await rate(page, "3");
  await expect.poll(async () => (await visitTo(page, "Q406")).length).toBe(2);
  await rate(page, "None");
  await button(page, "Done").click();
  await expect.poll(async () => (await visitTo(page, "Q406")).length).toBe(1);
  await expect(card(page).getByText("deleted")).toHaveCount(0);

  await button(page, "Add another visit").click();
  await note(page).fill("Back for the cats.");
  await button(page, "Done").click();
  await page.reload();
  await choose(page, "Istanbul");
  await expect(visits(page)).toHaveCount(2);
  await expect(visits(page).nth(1)).toContainText("Back for the cats.");
});

test("says when a note is full, because the browser cuts off the rest", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Istanbul");
  await button(page, "Edit").click();
  await note(page).fill("We took the ferry. ".repeat(1100).slice(0, 19_990));
  await expect(card(page).getByText("Saved as you type")).toBeVisible();
  await note(page).pressSequentially("The end is missing.");
  await expect(card(page).getByText("A note can hold 20,000 characters, and this one is full.")).toBeInViewport();
  await expect.poll(async () => String((await visitTo(page, "Q406"))[0]?.note).slice(-12)).toBe("WeThe end is");
});

test("deletes a visit, and brings it back", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Cape Town");
  await button(page, "Edit").click();
  await button(page, "Delete visit").click();
  await expectRow(page, "Cape Town South Africa");
  await expect(card(page).getByRole("status").filter({ hasText: "Visit deleted" })).toBeVisible();
  await expect(button(page, "Undo")).toBeFocused();
  await page.keyboard.press("Enter");
  await expectRow(page, "Cape Town South Africa Visited 2022");
});

test("knows that whoever has made a trip was in each of its cities", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Istanbul");
  await expect(card(page).getByText("Stop 3 of 4 on London to Cairo")).toBeVisible();
  // Without the note, it is still a stop of the trip, and that says when it was.
  await button(page, "Edit").click();
  await button(page, "Delete visit").click();
  await expect(card(page).getByText(/^Stop 3 of 4 on London to Cairo\s*4\s–\s21 October 2024$/)).toBeVisible();
  await expectRow(page, "Istanbul Türkiye Visited 2024");
  await expect.poll(() => visitTo(page, "Q406")).toEqual([]);

  const reason = "Istanbul is a stop on “London to Cairo”, a completed trip, so it stays visited.";
  await expect(card(page).getByText(reason)).toHaveCount(0);
  await visited(page).click();
  await expect(card(page).getByRole("status").filter({ hasText: reason })).toBeVisible();
  await expect(visited(page)).toHaveAttribute("aria-pressed", "true");

  // There is nothing to delete about it, but there can be more to say.
  await visits(page).getByRole("button", { name: "Edit" }).click();
  await expect(button(page, "Delete visit")).toHaveCount(0);
  await note(page).fill("The ferry, again.");
  await expect(button(page, "Delete visit")).toBeVisible();
  await button(page, "Done").click();
  await page.reload();
  await choose(page, "Istanbul");
  await expect(visits(page)).toHaveCount(1);
  await expect(visits(page)).toContainText("The ferry, again.");
  expect(await visitTo(page, "Q406")).toMatchObject([{ id: "visit-stop-sample-istanbul", start: null }]);
});

test("can be written from the keyboard alone", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Istanbul");
  await button(page, "Edit").focus();
  await page.keyboard.press("Enter");
  const press = async (...keys: string[]) => {
    for (const key of keys) await page.keyboard.press(key);
  };
  await press("Tab");
  await expect(from(page, "Day")).toBeFocused();
  await page.keyboard.type("9");
  await press("Tab", "Tab", "Tab");
  await expect(until(page, "Day")).toBeFocused();
  await press("Tab", "Tab", "Tab", "ArrowLeft");
  await expect(card(page).getByRole("radio", { name: "4" })).toBeFocused();
  await press("Tab", "ControlOrMeta+A");
  await page.keyboard.type("Ferries all day.");
  await press("Escape");
  await expect(button(page, "Edit")).toBeFocused();
  await expect(card(page).getByText(/9\s–\s16 October 2024/)).toBeVisible();
  await expect(card(page).getByText("Rated 4 out of 5")).toBeVisible();
  await expect(card(page).getByText("Ferries all day.")).toBeVisible();
  await press("Escape");
  await expect(card(page)).toHaveCount(0);
});

test("moves neither the globe nor a button when something is added", async ({ page }) => {
  await openAtlas(page);
  const before = await rowsOf(page);
  // Neither has the app anything to say about this city, nor has anybody recorded something.
  await openByName(page, "Kyoto");
  expect(await rowsOf(page)).toEqual(before);
  await expect.poll(async () => (await card(page).boundingBox())?.x).toBe(await restingPlace(page));
  const place = await visited(page).boundingBox();
  await visited(page).click();
  await expect(note(page)).toBeAttached();
  expect(await visited(page).boundingBox()).toEqual(place);
  expect(await rowsOf(page)).toEqual(before);
});

/** Where the card is once it has slid in. */
const restingPlace = (page: Page) =>
  card(page).evaluate((element) => {
    const { width } = element.getBoundingClientRect();
    return innerWidth - width - Number.parseFloat(getComputedStyle(element).marginRight);
  });

test("draws the globe again only when something on it has changed", async ({ page }) => {
  const { drawings, drawingsAtRest } = await countDrawings(page);
  await openAtlas(page);
  await choose(page, "Istanbul");
  await button(page, "Edit").click();
  await note(page).focus();
  await page.locator("[data-state=ready]").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const before = await drawingsAtRest();
  expect(before).toBeGreaterThan(0);
  await page.keyboard.type("Cats, tea and the ferry.");
  expect(await drawingsAtRest()).toBe(before);
  // Nor when someone comes back to the tab, which reads the atlas again.
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  expect(await drawingsAtRest()).toBe(before);
  await wishlist(page).click();
  await expect.poll(drawings).toBeGreaterThan(before);
});

test("lets every city use the whole height of a phone", async ({ page, isMobile }) => {
  test.skip(!isMobile, "on a wide screen the card is as tall as the window");
  await openAtlas(page);
  await openByName(page, "Kyoto");
  const before = await rowsOf(page);
  await button(page, "Full height").tap();
  await expect.poll(async () => (await card(page).boundingBox())?.y).toBe(112);
  expect(await rowsOf(page)).toEqual(before);
  // iPhones zoom in on fields with smaller letters, and do not zoom out again.
  await visited(page).tap();
  for (const field of await card(page).locator("input:not([type=radio]), select, textarea").all())
    expect(Number.parseFloat(await field.evaluate((element) => getComputedStyle(element).fontSize))).toBeGreaterThan(
      15,
    );
});

test("keeps its fields in their column, however narrow that is, and however large or long the words", async ({
  page,
}) => {
  await openAtlas(page);
  await choose(page, "Istanbul");
  await button(page, "Edit").click();
  await note(page).fill(`Found again: https://example.org/${"photographs-".repeat(20)}`);
  const stickingOut = () =>
    card(page)
      .getByRole("region", { name: "Journal" })
      .evaluate((journal) => {
        const { left, right } = journal.getBoundingClientRect();
        return [...journal.querySelectorAll("input, select, textarea, label, p, [aria-pressed]")]
          .filter((part) => {
            const box = part.getBoundingClientRect();
            return box.left < left - 0.5 || box.right > right + 0.5;
          })
          .map((part) => part.outerHTML.slice(0, 80));
      });
  for (const [width, percent] of [
    [1440, 100],
    [1024, 100],
    [820, 100],
    [320, 100],
    [1440, 200],
    [390, 200],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = size;
    }, `${percent}%`);
    expect(await stickingOut(), `${width}px wide, text at ${percent}%`).toEqual([]);
  }
});

test("shows what another tab has saved, as soon as someone comes back", async ({ page, context }) => {
  await openAtlas(page);
  await choose(page, "Mumbai");
  const other = await context.newPage();
  await other.goto("./");
  await choose(other, "Mumbai");
  await visited(other).click();
  await note(other).fill("Written over there.");
  await expect.poll(async () => (await visitTo(other, "Q1156"))[0]?.note).toBe("Written over there.");
  await expectRow(page, "Mumbai India");
  // Without a screen, a browser does not tell its tabs that someone has come back.
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expectRow(page, "Mumbai India Visited");
  await expect(card(page).getByText("Written over there.")).toBeVisible();
});

test.describe("when a change cannot be saved", () => {
  // The words that someone has written must never end up here.
  test.use({
    expectedConsole: [/^warning: The atlas could not be saved\. (QuotaExceededError|DOMException).{0,60}$/s],
  });

  test("says so, keeps the words, and offers ways out", async ({ page }) => {
    await openAtlas(page);
    await choose(page, "Istanbul");
    await button(page, "Edit").click();
    await expect(card(page).getByText("Saved as you type")).toBeVisible();
    const allowSaving = await refuseToSave(page);
    await note(page).fill("Nobody else must lose this.");
    const alert = card(page).getByRole("alert");
    await expect(alert).toContainText("Your latest changes could not be saved.");
    await expect(alert).toBeInViewport({ ratio: 1 });
    await expect(card(page).getByText("Saved as you type")).toHaveCount(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // It still shows everywhere, and in the export.
    await choose(page, "Paris");
    await expect(alert).toBeVisible();
    await choose(page, "Istanbul");
    await expect(card(page).getByText("Nobody else must lose this.")).toBeVisible();
    const [download] = await Promise.all([page.waitForEvent("download"), button(page, "Export them").click()]);
    expect(await readFile(await download.path(), "utf8")).toContain("Nobody else must lose this.");
    // The browser asks before the page goes.
    const question = page.waitForEvent("dialog");
    await page.close({ runBeforeUnload: true });
    expect((await question).type()).toBe("beforeunload");
    await (await question).dismiss();

    // Without a city, the notice is beside the list.
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.locator("header").getByRole("alert")).toContainText("could not be saved");
    await allowSaving();
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByText("could not be saved")).toHaveCount(0);
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("BUTTON");
    expect(await visitTo(page, "Q406")).toMatchObject([{ note: "Nobody else must lose this.", origin: "user" }]);
  });
});

test.describe("when a screen fails in a way that nobody has thought of", () => {
  test.use({ expectedConsole: [/Broken by a test|The atlas could not be saved|Browser storage could not be opened/] });

  /** Opens the timeline after making sure that it cannot be drawn. */
  async function breakTimeline(page: Page) {
    await page.evaluate(() => {
      Intl.ListFormat.prototype.format = () => {
        throw new Error("Broken by a test");
      };
    });
    await openView(page, "Timeline");
    await expect(page.getByRole("heading", { name: "Something went wrong." })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }

  async function exported(page: Page) {
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export my atlas" }).click(),
    ]);
    return readFile(await file.path(), "utf8");
  }

  test("says that nothing is lost, and lets someone go on", async ({ page }) => {
    await openAtlas(page);
    await choose(page, "Istanbul");
    await button(page, "Edit").click();
    await note(page).fill("This outlasts everything.");
    await endOfList(page);
    await breakTimeline(page);
    await expect(page.locator("main").getByRole("alert")).toContainText(
      "What you have recorded is safe in this browser.",
    );
    expect(await exported(page)).toContain("This outlasts everything.");
    await page.getByRole("button", { name: "Reload the page" }).click();
    await expect(page.getByText("7 visited, 4 on the wishlist, some samples")).toBeVisible();
    expect(await visitTo(page, "Q406")).toMatchObject([{ note: "This outlasts everything." }]);
  });

  test("does not say so when something has not been saved", async ({ page }) => {
    await openAtlas(page);
    await choose(page, "Istanbul");
    await button(page, "Edit").click();
    await refuseToSave(page);
    await note(page).fill("This is only here.");
    await expect(card(page).getByRole("alert")).toBeVisible();
    await endOfList(page);
    await breakTimeline(page);
    await expect(page.locator("main").getByRole("alert")).toContainText("Your latest changes could not be saved.");
    expect(await exported(page)).toContain("This is only here.");
    // The browser asks before the page goes.
    const question = page.waitForEvent("dialog");
    await page.close({ runBeforeUnload: true });
    expect((await question).type()).toBe("beforeunload");
  });

  test("asks for an export only if there is something to lose", async ({ page }) => {
    await page.addInitScript(() => {
      IDBFactory.prototype.open = () => {
        throw new DOMException("Access denied", "SecurityError");
      };
    });
    await page.goto("./");
    await rowOf(page, "Istanbul").waitFor();
    await breakTimeline(page);
    const notice = page.locator("main").getByRole("alert");
    await expect(notice).toContainText("Reload the page to go on.");
    await expect(notice.getByRole("button")).toHaveText(["Reload the page"]);

    await notice.getByRole("button").click();
    await choose(page, "Istanbul");
    await button(page, "Edit").click();
    await note(page).fill("This is nowhere else.");
    await endOfList(page);
    await breakTimeline(page);
    await expect(notice).toContainText("Your latest changes could not be saved.");
    expect(await exported(page)).toContain("This is nowhere else.");
  });
});

test("exports what someone has recorded, and brings it into another atlas", async ({ page }) => {
  await openAtlas(page);
  await openByName(page, "Kyoto");
  await visited(page).click();
  await note(page).fill("Moss after rain.");
  await withDatabase(page, { visits: [{ id: "visit-damaged", note: "From another time." }] });
  await page.reload();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    (await endOfList(page)).getByRole("button", { name: "Export" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^memory-globe-\d{4}-\d\d-\d\d\.json$/);
  const path = await download.path();
  expect(JSON.parse(await readFile(path, "utf8"))).toMatchObject({
    ...{ app: "Memory Globe", format: 2, cities: [{ name: "Kyoto" }], trips: [], wishes: [] },
    visits: [{ note: "Moss after rain." }, { note: "From another time." }],
  });

  await page.evaluate(
    () =>
      new Promise((resolve) => {
        indexedDB.deleteDatabase("memory-globe").onsuccess = resolve;
      }),
  );
  await openAtlas(page);
  const end = await endOfList(page);
  const copy = await readFile(path);
  const bringIn = () => importFile(page, "copy.json", copy);
  await bringIn();
  await expect(end.getByText("Added 1 visit and 1 city. 1 entry could not be read.")).toBeInViewport();
  await expectRow(page, "Kyoto Japan Visited");
  await expect(end.getByRole("button", { name: "Undo" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(rowOf(page, "Kyoto")).toHaveCount(0);

  // Undoing it later must not take away what someone has written since then.
  await expect(end.getByRole("button", { name: "Export" })).toBeFocused();
  await bringIn();
  await choose(page, "Kyoto");
  await button(page, "Edit").click();
  await note(page).fill("Moss after rain. And steam.");
  await endOfList(page);
  await expect(end.getByText("Added 1 visit and 1 city.")).toBeVisible();
  await expect(end.getByRole("button", { name: "Undo" })).toHaveCount(0);

  await bringIn();
  await expect(end.getByText("Nothing in “copy.json” is new. 1 entry could not be read.")).toBeVisible();
  await page.reload();
  await choose(page, "Kyoto");
  await expect(card(page).getByText("Moss after rain. And steam.")).toBeVisible();
});

test("refuses files that it cannot understand", async ({ page }) => {
  await openAtlas(page);
  const end = await endOfList(page);
  for (const [name, text, answer] of [
    ["diary.json", "Dear diary", "“diary.json” is not an atlas from Memory Globe."],
    ["later.json", '{"app":"Memory Globe","format":3}', "“later.json” comes from a newer version of Memory Globe."],
  ] as const) {
    await importFile(page, name, Buffer.from(text));
    await expect(end.getByText(answer)).toBeVisible();
  }
  expect(await withDatabase(page)).toMatchObject({ visits: 8, trips: 2, wishes: 4 });
});

test("removes the samples, but nothing that someone has changed, and can bring them back", async ({ page }) => {
  await openAtlas(page);
  const end = await endOfList(page);
  await expect(end.getByText(`Saved only in this browser, for ${new URL(page.url()).host}.`)).toBeVisible();
  await end.getByRole("button", { name: "Export" }).click();
  await expect(end.getByText("There is nothing to export yet. Samples are left out.")).toBeVisible();

  await choose(page, "Paris");
  await button(page, "Edit").click();
  await note(page).fill("What really happened.");
  await (await endOfList(page)).getByRole("button", { name: "Remove the samples" }).click();
  await expect(page.getByText("1 visited, 0 on the wishlist", { exact: true })).toBeVisible();
  await end.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("7 visited, 4 on the wishlist, some samples")).toBeVisible();

  await end.getByRole("button", { name: "Remove the samples" }).click();
  await expect(end.getByRole("button", { name: "Remove the samples" })).toHaveCount(0);
  await expect.poll(() => withDatabase(page)).toMatchObject({ visits: 1, trips: 0, wishes: 0 });
  await page.reload();
  await expect(page.getByText("1 visited, 0 on the wishlist", { exact: true })).toBeVisible();
  await choose(page, "Paris");
  await expect(card(page).getByText("What really happened.")).toBeVisible();
});

test("has no accessibility violations while someone writes, or after something was deleted", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "New York");
  await visits(page).first().getByRole("button", { name: "Edit" }).click();
  await from(page, "Year").fill("20");
  await note(page).focus();
  await expect(card(page).getByText("Write the year with four digits.")).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await button(page, "Delete visit").click();
  await expect(card(page).getByText("Visit deleted")).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test.describe("when the browser's storage cannot be opened", () => {
  test.use({ expectedConsole: [/^warning: Browser storage could not be opened/] });

  test("lets someone write all the same, without claiming to save it", async ({ page }) => {
    await page.addInitScript(() => {
      IDBFactory.prototype.open = () => {
        throw new DOMException("Access denied", "SecurityError");
      };
    });
    await page.goto("./");
    await choose(page, "Istanbul");
    await button(page, "Edit").click();
    await note(page).fill("Only for the export.");
    await expect(card(page).getByText("Saved as you type")).toHaveCount(0);
    const end = await endOfList(page);
    await expect(end.getByText("Saved only in this browser")).toHaveCount(0);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      end.getByRole("button", { name: "Export" }).click(),
    ]);
    expect(await readFile(await download.path(), "utf8")).toContain("Only for the export.");
  });
});
