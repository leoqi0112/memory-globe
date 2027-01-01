import { card, choose, expect, openByName, rowsOf, test } from "./fixtures";

test("shows what to see in a city, where to stay and eat, and what to read and watch", async ({ page }) => {
  await page.goto("./");
  await choose(page, "Istanbul");
  const panel = page.getByRole("region", { name: "Selected city" });
  await expect(panel.getByRole("heading", { level: 3 })).toHaveText([
    ...["Places", "Stays", "Restaurants", "Books", "Films and series"],
  ]);
  for (const [name, address] of [
    ["Google Maps", "https://www.google.com/maps/search/?api=1&query=Istanbul%2C+T%C3%BCrkiye"],
    ["Michelin restaurants", "https://guide.michelin.com/en/tr/istanbul-province/istanbul/restaurants"],
    ["Hagia Sophia", "https://www.google.com/maps/search/?api=1&query=Hagia+Sophia%2C+Istanbul"],
    ["Istanbul: Memories and the City", "https://openlibrary.org/works/OL1019596W"],
    ["Distant", "https://www.themoviedb.org/movie/31026"],
    ["Ethos", "https://www.themoviedb.org/tv/112745"],
  ] as const)
    await expect(panel.getByRole("link", { name, exact: true })).toHaveAttribute("href", address);
  await expect(panel.getByText("Orhan Pamuk, 2003")).toBeVisible();
  await expect(panel.getByText("Last checked in December 2026")).toBeVisible();

  // Another city has its own, and one that the app knows nothing about has only a map.
  await choose(page, "Cairo");
  await expect(panel.getByRole("link", { name: "Michelin hotels" })).toBeVisible();
  await expect(panel.getByText("Orhan Pamuk, 2003")).toHaveCount(0);
  await openByName(page, "Kyoto");
  await expect(panel.getByRole("link")).toHaveText(["Google Maps"]);
  await expect(panel.getByRole("heading", { level: 3 })).toHaveCount(0);
});

test("draws the landmark of a city at the top of its panel", async ({ page }) => {
  await page.goto("./");
  const drawings: string[] = [];
  for (const name of ["Istanbul", "Paris"]) {
    await choose(page, name);
    /** How much of it is covered. */
    const painted = () =>
      card(page)
        .locator("canvas")
        .evaluate((canvas: HTMLCanvasElement) => {
          const [width, height] = [canvas.width || 1, canvas.height || 1];
          // Chrome complains about reading a canvas again and again, unless it is one that is meant for that.
          const copy = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true });
          copy?.drawImage(canvas, 0, 0);
          const colours = copy?.getImageData(0, 0, width, height).data ?? [];
          let covered = 0;
          for (let i = 3; i < colours.length; i += 4) if (colours[i] === 255) covered++;
          return covered / (width * height);
        });
    await expect.poll(painted).toBeGreaterThan(0.15);
    drawings.push(
      await card(page)
        .locator("canvas")
        .evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL()),
    );
  }
  expect(drawings[0]).not.toBe(drawings[1]);
});

test("opens links beside the app, without telling the other site where the visitor came from", async ({ page }) => {
  const context = page.context();
  const referrers: (string | undefined)[] = [];
  // Nothing is really asked of the other site.
  await context.route("https://www.google.com/**", (route) => {
    referrers.push(route.request().headers().referer);
    return route.fulfill({ contentType: "text/html", body: "<title>A map</title>" });
  });
  await page.goto("./");
  await choose(page, "Istanbul");
  const opened = context.waitForEvent("page");
  await page.getByRole("link", { name: "Hagia Sophia" }).click();
  const map = await opened;
  await expect(map).toHaveTitle("A map");
  expect(await map.evaluate(() => [document.referrer, String(window.opener)])).toEqual(["", "null"]);
  expect(referrers).toEqual([undefined]);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Istanbul");

  const links = await page.getByRole("region", { name: "Selected city" }).getByRole("link").all();
  expect(links).toHaveLength(15);
  for (const link of links) {
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noreferrer");
  }
});

test("lets the sheet of a phone cover the globe, by its handle or by scrolling", async ({ page, isMobile }) => {
  test.skip(!isMobile, "on a wide screen the panel has its place beside the globe");
  await page.goto("./");
  await choose(page, "Istanbul");
  const panel = page.getByRole("region", { name: "Selected city" });
  const handle = page.getByRole("button", { name: "Full height" });
  const top = async () => Math.round((await panel.boundingBox())?.y ?? 0);
  const [low, before] = [await top(), await rowsOf(page)];

  await handle.tap();
  await expect(handle).toHaveAttribute("aria-pressed", "true");
  await expect.poll(top).toBe(112);
  expect(await rowsOf(page)).toEqual(before);
  await handle.tap();
  await expect.poll(top).toBe(low);

  const scrollTo = (place: number) =>
    panel.evaluate(
      (element, place) =>
        new Promise((resolve) => {
          element.addEventListener("scroll", () => setTimeout(resolve, 100), { once: true });
          element.scrollTo(0, place);
        }),
      place,
    );
  await scrollTo(200);
  await expect.poll(top).toBe(112);
  // Whoever has made it small again can go back up without losing sight of the globe.
  await handle.dispatchEvent("click");
  await expect.poll(top).toBe(low);
  await scrollTo(100);
  expect(await top()).toBe(low);
  await scrollTo(200);
  await expect.poll(top).toBe(112);
  // The next city starts small again.
  await choose(page, "Paris");
  await expect.poll(top).toBe(low);
  expect(await rowsOf(page)).toEqual(before);
});

test("puts the sections side by side where there is room", async ({ page, isMobile }) => {
  test.skip(isMobile, "a phone is too narrow for that");
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto("./");
  await choose(page, "Istanbul");
  const place = async (name: string) => (await page.getByRole("heading", { name }).boundingBox()) ?? { x: 0, y: 0 };
  const [places, stays] = [await place("Places"), await place("Stays")];
  expect(stays.y).toBe(places.y);
  expect(stays.x).toBeGreaterThan(places.x + 300);
});
