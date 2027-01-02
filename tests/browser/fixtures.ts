import { test as base, expect, type Page } from "@playwright/test";
import { hideChip, slowDownChip } from "./chip";

type Options = { expectedConsole: RegExp[]; routeColour: string; chipTime: number | null };

/**
 * Every test fails on any console message it did not expect, on any request outside the app's own address, and when it
 * would make the app ask Claude, because that costs money. Tests that need an answer give one themselves.
 */
export const test = base.extend<Options & { watch: undefined }>({
  expectedConsole: [[], { option: true }],
  /** How many milliseconds the graphics chip seems to need for the Earth. */
  chipTime: [null, { option: true }],
  /**
   * Nothing on the Earth has this colour. In their own one, which an empty text leaves them, the tests could not tell the
   * routes from foam and rivers.
   */
  routeColour: ["#ff00ff", { option: true }],
  watch: [
    async ({ page, baseURL, expectedConsole, routeColour, chipTime }, use) => {
      await (chipTime === null ? hideChip(page) : slowDownChip(page, chipTime));
      // Only on the globe itself. The lists beside it stay as they are.
      const style = routeColour && `[data-state] { --color-route: ${routeColour} }`;
      await page.addInitScript((style) => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(style);
        document.adoptedStyleSheets = [sheet];
      }, style);
      const problems: string[] = [];
      const report = (text: string) => {
        if (!expectedConsole.some((expected) => expected.test(text))) problems.push(text);
      };
      page.on("console", (message) => {
        const developmentChatter = /React DevTools|\[HMR\]|\[Fast Refresh\]/.test(message.text());
        // Chrome's own remark on a computer without a graphics card, such as the one that publishes the site.
        const aboutSpeed = /GL Driver Message \(OpenGL, Performance/.test(message.text());
        if (!developmentChatter && !aboutSpeed) report(`${message.type()}: ${message.text()}`);
      });
      page.on("pageerror", (error) => report(`uncaught: ${error.message}`));
      page.on("request", (request) => {
        const url = new URL(request.url());
        const isOurs = url.href.startsWith(baseURL as string);
        if (url.protocol.startsWith("http") && !isOurs) report(`request to ${url.href}`);
      });
      // The app on this computer may well have access to Claude.
      if (hasServer(baseURL))
        await page.route("**/api/assistant", (route) => route.fulfill({ json: { isLive: false } }));
      await page.route(/\/api\/(architect|historian)$/, (route) => {
        report("a question for Claude");
        return route.abort();
      });
      await use(undefined);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

/** The published site consists of files only, so nothing there can ask Claude. */
export const hasServer = (baseURL: string | undefined) => new URL(baseURL as string).pathname === "/";

/** The limit for whatever needs several pictures of the globe, one after another. */
export const A_WHILE = process.env.CI ? 90_000 : 20_000;

/** The row of a city, a trip or a year in the list, which an open city hides on a phone. */
export const rowOf = (page: Page, name: string) =>
  page.locator("[data-part=list]").getByRole("button", { name: new RegExp(`^${name}`), includeHidden: true });

/** Changes what the list is about. */
export const openView = (page: Page, name: "Cities" | "Trips" | "Timeline" | "Badges") =>
  page.getByRole("navigation", { name: "Views" }).getByRole("button", { name }).click();

/** Chooses a city from the list. On a phone, an open city takes the list's place and has to be closed first. */
export async function choose(page: Page, name: string) {
  const [row, close] = [rowOf(page, name), page.getByRole("button", { name: "Close" })];
  // Neither is there before the storage has opened.
  await row.or(close).filter({ visible: true }).first().waitFor();
  if (!(await row.isVisible())) await close.click();
  await row.click();
  await expect(card(page).getByRole("heading", { level: 2 })).toHaveText(name);
}

export const searchField = (page: Page) => page.getByRole("searchbox", { name: "Find a city" });
export const results = (page: Page) => page.locator("[data-part=results]");

export async function searchFor(page: Page, text: string) {
  await searchField(page).click();
  await searchField(page).fill(text);
}

/** Opens the first city that the search finds. The list of places has to arrive first. */
export async function openByName(page: Page, name: string) {
  await searchFor(page, name);
  await results(page).getByRole("button", { name }).first().waitFor();
  await page.keyboard.press("Enter");
  await expect(card(page).getByRole("heading", { level: 2 })).toHaveText(name);
}

/** Reads or writes the app's database directly, the way a previous session would have left it. */
export async function withDatabase(page: Page, records: Record<string, unknown[]> = {}) {
  return page.evaluate(async (toStore) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("memory-globe");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const names = [...db.objectStoreNames];
    const tx = db.transaction(names, "readwrite");
    for (const [name, items] of Object.entries(toStore)) for (const item of items) tx.objectStore(name).put(item);
    const counts = await Promise.all(
      names.map(
        (name) =>
          new Promise<[string, number]>((resolve) => {
            const request = tx.objectStore(name).count();
            request.onsuccess = () => resolve([name, request.result]);
          }),
      ),
    );
    await new Promise((resolve) => {
      tx.oncomplete = resolve;
    });
    db.close();
    return Object.fromEntries(counts);
  }, records);
}

/** Everything the app has stored in one of its collections. */
export async function stored(page: Page, name: "cities" | "visits" | "trips" | "wishes") {
  return page.evaluate(
    (collection) =>
      new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const opening = indexedDB.open("memory-globe");
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
          const reading = opening.result.transaction(collection).objectStore(collection).getAll();
          reading.onsuccess = () => resolve(reading.result);
          opening.result.close();
        };
      }),
    name,
  );
}

/** Makes the browser refuse to store anything, as it does when the disk is full. The result ends that. */
export async function refuseToSave(page: Page) {
  await page.evaluate(() => {
    const { put } = IDBObjectStore.prototype;
    Object.assign(window, { allowSaving: () => Object.assign(IDBObjectStore.prototype, { put }) });
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("The disk is full", "QuotaExceededError");
    };
  });
  return () => page.evaluate(() => (window as unknown as { allowSaving: () => void }).allowSaving());
}

/** How the page is divided up, in whole pixels. The globe is as tall as its row, so these have to stay as they are. */
export const rowsOf = (page: Page) =>
  page.locator("main").evaluate((main) =>
    getComputedStyle(main)
      .gridTemplateRows.split(" ")
      .map((row) => Math.round(parseFloat(row))),
  );

/** Whatever sticks out of the column that it stands in. */
export const tooWide = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("header, [data-part=list], section[aria-label^='Selected']")].flatMap((part) => {
      const { left, right } = part.getBoundingClientRect();
      return [...part.querySelectorAll("*:not(svg *, .sr-only)")]
        .map((element) => ({ element, box: element.getBoundingClientRect() }))
        .filter(({ box }) => box.width > 0 && (box.left < left - 0.5 || box.right > right + 0.5))
        .map(({ element }) => `${element.tagName} ${element.textContent.slice(0, 40)}`);
    }),
  );

/**
 * From now on, time only goes by in the app when a test says so. Otherwise a slow computer may miss what only lasts for
 * some seconds. The clock has to be installed before the app is opened.
 */
export async function stopClock(page: Page) {
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 60_000));
}

export const card = (page: Page) => page.getByRole("region", { name: "Selected city" });
export const plate = (page: Page) => page.getByRole("region", { name: "Selected trip" });

export async function openTrip(page: Page, name: string) {
  await openView(page, "Trips");
  await rowOf(page, name).click();
  await expect(plate(page).getByRole("heading", { level: 2 })).toHaveText(name);
}

export { expect };
