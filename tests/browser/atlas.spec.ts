import { AxeBuilder } from "@axe-core/playwright";
import {
  card,
  choose,
  expect,
  hasServer,
  results,
  rowOf,
  searchField,
  searchFor,
  test,
  withDatabase,
} from "./fixtures";

const summary = "7 visited, 4 on the wishlist, all samples";

const aVisit = (id: string, cityId: string, change: Record<string, unknown> = {}) => ({
  ...{ id: `visit-${id}`, cityId, stopId: null, start: "2025-01-01", end: null, rating: 3 },
  ...{ note: "First light on Marine Drive.", origin: "user" },
  ...{ createdAt: "2026-01-02T03:04:05.000Z", updatedAt: "2026-01-02T03:04:05.000Z" },
  ...change,
});

const aCity = (id: string, name: string) => ({
  ...{ id, name, region: null, country: null, countryCode: null, lat: 10, lng: 10 },
  ...{ source: "place-list", addedAt: "2026-01-02T03:04:05.000Z" },
});

test("lists the 12 cities with what has been recorded about each", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(12);
  await expect(page.getByRole("button", { name: "Istanbul Türkiye Visited 2024" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Tokyo Japan Wishlist Planned 2027" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Seoul South Korea Planned 2027", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "New York United States Wishlist Visited 2024" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sydney Australia Visited", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mumbai India", exact: true })).toBeVisible();
});

test("shows a chosen city and its record", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();

  await choose(page, "Istanbul");
  await expect(rowOf(page, "Istanbul")).toHaveAttribute("aria-current", "true");
  await expect(page.getByRole("heading", { name: "Istanbul" })).toBeInViewport();
  await expect(page.getByText("41.01° N, 28.96° E")).toBeVisible();
  await expect(page.getByText(/11\s–\s16 October 2024/)).toBeVisible();
  await expect(page.getByText("Rated 5 out of 5")).toBeVisible();
  await expect(page.getByText("Stop 3 of 4 on London to Cairo")).toBeVisible();

  await choose(page, "Tokyo");
  await expect(rowOf(page, "Istanbul")).not.toHaveAttribute("aria-current");
  await expect(page.getByRole("heading", { name: "Tokyo" })).toBeInViewport();
  await expect(page.getByText(/^Stop 2 of 4 on Across the Pacific\s*Planned for April\s–\sMay 2027$/)).toBeVisible();
});

test("changes everything at once for someone who has asked for less movement", async ({ page }) => {
  await page.goto("./");
  await choose(page, "Paris");
  await card(page).getByRole("button", { name: "Edit" }).click();
  const slow = await page.evaluate(() =>
    [...document.querySelectorAll("main, main *")]
      .filter((element) => getComputedStyle(element).transitionProperty !== "none")
      .map(({ outerHTML }) => outerHTML.slice(0, 200)),
  );
  expect(slow).toEqual([]);
});

test("shows how many stars a visit has, also in the colours that someone has chosen for their whole system", async ({
  page,
}) => {
  await page.goto("./");
  await choose(page, "Paris");
  const rating = page.getByText("Rated 4 out of 5").locator("..");
  /** How strongly each star stands out from the page, from 0 to 255. */
  const stars = () =>
    rating.locator("svg").evaluateAll((all) =>
      all.map((star) => {
        const shadeOf = (colour: string) => Number(colour.match(/\d+/)?.[0]);
        const page = shadeOf(getComputedStyle(document.documentElement).backgroundColor);
        const { color, opacity } = getComputedStyle(star);
        return Math.abs(shadeOf(color) - page) * Number(opacity);
      }),
    );
  for (const forcedColors of ["none", "active"] as const) {
    await page.emulateMedia({ forcedColors, colorScheme: "light" });
    const [missing = 0, ...given] = (await stars()).toReversed();
    expect(given).toHaveLength(4);
    expect(Math.min(...given), forcedColors).toBeGreaterThan(200);
    expect(missing, forcedColors).toBeLessThan(70);
  }
});

test("draws stronger lines for someone who has asked for more contrast", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  const line = () =>
    page
      .locator("header")
      .first()
      .evaluate((header) => Number(getComputedStyle(header).borderTopColor.match(/\d+/)?.[0]));
  const usual = await line();
  await page.emulateMedia({ contrast: "more" });
  expect(await line()).toBeGreaterThan(usual + 50);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("tells which cities a trip without a date will lead to", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  const someday = {
    ...{ id: "trip-someday", name: "Someday", status: "planned", start: null, end: null, notes: "", origin: "user" },
    ...{ createdAt: "2026-01-02T03:04:05.000Z", updatedAt: "2026-01-02T03:04:05.000Z" },
    stops: ["Q1156", "Q3130"].map((cityId) => ({ id: `stop-${cityId}`, cityId })),
  };
  await withDatabase(page, { trips: [someday] });
  await page.reload();
  await expect(page.getByRole("button", { name: "Sydney Australia Planned Visited", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Mumbai India Planned", exact: true }).click();
  await expect(page.getByText(/^Stop 1 of 2 on Someday\s*Planned$/)).toBeVisible();
});

test("closes a city and returns to its row in the list", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  for (const name of ["New York", "Paris", "Cairo", "Sydney"]) {
    await choose(page, name);
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(0);
    await expect(rowOf(page, name)).toBeFocused();
    await expect(rowOf(page, name)).toBeInViewport({ ratio: 1 });
    await expect(rowOf(page, name)).not.toHaveAttribute("aria-current");
  }
});

test("works from the keyboard alone", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(searchField(page)).toBeFocused();
  for (const name of ["Cities", "Trips", "Timeline", "Badges", "Visited", "Wishlist", "Planned"]) {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name, exact: true })).toBeFocused();
  }
  // The whole list is one stop, and the arrow keys lead from row to row.
  await page.keyboard.press("Tab");
  await expect(rowOf(page, "Buenos Aires")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(rowOf(page, "Cairo")).toBeFocused();
  await page.keyboard.press("End");
  const tokyo = rowOf(page, "Tokyo");
  await expect(tokyo).toBeFocused();
  await expect(tokyo).toBeInViewport({ ratio: 1 });
  expect(await tokyo.evaluate((button) => getComputedStyle(button).outlineStyle)).toBe("solid");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Tokyo" })).toBeInViewport();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Tokyo" })).toHaveCount(0);
  await expect(tokyo).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("button", { name: "Planned", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(tokyo).toBeFocused();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowUp");
  await expect(searchField(page)).toBeFocused();
});

test("closes what is open with Escape, even if nothing has the focus", async ({ page }) => {
  await page.goto("./");
  await choose(page, "Paris");
  await expect(page.getByRole("heading", { name: "Paris" })).toBeVisible();
  // In Safari, it is already enough to click a button.
  await page.getByText(summary).click();
  await expect(page.locator("body")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Paris" })).toHaveCount(0);
});

test("keeps the atlas between visits and adds the samples only once", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  const first = await withDatabase(page);
  expect(first).toEqual({ cities: 0, settings: 1, trips: 2, visits: 8, wishes: 4 });

  await page.reload();
  await expect(page.getByText(summary)).toBeVisible();
  expect(await withDatabase(page)).toEqual(first);
});

test("puts a visit on 1 January in the right year, west of Greenwich", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  await withDatabase(page, { visits: [aVisit("mine", "Q1156")] });
  await page.reload();
  const mumbai = page.getByRole("button", { name: "Mumbai India Visited 2025" });
  await mumbai.click();
  await expect(page.getByText("1 January 2025")).toBeVisible();
});

test("mentions entries it cannot show, and leaves them in place", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  await withDatabase(page, { visits: [{ id: "visit-damaged" }, aVisit("nowhere", "Q404")] });
  await page.reload();
  await expect(page.getByText("2 saved entries could not be shown. Nothing was deleted.")).toBeVisible();
  await expect(page.getByText("7 visited, 4 on the wishlist, some samples")).toBeVisible();
  expect(await withDatabase(page)).toMatchObject({ visits: 10 });
});

test("scrolls the list but never the page, however many cities there are", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  const added = Array.from({ length: 40 }, (_, n) => aCity(`Q${9000 + n}`, `Somewhere ${n}`));
  await withDatabase(page, { cities: added, visits: added.map(({ id }) => aVisit(id, id)) });
  await page.reload();
  await expect(page.getByRole("listitem")).toHaveCount(52);

  const list = (await page.getByRole("list").locator("..").boundingBox()) as { x: number; y: number; height: number };
  expect(list.height).toBeGreaterThan(200);
  // Below the last city is what can be done with all of them together.
  const last = page.locator("[data-part=list]").getByRole("button").last();
  await expect(last).not.toBeInViewport();
  await page.mouse.move(list.x + 40, list.y + 40);
  await page.mouse.wheel(0, 5000);
  await expect(last).toBeInViewport({ ratio: 1 });
  expect(await page.locator("main").evaluate((main) => main.scrollTop)).toBe(0);
  const { content, shown, offset } = await page.evaluate(() => ({
    content: document.documentElement.scrollHeight,
    shown: document.documentElement.clientHeight,
    offset: window.scrollY,
  }));
  expect({ content, offset }).toEqual({ content: shown, offset: 0 });
});

test("opens every city at the top of its record", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  const note = "A long day, written down in full. ".repeat(60);
  await withDatabase(page, { visits: [aVisit("1", "Q1156", { note }), aVisit("2", "Q8684", { note })] });
  await page.reload();

  const details = page.getByRole("region", { name: "Selected city" });
  await choose(page, "Mumbai");
  await details.evaluate((panel) => panel.scrollTo(0, panel.scrollHeight));
  await expect(page.getByRole("heading", { name: "Mumbai" })).not.toBeInViewport();
  await expect(page.getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
  await choose(page, "Seoul");
  await expect(page.getByRole("heading", { name: "Seoul" })).toBeInViewport({ ratio: 1 });
});

test("tells screen readers which city was chosen", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  // They announce a change to an element they already know, so it has to be the same one throughout.
  const announcer = await page.locator("main > p[role=status]").elementHandle();
  for (const name of ["Cairo", "Paris"]) {
    await choose(page, name);
    expect(await announcer?.evaluate((element) => [element.isConnected, element.textContent])).toEqual([true, name]);
  }
});

test("draws accented letters whole instead of assembling them from loose accents", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  const names = ["Świętochłowice", "Źródła", "Ōtsu", "Rīga", "Vĩnh Long", "Đà Nẵng", "Iğdır"];
  await withDatabase(page, { cities: names.map((name, n) => aCity(`Q${9000 + n}`, name)) });
  await page.reload();

  const devtools = await page.context().newCDPSession(page);
  await devtools.send("DOM.enable");
  await devtools.send("CSS.enable");
  for (const name of names) {
    await choose(page, name);
    await page.evaluate(() => document.fonts.ready);
    const { root } = await devtools.send("DOM.getDocument");
    const { nodeId } = await devtools.send("DOM.querySelector", { nodeId: root.nodeId, selector: "h2" });
    const { fonts } = await devtools.send("CSS.getPlatformFontsForNode", { nodeId });
    const glyphs = fonts.reduce((sum, font) => sum + font.glyphCount, 0);
    expect(fonts.every((font) => font.isCustomFont)).toBe(true);
    // A space at the end of a line is not drawn.
    expect([name.length, name.replace(" ", "").length], name).toContain(glyphs);
  }
});

test("never breaks a city's name in the middle of a word", async ({ page, isMobile }) => {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  // Khammam has few letters, but wide ones.
  const names = ["Thiruvananthapuram", "Khammam", "Mönchengladbach", "Sri Jayawardenepura Kotte"];
  await withDatabase(page, { cities: names.map((name, n) => aCity(`Q${9000 + n}`, name)) });
  await page.reload();
  for (const name of names) {
    await choose(page, name);
    const heading = page.getByRole("heading", { name });
    for (const width of isMobile ? [320, 390] : [768, 1024, 1440, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await heading.evaluate(brokenWords), `at ${width}px`).toEqual([]);
    }
  }
});

test("keeps the names of cities whole when text is set to twice its size", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const names = ["Buenos Aires", "Mexico City", "New York"];
  for (const name of names) expect(await page.getByText(name, { exact: true }).evaluate(brokenWords)).toEqual([]);
  for (const name of names) {
    await choose(page, name);
    // The landmark beside it makes room for it.
    expect(await page.getByRole("heading", { name }).evaluate(brokenWords)).toEqual([]);
  }
});

/** The words in an element's text that continue on another line. */
function brokenWords(element: Element): string[] {
  const text = element.firstChild as Text;
  return [...text.data.matchAll(/\S+/g)].flatMap(({ 0: word, index }) => {
    const range = document.createRange();
    range.setStart(text, index);
    range.setEnd(text, index + word.length);
    return range.getClientRects().length > 1 ? [word] : [];
  });
}

test("shows both the city and its row in a very short window", async ({ page }) => {
  for (const [width, height] of [
    [320, 256],
    [360, 197],
    [844, 390],
    [720, 395],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("./");
    await expect(page.getByText(summary)).toBeVisible();
    await choose(page, "New York");
    await expect(page.getByRole("heading", { name: "New York" })).toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(rowOf(page, "New York")).toBeInViewport({ ratio: 1 });
  }
});

test.describe("when the browser's storage cannot be opened", () => {
  test.use({ expectedConsole: [/^warning: Browser storage could not be opened/] });

  test("says so and still works", async ({ page }) => {
    await page.addInitScript(() => {
      IDBFactory.prototype.open = () => {
        throw new DOMException("Access denied", "SecurityError");
      };
    });
    await page.goto("./");
    await expect(
      page.getByText(/^This browser's storage could not be opened, so nothing you do here will be saved\./),
    ).toBeVisible();
    await page.getByRole("button", { name: /^Istanbul/ }).click();
    await expect(page.getByText("Rated 5 out of 5")).toBeVisible();
  });
});

test("shows the list after a while even if the browser's storage never answers", async ({ page }) => {
  await page.addInitScript(() => {
    const { open } = IDBFactory.prototype;
    IDBFactory.prototype.open = function (name) {
      const request = open.call(this, name);
      for (const type of ["success", "upgradeneeded"])
        request.addEventListener(type, (event) => event.stopImmediatePropagation());
      return request;
    };
  });
  await page.goto("./");
  await expect(page.getByText("Opening your atlas")).toBeVisible();
  await expect(rowOf(page, "Cairo")).toBeHidden();
  await expect(rowOf(page, "Cairo")).toBeVisible();
  await choose(page, "Cairo");
});

test.describe("when a newer version of the app saved the atlas", () => {
  test.use({ expectedConsole: [/^warning: This atlas was saved by a newer version/] });

  test("lets go of the database, then leaves it alone and explains", async ({ page }) => {
    await page.goto("./");
    await expect(page.getByText(summary)).toBeVisible();
    await page.evaluate(
      () =>
        new Promise<void>((resolve, reject) => {
          const request = indexedDB.open("memory-globe", 99);
          request.onblocked = () => reject(new Error("the open tab did not let go"));
          request.onerror = () => reject(request.error);
          request.onsuccess = () => {
            request.result.close();
            resolve();
          };
        }),
    );
    await page.reload();
    await expect(page.getByText(/This atlas was saved by a newer version of Memory Globe/)).toBeVisible();
    await expect(page.getByText(/visited/i)).toHaveCount(0);
    expect(await withDatabase(page)).toEqual({ cities: 0, settings: 1, trips: 2, visits: 8, wishes: 4 });
  });
});

test("has no accessibility violations, whether it shows the list, a city or the results of a search", async ({
  page,
}) => {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "Wishlist", exact: true }).click();
  await page.getByRole("button", { name: /^New York/ }).click();
  await expect(page.getByRole("heading", { name: "New York" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Books" })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await searchFor(page, "ro");
  await expect(results(page).getByRole("button", { name: "Rome Italy" })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("keeps the filters under the finger, however few cities pass", async ({ page, isMobile }) => {
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  const phones = [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 820, height: 1180 },
  ];
  for (const size of isMobile ? phones : [{ width: 1024, height: 700 }]) {
    await page.setViewportSize(size);
    for (const name of ["Wishlist", "Planned", "Visited"]) {
      const filter = page.getByRole("button", { name, exact: true });
      const before = await filter.boundingBox();
      await filter.click();
      await expect(filter).toHaveAttribute("aria-pressed", "true");
      expect(await filter.boundingBox(), `${name} at ${size.width} x ${size.height}`).toEqual(before);
    }
  }
});

test("never scrolls sideways, down to the narrowest phones", async ({ page }) => {
  for (const width of [320, 375, 768, 1023, 1024, 1280]) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto("./");
    await expect(page.getByText(summary)).toBeVisible();
    /** Everything that sticks out of the card it belongs to, at the side. */
    const tooWide = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("header, [data-part], section[aria-label='Selected city']")].flatMap((card) => {
          const { left, right } = card.getBoundingClientRect();
          return [...card.querySelectorAll("*:not(svg *, .sr-only)")]
            .map((element) => ({ element, box: element.getBoundingClientRect() }))
            .filter(({ box }) => box.width > 0 && (box.left < left - 0.5 || box.right > right + 0.5))
            .map(({ element }) => `${element.tagName} ${element.textContent.slice(0, 40)}`);
        }),
      );
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `at ${width}px`).toBeLessThanOrEqual(width);
    expect(await tooWide(), `the list at ${width}px`).toEqual([]);
    const filters = await page.getByRole("group", { name: "Show only" }).getByRole("button").all();
    const heights = await Promise.all(filters.map(async (filter) => (await filter.boundingBox())?.y));
    expect(new Set(heights).size, `rows of filters at ${width}px`).toBe(1);
    await page.getByRole("button", { name: /^New York/ }).click();
    expect(await tooWide(), `a city at ${width}px`).toEqual([]);
    await page.getByRole("button", { name: "Edit" }).first().click();
    expect(await tooWide(), `the fields of a visit at ${width}px`).toEqual([]);
    await searchFor(page, "united");
    await expect(results(page).getByRole("listitem")).toHaveCount(10);
    expect(await tooWide(), `the search at ${width}px`).toEqual([]);
  }
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the list of cities is already in the page, and a sentence says what is missing", async ({ page }) => {
    await page.goto("./");
    await expect(page.getByRole("listitem")).toHaveCount(12);
    await expect(page.getByRole("button", { name: "Buenos Aires Argentina" })).toBeVisible();
    // Nothing that could not work.
    await expect(searchField(page)).toBeHidden();
    await expect(page.getByRole("button", { name: "Visited" })).toBeHidden();
    // Playwright leaves <noscript> out when it searches by text.
    await expect(page.locator("noscript p")).toBeInViewport();
  });
});

test("works without the functions that browsers gained after Safari 16.4 and Chrome 111", async ({ page }) => {
  await page.addInitScript(() => {
    const newer: [object, string[]][] = [
      [Map, ["groupBy"]],
      [Object, ["groupBy"]],
      [Array, ["fromAsync"]],
      [Promise, ["withResolvers", "try"]],
      [URL, ["canParse", "parse"]],
      [Set.prototype, ["union", "intersection", "difference", "isSubsetOf", "isSupersetOf", "isDisjointFrom"]],
      [Object.getPrototypeOf(Object.getPrototypeOf([].values())), ["map", "filter", "take", "drop", "toArray", "some"]],
    ];
    for (const [owner, names] of newer) for (const name of names) Reflect.deleteProperty(owner, name);
  });
  await page.goto("./");
  await expect(page.getByText(summary)).toBeVisible();
  await page.getByRole("button", { name: /^Istanbul/ }).click();
  await expect(page.getByText("Rated 5 out of 5")).toBeVisible();
});

test("localhost leads to the one address that holds the journal", async ({ request, baseURL }) => {
  test.skip(!hasServer(baseURL), "the published site has no server that could redirect");
  const response = await request.get("/?from=bookmark", { headers: { host: "localhost:3000" }, maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(new URL(response.headers().location ?? "").href).toBe("http://127.0.0.1:3000/?from=bookmark");
});
