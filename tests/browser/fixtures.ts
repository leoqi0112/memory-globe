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
        if (!developmentChatter) report(`${message.type()}: ${message.text()}`);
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
