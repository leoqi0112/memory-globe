import { test as base, expect, type Page } from "@playwright/test";

/** Every test fails on any console message it did not expect, and on any request outside the app's own address. */
export const test = base.extend<{ expectedConsole: RegExp[]; watch: undefined }>({
  expectedConsole: [[], { option: true }],
  watch: [
    async ({ page, baseURL, expectedConsole }, use) => {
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
      await use(undefined);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

/** The limit for whatever needs several pictures of the globe, one after another. */
export const A_WHILE = process.env.CI ? 90_000 : 20_000;

export const rowOf = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^${name}`), includeHidden: true });

/** Chooses a city from the list. On a phone, an open city takes the list's place and has to be closed first. */
export async function choose(page: Page, name: string) {
  const [row, close] = [rowOf(page, name), page.getByRole("button", { name: "Close" })];
  // Neither is there before the storage has opened.
  await row.or(close).filter({ visible: true }).first().waitFor();
  if (!(await row.isVisible())) await close.click();
  await row.click();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(name);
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
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(name);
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

export { expect };
