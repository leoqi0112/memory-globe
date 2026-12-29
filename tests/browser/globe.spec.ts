import type { Page } from "@playwright/test";
import { choose, expect, rowOf, test } from "./fixtures";

type Point = { x: number; y: number };

async function openAtlas(page: Page) {
  await page.goto("./");
  await expect(page.locator("[data-state]")).toHaveAttribute("data-state", "ready");
}

const overlays = (page: Page) => [
  page.locator("header"),
  page.locator("[data-part=list]"),
  page.getByRole("region", { name: "Selected city" }),
];

/**
 * To the browser, the globe is one picture, so the tests look at that picture. This finds the dots of the visited
 * cities in it, where the name next to each one is, and which one has the lines of the chosen city around it. It also
 * finds the stars of the wishlist and counts the pixels of the land, the ice, the beaches, the coast, the islets and
 * the shadow.
 */
async function look(page: Page) {
  const png = await page.screenshot({ scale: "css", mask: overlays(page), maskColor: "#000000" });
  return page.evaluate(
    async (data) => {
      const image = new Image();
      image.src = data;
      await image.decode();
      const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
      const context = canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, image.width, image.height).data;

      const theme = getComputedStyle(document.documentElement);
      const read = (name: string) => {
        context.fillStyle = theme.getPropertyValue(`--color-${name}`);
        context.fillRect(0, 0, 1, 1);
        return [...context.getImageData(0, 0, 1, 1).data.subarray(0, 3)];
      };
      const [visited, wished, ink, paper] = [read("visited"), read("wished"), read("ink"), read("paper")] as const;
      const [land, ice, beach, shade] = [read("land"), read("ice"), read("beach"), read("shade")] as const;
      const [sea, shallows] = [read("sea"), read("shallows")] as const;
      const shadow = land.map((value, i) => (value * (shade[i] as number)) / 255);

      /** Whether a pixel has nearly this colour. The edges of everything are mixed with what lies next to them. */
      const is = (colour: number[], x: number, y: number, tolerance = 40) => {
        const start = (Math.round(y) * image.width + Math.round(x)) * 4;
        return colour.every((value, i) => Math.abs((pixels[start + i] ?? 0) - value) < tolerance);
      };

      /** The middle of every spot of this colour that is no larger than a mark. */
      const spotsOf = (colour: number[]) => {
        const found: { x: number; y: number; size: number }[] = [];
        for (let y = 0; y < image.height; y++)
          for (let x = 0; x < image.width; x++) {
            if (!is(colour, x, y)) continue;
            const near = found.find((spot) => Math.hypot(spot.x - x, spot.y - y) < 9);
            if (!near) found.push({ x, y, size: 1 });
            else {
              near.size++;
              near.x += (x - near.x) / near.size;
              near.y += (y - near.y) / near.size;
            }
          }
        return found.filter(({ size }) => size > 12);
      };

      const seen = { land: 0, ice: 0, beach: 0, coast: 0, islets: 0, shadow: 0 };
      for (let y = 7; y < image.height - 7; y++)
        for (let x = 7; x < image.width - 7; x++) {
          if (is(land, x, y, 5)) seen.land++;
          if (is(ice, x, y, 2)) seen.ice++;
          if (is(beach, x, y, 12)) seen.beach++;
          if (is(shadow, x, y, 5)) seen.shadow++;
          // Something dark with sand on one side and shallows on the other.
          const isDark = (pixels[(y * image.width + x) * 4 + 1] as number) < 150;
          if (isDark && [3, -3].some((step) => is(beach, x + step, y) && is(shallows, x - step, y))) seen.coast++;
          // Shallows by themselves in the open sea.
          if (is(shallows, x, y, 12) && [7, -7].every((step) => is(sea, x + step, y, 12) && is(sea, x, y + step, 12)))
            seen.islets++;
        }

      const dots = spotsOf(visited).map((dot) => {
        /** Counts the pixels of letters: ink with white right beside it. */
        const lettersFrom = (left: number) => {
          let letters = 0;
          for (let y = dot.y - 7; y < dot.y + 7; y++)
            for (let x = left; x < left + 45; x++)
              if (is(ink, x, y) && (is(paper, x - 2, y) || is(paper, x + 2, y))) letters++;
          return letters;
        };
        const [right, left] = [lettersFrom(dot.x + 15), lettersFrom(dot.x - 60)];
        const lines = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4).filter((angle) =>
          is(ink, dot.x + 19 * Math.cos(angle), dot.y + 19 * Math.sin(angle)),
        );
        return {
          x: dot.x,
          y: dot.y,
          name: Math.max(right, left) > 40 ? { x: dot.x + (right > left ? 36 : -36), y: dot.y } : null,
          chosen: lines.length > 6,
        };
      });
      return { dots, stars: spotsOf(wished).length, ...seen };
    },
    `data:image/png;base64,${png.toString("base64")}`,
  );
}

const dots = async (page: Page) => (await look(page)).dots;

/** The middle of the part of the window that no overlay covers. */
async function middleOfFreeSpace(page: Page): Promise<Point> {
  const window = page.viewportSize() as { width: number; height: number };
  const [header, list, panel] = await Promise.all(
    overlays(page).map(async (overlay) => ((await overlay.isVisible()) ? overlay.boundingBox() : null)),
  );
  const sheet = list ?? panel;
  if (!header || !sheet) throw new Error("the page has no header or no list");
  // Side by side on a wide screen, where a line two pixels wide follows the list, or one above the other on a phone.
  return sheet.width < window.width
    ? { x: (sheet.x + sheet.width + 2 + (list && panel ? panel.x : window.width)) / 2, y: window.height / 2 }
    : { x: window.width / 2, y: (header.height + sheet.y) / 2 };
}

const picture = (page: Page) => page.screenshot({ mask: overlays(page) });

/** Waits until the globe looks the same half a second later. */
async function expectStillness(page: Page) {
  await expect
    .poll(async () => {
      const before = await picture(page);
      await page.waitForTimeout(500);
      return before.equals(await picture(page));
    })
    .toBe(true);
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Waits until the chosen city, one that was visited, is exactly in the middle of the free space. */
async function expectDotInTheMiddle(page: Page) {
  await expect
    .poll(async () => {
      const [middle, found] = await Promise.all([middleOfFreeSpace(page), dots(page)]);
      return found.filter(({ chosen }) => chosen).map((dot) => distance(dot, middle) < 2);
    })
    .toEqual([true]);
}

/** Cairo's dot on the globe while Istanbul is open: the southernmost one in sight. */
async function findCairo(page: Page) {
  await choose(page, "Istanbul");
  await expectDotInTheMiddle(page);
  const [southernmost] = (await dots(page)).sort((a, b) => b.y - a.y);
  if (!southernmost) throw new Error("there is no dot in sight");
  return southernmost;
}

test("marks the visited cities on the globe and names them", async ({ page }) => {
  await openAtlas(page);
  // New York, London, Paris, Istanbul, Cairo and Cape Town. On a phone, London and Paris run together.
  await expect.poll(async () => (await dots(page)).length).toBeGreaterThanOrEqual(5);
  expect((await dots(page)).length).toBeLessThanOrEqual(6);
  await expect.poll(async () => (await dots(page)).filter(({ name }) => name).length).toBeGreaterThanOrEqual(4);
});

test("draws land, ice, coasts and islets, the shadow, and a star for each city on the wishlist", async ({ page }) => {
  await openAtlas(page);
  // New York and Buenos Aires. Mexico City lies so close to the edge that it only shows on a phone.
  await expect.poll(async () => (await look(page)).stars).toBeGreaterThanOrEqual(2);
  const { stars, land, ice, beach, coast, islets, shadow } = await look(page);
  expect(stars).toBeLessThanOrEqual(3);
  expect(land).toBeGreaterThan(10_000);
  expect(ice).toBeGreaterThan(150);
  expect(beach).toBeGreaterThan(400);
  expect(coast).toBeGreaterThan(200);
  expect(islets).toBeGreaterThan(50);
  expect(shadow).toBeGreaterThan(2000);
});

test("brings a chosen city to the middle of the free space, also after the window has changed", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Istanbul");
  await expectDotInTheMiddle(page);
  expect((await dots(page)).find(({ chosen }) => chosen)?.name).toBeTruthy();

  await choose(page, "Sydney");
  await expectDotInTheMiddle(page);
  for (const size of [
    { width: 844, height: 390 },
    { width: 390, height: 844 },
    { width: 1100, height: 700 },
  ]) {
    await page.setViewportSize(size);
    await expectDotInTheMiddle(page);
  }
});

for (const part of ["dot", "name"])
  test(`opens a city by its ${part} on the globe, in the panel that is already there`, async ({ page, hasTouch }) => {
    await openAtlas(page);
    const cairo = await findCairo(page);
    const panel = await page.getByRole("region", { name: "Selected city" }).elementHandle();
    // A fingertip rarely hits the middle of the dot.
    const { x, y } = part === "name" ? (cairo.name as Point) : { x: cairo.x + 12, y: cairo.y + 12 };
    if (hasTouch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Cairo");
    await expectDotInTheMiddle(page);
    expect(await panel?.evaluate((element) => element.isConnected)).toBe(true);
  });

test("brings the row of a city that is chosen on the globe into view", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 420 });
  await openAtlas(page);
  const cairo = await findCairo(page);
  await rowOf(page, "Tokyo").scrollIntoViewIfNeeded();
  await expect(rowOf(page, "Cairo")).not.toBeInViewport();
  await page.mouse.click(cairo.x, cairo.y);
  await expect(rowOf(page, "Cairo")).toBeInViewport({ ratio: 1 });
});

test("does not open a city when the globe is only dragged or the sea is clicked", async ({ page, isMobile }) => {
  await openAtlas(page);
  // Behind this point in the Atlantic, on the far side of the globe, lies Sydney.
  const { x, y } = await middleOfFreeSpace(page);
  await page.mouse.click(x + (isMobile ? 18 : 39), y + (isMobile ? 40 : 84));
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(0);

  const cairo = await findCairo(page);
  await page.mouse.move(cairo.x, cairo.y);
  await page.mouse.down();
  await page.mouse.move(cairo.x - 60, cairo.y - 90, { steps: 5 });
  await page.mouse.move(cairo.x, cairo.y, { steps: 5 });
  await page.mouse.up();
  await page.mouse.click(cairo.x - 60, cairo.y - 40);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Istanbul");
});

test("returns to a city that is chosen again after the globe was moved away", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Istanbul");
  await expectDotInTheMiddle(page);
  const { x, y } = await middleOfFreeSpace(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y + 60, { steps: 5 });
  await page.mouse.up();
  const fromWhereItWasLeft = async () =>
    Math.min(...(await dots(page)).map((dot) => distance(dot, { x: x + 90, y: y + 60 })));
  await expect.poll(fromWhereItWasLeft).toBeLessThan(12);
  // A click beside the cities leaves it there.
  await page.mouse.click(x, y);
  await expectStillness(page);
  expect(await fromWhereItWasLeft()).toBeLessThan(12);
  await choose(page, "Istanbul");
  await expectDotInTheMiddle(page);
});

test("shows the whole globe again when the city is closed", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "London");
  await expectDotInTheMiddle(page);
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await dots(page)).length).toBeGreaterThanOrEqual(5);
});

test("can be zoomed in as far as the outlines are fine enough, with north still up", async ({ page, hasTouch }) => {
  await openAtlas(page);
  await choose(page, "Paris");
  await expectDotInTheMiddle(page);
  await expectStillness(page);
  const middle = await middleOfFreeSpace(page);
  /** How far apart London and Paris are, the two dots nearest to the middle, and in which direction. */
  const londonToParis = async () => {
    const nearest = (await dots(page)).sort((a, b) => distance(a, middle) - distance(b, middle)).slice(0, 2);
    const [london = middle, paris = middle] = nearest.sort((a, b) => a.y - b.y);
    const degrees = (Math.atan2(paris.y - london.y, paris.x - london.x) * 180) / Math.PI;
    return { pixels: distance(london, paris), degrees, x: (london.x + paris.x) / 2, y: (london.y + paris.y) / 2 };
  };
  const before = await londonToParis();
  const [x, y] = [Math.round(before.x), Math.round(before.y)];

  if (hasTouch) {
    // Two fingers that turn while they move apart.
    const devtools = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", fingers: number[], reach = 0, turn = 0) =>
      devtools.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: fingers.map((side, id) => ({
          x: x + side * reach * Math.cos(turn),
          y: y + side * reach * Math.sin(turn),
          id,
        })),
      });
    for (let pinch = 0; pinch < 3; pinch++) {
      await touch("touchStart", [1, -1], 20);
      for (let i = 1; i <= 10; i++) await touch("touchMove", [1, -1], 20 + i * 13, i * 0.15);
      await touch("touchEnd", []);
    }
  } else {
    await page.mouse.move(x, y);
    for (let i = 0; i < 30; i++) await page.mouse.wheel(0, -500);
    await page.waitForTimeout(400);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(x + 90, y + 60, { steps: 5 });
    await page.mouse.up({ button: "right" });
  }
  await expectStillness(page);
  const after = await londonToParis();
  expect(after.pixels).toBeGreaterThan(250);
  expect(after.pixels).toBeLessThan(400);
  expect(Math.abs(after.degrees - before.degrees)).toBeLessThan(3);
});

test("cannot be zoomed out until the globe is lost", async ({ page }) => {
  await openAtlas(page);
  await expect.poll(async () => (await dots(page)).length).toBeGreaterThanOrEqual(5);
  const before = await dots(page);
  const { x, y } = await middleOfFreeSpace(page);
  await page.mouse.move(x, y);
  for (let i = 0; i < 10; i++) await page.mouse.wheel(0, 500);
  await page.waitForTimeout(400);
  const after = await dots(page);
  expect(after).toHaveLength(before.length);
  for (const [i, dot] of after.entries()) expect(distance(dot, before[i] as Point)).toBeLessThan(4);
});

test("stays as large as someone made it when the sea is clicked", async ({ page }) => {
  await openAtlas(page);
  await expect.poll(async () => (await dots(page)).length).toBeGreaterThanOrEqual(5);
  const before = await dots(page);
  const { x, y } = await middleOfFreeSpace(page);
  await page.mouse.move(x, y);
  // A single turn, because MapLibre reports the first one differently from those that follow.
  await page.mouse.wheel(0, -300);
  await expect.poll(async () => distance((await dots(page))[0] as Point, before[0] as Point)).toBeGreaterThan(8);
  await expectStillness(page);
  const enlarged = await dots(page);
  expect(enlarged.length).toBeGreaterThan(1);
  await page.mouse.click(x, y);
  await expectStillness(page);
  // Not picture by picture: without a graphics card, the same view can come out a few pixels different.
  const after = await dots(page);
  expect(after).toHaveLength(enlarged.length);
  for (const [i, dot] of after.entries()) expect(distance(dot, enlarged[i] as Point)).toBeLessThan(1);
});

test("is still seen whole when the window shrinks after someone has turned it", async ({ page, isMobile }) => {
  await openAtlas(page);
  await expect.poll(async () => (await dots(page)).length).toBeGreaterThanOrEqual(5);
  const { x, y } = await middleOfFreeSpace(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 30, y, { steps: 5 });
  await page.mouse.up();
  await page.setViewportSize(isMobile ? { width: 320, height: 568 } : { width: 720, height: 900 });
  await expect.poll(async () => (await dots(page)).length).toBeGreaterThanOrEqual(5);
});

test("can be turned from the keyboard, after the list", async ({ page }) => {
  await openAtlas(page);
  await rowOf(page, "Tokyo").focus();
  await page.keyboard.press("Tab");
  const globe = page.getByRole("region", { name: /^Globe/ });
  await expect(globe).toBeFocused();
  const frame = page.locator(".globe-space");
  expect(await frame.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe("solid");
  await expect.poll(async () => (await dots(page)).length).toBeGreaterThanOrEqual(5);
  const before = await dots(page);
  await page.keyboard.press("ArrowRight");
  await expect.poll(async () => distance((await dots(page))[0] as Point, before[0] as Point)).toBeGreaterThan(20);
});

test("stays sharp when the window moves to a screen with more pixels", async ({ page, isMobile }) => {
  await openAtlas(page);
  const { width, height } = page.viewportSize() as { width: number; height: number };
  const devtools = await page.context().newCDPSession(page);
  for (const [deviceScaleFactor, colorScheme] of [
    [2.5, "dark"],
    [1.5, "light"],
  ] as const) {
    await devtools.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: isMobile });
    // Chrome only tells the page about an imitated screen together with some other change.
    await page.emulateMedia({ colorScheme });
    await expect(page.locator("canvas")).toHaveAttribute("width", String(width * deviceScaleFactor));
  }
});

test.describe("with movement", () => {
  test.use({ reducedMotion: "no-preference" });

  test.beforeEach(async ({ page }) => {
    const renderer = await page.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      return String(gl?.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? 0));
    });
    test.skip(/SwiftShader|llvmpipe/i.test(renderer), "without a graphics card there are too few frames to judge");
  });

  test("turns until someone does something, and flies to a chosen city", async ({ page }) => {
    await openAtlas(page);
    await expect.poll(async () => (await dots(page)).length).toBeGreaterThan(3);
    const first = await picture(page);
    await page.waitForTimeout(500);
    expect(first.equals(await picture(page))).toBe(false);

    await page.keyboard.press("Shift");
    await expectStillness(page);

    await choose(page, "Istanbul");
    await expectDotInTheMiddle(page);
  });

  test("stops turning when someone asks for less movement", async ({ page }) => {
    await openAtlas(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expectStillness(page);
  });

  test("can be caught in flight, and flies on after a mere click", async ({ page }) => {
    await openAtlas(page);
    await choose(page, "Sydney");
    const { x, y } = await middleOfFreeSpace(page);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await expectStillness(page);
    expect((await dots(page)).filter((dot) => distance(dot, { x, y }) < 20)).toEqual([]);
    await page.mouse.up();
    await expectDotInTheMiddle(page);
  });
});

test.describe("when the browser takes the graphics away", () => {
  // The app does add it again, as the end of the test shows.
  test.use({
    expectedConsole: [/^warning: Custom layer with id 'cel' cannot be restored .* You will need to re-add it/],
  });

  test("says so, and recovers when it gives them back", async ({ page }) => {
    await openAtlas(page);
    await choose(page, "Istanbul");
    await expectDotInTheMiddle(page);
    const graphics = await page.locator("canvas").evaluateHandle((canvas: HTMLCanvasElement) => {
      const extension = canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context");
      extension?.loseContext();
      return extension;
    });
    await expect(page.getByText(/^Your browser has paused the globe/)).toBeVisible();
    await choose(page, "Paris");
    await page.setViewportSize({ width: 1100, height: 700 });
    await graphics.evaluate((extension) => extension?.restoreContext());
    await expect(page.getByText(/^Your browser has paused the globe/)).toHaveCount(0);
    await expectDotInTheMiddle(page);
    expect((await look(page)).shadow).toBeGreaterThan(200);
  });
});

test.describe("when the globe cannot be shown", () => {
  test.use({
    expectedConsole: [
      /^warning: The globe (could not start|reported a problem)|^error: (Failed to load|Error: Worker failed to load)/,
    ],
  });

  async function expectNoticeAndList(page: Page, notice: RegExp) {
    await expect(page.getByText(notice)).toBeVisible();
    await expect(page.locator("canvas")).toBeHidden();
    await choose(page, "Istanbul");
    await expect(page.getByText("Rated 5 out of 5")).toBeVisible();
  }

  test("explains that the browser lacks WebGL 2", async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        ...args: Parameters<typeof original>
      ) {
        return args[0].startsWith("webgl") ? null : original.apply(this, args);
      } as typeof original;
    });
    await page.goto("./");
    await expectNoticeAndList(page, /^This browser cannot draw the globe/);
  });

  test("explains that a part of it did not load", async ({ page, baseURL }) => {
    const firstPage = await (await page.request.get(baseURL as string)).text();
    await page.route(/\/_next\/static\/chunks\/.*\.js$/, (route) => {
      const file = route.request().url().split("/").pop() as string;
      // The development server's own client loads a part of itself later.
      const isWanted = firstPage.includes(file) || file.includes("hmr-client");
      return isWanted ? route.fallback() : route.fulfill({ status: 404, body: "" });
    });
    await page.goto("./");
    await expectNoticeAndList(page, /^The globe could not be loaded/);
  });

  test("explains that its worker did not load", async ({ page }) => {
    await page.route(/worker/, (route) => route.fulfill({ status: 404, body: "" }));
    await page.goto("./");
    await expectNoticeAndList(page, /^The globe could not be loaded/);
  });
});
