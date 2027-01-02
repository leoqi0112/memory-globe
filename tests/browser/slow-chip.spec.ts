import type { Page } from "@playwright/test";
import sharp from "sharp";
import { setChipTime, takeOrders } from "./chip";
import { A_WHILE, choose, expect, openView, rowOf, test } from "./fixtures";
import {
  dots,
  expectDotInPlace,
  expectStillness,
  LOST_LAYERS,
  middleOfFreeSpace,
  openAtlas,
  skipWithoutGraphics,
  takeGraphics,
} from "./on-globe";

/**
 * How many dots the Earth has each time it is drawn from now on. The last time it has all of them, and then nothing happens
 * for a second. On a slow computer, a second can also pass from one picture to the next.
 */
async function earthsUntilRest(page: Page) {
  const earths: number[] = [];
  const isAtRest = async () => {
    await page.waitForTimeout(1000);
    const { earth } = await takeOrders(page);
    earths.push(...earth);
    return earth.length === 0 && earths.at(-1) === 1;
  };
  await expect.poll(isAtRest, { intervals: [0], timeout: A_WHILE }).toBe(true);
  return earths;
}

/** Changes what the globe shows, but not the Earth itself. */
const filter = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();

test.describe("on a slow graphics chip", () => {
  test.use({ chipTime: 60, reducedMotion: "no-preference" });

  test.beforeEach(async ({ page }) => {
    await openAtlas(page);
    // At first the globe turns. That tells the app how slow the chip is, and it leaves the globe where it is.
    await expectStillness(page);
    await takeOrders(page);
  });

  test("flies with fewer dots, and draws the Earth in full once it is there", async ({ page }) => {
    await choose(page, "Sydney");
    const onTheWay = (await earthsUntilRest(page)).slice(0, -1);
    expect(onTheWay.length).toBeGreaterThan(0);
    expect(Math.max(...onTheWay)).toBeLessThan(0.7);
    await expectDotInPlace(page);
  });

  test("has a clean edge around the Earth even then", async ({ page }) => {
    await skipWithoutGraphics(page);
    await choose(page, "Sydney");
    const png = await page.screenshot({ clip: (await page.locator(".globe-space").boundingBox()) ?? undefined });
    const { earth } = await takeOrders(page);
    expect(Math.max(...earth)).toBeLessThan(1);
    const { data, info } = await sharp(png).greyscale().raw().toBuffer({ resolveWithObject: true });
    const rows = Array.from({ length: info.height }, (_, y) => data.subarray(y * info.width, (y + 1) * info.width));
    const isSpace = (light: number) => light < 18;
    const fromOutside = rows.map((row) => row.subarray(row.findIndex((light) => !isSpace(light))));
    // Where the globe begins, it goes on. Only the routes of some trips rise above its edge here and there.
    const strays = fromOutside.filter((row) => row.length > 1 && row.subarray(0, 8).some(isSpace));
    expect(fromOutside.filter((row) => row.length > 1).length).toBeGreaterThan(200);
    expect(strays.length).toBeLessThan(0.08 * rows.length);
  });

  test("does not draw the Earth again for a mouse, or for other marks on it", async ({ page }) => {
    const { x, y } = await middleOfFreeSpace(page);
    await page.mouse.move(x - 80, y);
    await page.mouse.move(x, y + 40, { steps: 5 });
    await filter(page, "Planned");
    await expect.poll(async () => (await dots(page)).length).toBe(0);
    const { earth, others } = await takeOrders(page);
    expect(others).toBeGreaterThan(0);
    expect(earth).toEqual([]);
  });

  test("lets a plane fly over an Earth that stays as it is", async ({ page }) => {
    await openView(page, "Trips");
    await rowOf(page, "London to Cairo").click();
    // When the camera has arrived, the plane still has a long way to go.
    await expect.poll(async () => (await takeOrders(page)).earth.at(-1), { intervals: [50], timeout: A_WHILE }).toBe(1);
    const earths: number[] = [];
    let others = 0;
    const flyOn = async () => {
      await page.waitForTimeout(500);
      const orders = await takeOrders(page);
      earths.push(...orders.earth);
      others += orders.others;
      return others;
    };
    await expect.poll(flyOn, { intervals: [0], timeout: A_WHILE }).toBeGreaterThan(5);
    expect(earths).toEqual([]);
  });

  test("goes along with a plane in fewer dots, however late a picture comes", async ({ page }) => {
    await openView(page, "Trips");
    await rowOf(page, "Across the Pacific").click();
    // No side of the globe shows that whole trip. By now, the camera has arrived where it begins, and the plane flies.
    await page.waitForTimeout(3000);
    await takeOrders(page);
    await page.evaluate(() => {
      const end = performance.now() + 500;
      while (performance.now() < end);
    });
    const earths: number[] = [];
    const drawn = async () => earths.push(...(await takeOrders(page)).earth);
    await expect.poll(drawn, { timeout: A_WHILE }).toBeGreaterThan(0);
    expect(Math.max(...earths)).toBeLessThan(0.7);
  });

  test("has all of its dots again once the chip is fast", async ({ page }) => {
    await skipWithoutGraphics(page);
    await setChipTime(page, 1);
    await choose(page, "Sydney");
    await expectDotInPlace(page);
    await takeOrders(page);
    await choose(page, "Cape Town");
    await expectDotInPlace(page);
    const { earth } = await takeOrders(page);
    // At least one on the way, and one at the end. How many there are depends on what else the computer has to do.
    expect(earth.length).toBeGreaterThan(1);
    expect(Math.min(...earth)).toBe(1);
  });
});

test.describe("on a graphics chip that becomes slow", () => {
  test.use({ chipTime: 1, expectedConsole: [LOST_LAYERS] });

  /** Shows a city, and then makes the chip slow. The result tells how many parts of the picture have changed since. */
  async function slowDownAt(page: Page, city: string) {
    const pictureNow = async () => {
      const clip = (await page.locator(".globe-space").boundingBox()) ?? undefined;
      return sharp(await page.screenshot({ clip }))
        .removeAlpha()
        .raw()
        .toBuffer();
    };
    await openAtlas(page);
    await choose(page, city);
    await expectStillness(page);
    const before = await pictureNow();
    await setChipTime(page, 60);
    await page.getByRole("region", { name: /^Globe/ }).focus();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press(i % 2 ? "ArrowLeft" : "ArrowRight");
      await page.waitForTimeout(100);
    }
    await choose(page, city);
    await expectStillness(page);
    await earthsUntilRest(page);
    return async () => {
      const now = await pictureNow();
      // Under the light of a route, smooth edges may look a little different.
      return before.filter((part, i) => Math.abs(part - (now[i] as number)) > 20).length;
    };
  }

  test("looks the same, although the Earth is not drawn for every picture any more", async ({ page, isMobile }) => {
    test.skip(isMobile, "on a phone, an open city covers the filters");
    const changed = await slowDownAt(page, "Istanbul");
    await filter(page, "Planned");
    await expect.poll(changed).toBeGreaterThan(1000);
    await filter(page, "Planned");
    await expect.poll(changed).toBe(0);
    // All of that was seen without a new Earth.
    expect((await takeOrders(page)).earth).toEqual([]);
  });

  test("keeps no Earth from a window of another size, or from before the graphics were gone", async ({ page }) => {
    const changed = await slowDownAt(page, "Istanbul");
    const { width, height } = page.viewportSize() as { width: number; height: number };
    await page.setViewportSize({ width: width - 60, height: height - 100 });
    await earthsUntilRest(page);
    await expectDotInPlace(page);
    await page.setViewportSize({ width, height });
    await expect.poll(changed, { timeout: A_WHILE }).toBe(0);

    const giveBack = await takeGraphics(page);
    await giveBack();
    await expectStillness(page);
    await expect.poll(changed, { timeout: A_WHILE }).toBe(0);
  });
});
