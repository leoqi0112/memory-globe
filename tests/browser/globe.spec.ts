import type { Locator, Page } from "@playwright/test";
import sharp from "sharp";
import { A_WHILE, card, choose, expect, openByName, openView, rowOf, stopClock, test, withDatabase } from "./fixtures";
import { look, type Point } from "./look";
import {
  canvasOf,
  countDrawings,
  distance,
  dots,
  expectDotInPlace,
  expectRest,
  expectStillness,
  LINE,
  middleOfFreeSpace,
  onScreen,
  openAtlas,
  type Place,
  radiusAtCity,
  skipWithoutGraphics,
} from "./on-globe";

/** Opens a city and finds the dot of the one nearest to it. From Paris that is London, and from Istanbul it is Cairo. */
async function findNeighbour(page: Page, name: string) {
  await choose(page, name);
  await expectDotInPlace(page);
  const place = await middleOfFreeSpace(page);
  const [, nearest] = (await dots(page)).sort((a, b) => distance(a, place) - distance(b, place));
  if (!nearest) throw new Error("there is no other dot in sight");
  return nearest;
}

/**
 * Which colour most of the Earth has up to so many degrees around each of these places, seen from the same point. Mountains,
 * trees, clouds and lines can be in the way, but not everywhere.
 */
async function coloursOf<Name extends string>(
  page: Page,
  reach: number,
  places: Record<Name, Place>,
  chosen?: Place,
  radius?: number,
) {
  const at = await onScreen(page, chosen, radius);
  const around = [-1, -0.5, 0, 0.5, 1].map((share) => share * reach);
  const found = {} as Record<Name, { red: number; green: number; blue: number }>;
  for (const [name, [lng, lat]] of Object.entries(places) as [Name, Place][]) {
    const points = around.flatMap((east) => around.map((north) => at([lng + east, lat + north])));
    const { colours } = await look(page, { places: points });
    const middle = (part: 0 | 1 | 2) => colours.map((colour) => colour[part]).sort((a, b) => a - b)[12] ?? 0;
    found[name] = { red: middle(0), green: middle(1), blue: middle(2) };
  }
  return found;
}

test("marks the visited cities on the globe and names them", async ({ page }) => {
  await openAtlas(page);
  // New York, London, Paris, Istanbul, Cairo and Cape Town. Sydney is on the other side.
  await expect.poll(async () => (await dots(page)).length).toBe(6);
  await expect.poll(async () => (await dots(page)).filter(({ name }) => name).length).toBeGreaterThanOrEqual(4);
});

test("marks the cities on the wishlist, and with a ring one that was visited as well", async ({ page }) => {
  await openAtlas(page);
  // Buenos Aires. Mexico City lies so close to the edge that it only shows on a phone.
  await expect.poll(async () => (await look(page)).wishes.length).toBeGreaterThanOrEqual(1);
  const { wishes, dots: found } = await look(page);
  expect(wishes.length).toBeLessThanOrEqual(2);
  const [newYork, ...others] = found.sort((a, b) => a.x - b.x);
  expect(newYork?.wished).toBe(true);
  expect(others.map(({ wished }) => wished)).toEqual(Array(5).fill(false));
});

test("draws the Earth in its own colours, the right way round", async ({ page }) => {
  await openAtlas(page);
  // On a phone, a single cloud covers more than five degrees.
  const { sahara, greenland, amazon, congo, southAtlantic, northAtlantic } = await coloursOf(page, 6, {
    ...{ sahara: [9, 23], greenland: [-45, 68], amazon: [-65, -3], congo: [21, 0] },
    ...{ southAtlantic: [-14, -14], northAtlantic: [-42, 25] },
  });
  expect(sahara.red).toBeGreaterThan(220);
  expect(sahara.red - sahara.blue).toBeGreaterThan(100);
  expect(Math.min(greenland.red, greenland.blue)).toBeGreaterThan(200);
  for (const { red, green, blue } of [amazon, congo]) expect(green - Math.max(red, blue)).toBeGreaterThan(60);
  for (const { red, green, blue } of [southAtlantic, northAtlantic]) {
    expect(blue - green).toBeGreaterThan(40);
    expect(blue - red).toBeGreaterThan(150);
  }
});

test("makes the sea lighter towards the coast", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Cape Town");
  await expectDotInPlace(page);
  const at = await onScreen(page, [18.42, -33.93]);
  // Above the Agulhas Bank, and far out.
  const { colours } = await look(page, { places: [at([20.8, -36]), at([15, -38])] });
  const [shallow = [0, 0, 0], deep = [0, 0, 0]] = colours;
  expect(shallow[1] - deep[1]).toBeGreaterThan(15);
  for (const [red, , blue] of [shallow, deep]) expect(blue - red).toBeGreaterThan(80);
});

/** How much of this part of the page has one of the colours that lie behind its texts. */
async function shareOfGround(part: Locator) {
  const grounds = await part.evaluate(() => {
    const theme = getComputedStyle(document.documentElement);
    return ["ink", "panel", "raised"].map((name) =>
      [1, 3, 5].map((i) =>
        Number.parseInt(
          theme
            .getPropertyValue(`--color-${name}`)
            .trim()
            .slice(i, i + 2),
          16,
        ),
      ),
    );
  });
  const image = sharp(await part.screenshot({ scale: "css" })).removeAlpha();
  const pixels = await image.raw().toBuffer();
  let count = 0;
  for (let i = 0; i < pixels.length; i += 3)
    if (grounds.some((ground) => ground.every((value, j) => Math.abs(value - (pixels[i + j] as number)) <= 1))) count++;
  return count / (pixels.length / 3);
}

test("surrounds the Earth with a glow that is not transparent, or Safari would leave it out", async ({ page }) => {
  await openAtlas(page);
  // Here, no line passes the side from which the light comes.
  await openView(page, "Timeline");
  const { x, y, radius } = await middleOfFreeSpace(page);
  await page.addStyleTag({ content: "html, body { background: white !important }" });
  // In some places a mountain or a cloud reaches into it.
  const places = Array.from({ length: 23 }, (_, i) => ((i + 1) / 24) * 2 * Math.PI).map((angle) => ({
    x: x + (radius + 5) * Math.cos(angle),
    y: y + (radius + 5) * Math.sin(angle),
  }));
  const { colours } = await look(page, { places });
  // White cannot become any brighter, so without an opacity the glow would not tint it.
  const tints = colours.map(([red, , blue]) => blue - red).sort((a, b) => a - b);
  expect(tints[11]).toBeGreaterThan(5);
});

test("keeps the windows away from the globe", async ({ page, isMobile }) => {
  await openAtlas(page);
  /** Which windows reach into the space for the globe, and how much of the page that space is. */
  const spaceForGlobe = () =>
    page.evaluate(() => {
      const space = document.querySelector(".globe-space")?.getBoundingClientRect() ?? new DOMRect();
      const inTheWay = [...document.querySelectorAll("header, [data-part=list], section[aria-label^=Selected]")]
        .filter((part) => part.checkVisibility())
        .map((part) => ({ part: part.outerHTML.slice(0, 60), box: part.getBoundingClientRect() }))
        .filter(
          ({ box }) =>
            Math.min(box.right, space.right) - Math.max(box.left, space.left) > 0.5 &&
            Math.min(box.bottom, space.bottom) - Math.max(box.top, space.top) > 0.5,
        );
      return {
        inTheWay: inTheWay.map(({ part }) => part),
        share: (space.width * space.height) / (innerWidth * innerHeight),
      };
    });
  const phones = [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ];
  const others = [
    { width: 820, height: 1180 },
    { width: 1024, height: 700 },
    { width: 1440, height: 900 },
    { width: 2560, height: 1440 },
  ];
  for (const size of isMobile ? phones : others) {
    await page.setViewportSize(size);
    for (const name of ["Istanbul", null]) {
      if (name) await choose(page, name);
      else await page.keyboard.press("Escape");
      const { inTheWay, share } = await spaceForGlobe();
      expect(inTheWay, `at ${size.width} x ${size.height}`).toEqual([]);
      expect(share, `at ${size.width} x ${size.height}`).toBeGreaterThan(0.25);
    }
  }
});

test("keeps the texts on a plain ground, however bright the Earth behind them is", async ({ page, isMobile }) => {
  await openAtlas(page);
  // It lies in the desert.
  await choose(page, "Cairo");
  await expectStillness(page);
  const parts = [page.locator("header").first(), page.getByRole("region", { name: "Selected city" })];
  if (!isMobile) parts.push(page.locator("[data-part=list]"));
  for (const part of parts) expect(await shareOfGround(part)).toBeGreaterThan(0.5);
});

test("sets up mountains where the Earth is high, but not on the plains", async ({ page }) => {
  await openAtlas(page);
  await openByName(page, "Kathmandu");
  const place = await middleOfFreeSpace(page);
  await expect.poll(async () => (await look(page, { at: place })).isChosen).toBe(true);
  await expectStillness(page);
  const at = await onScreen(page, [85.32, 27.71]);
  /** How much of an area is rock, which is grey in comparison with meadows and deserts, and how much is snow. */
  const groundIn = async (west: number, south: number, step: number) => {
    const places = Array.from({ length: 72 }, (_, i) => at([west + 0.4 * (i % 12), south + step * Math.floor(i / 12)]));
    const { colours } = await look(page, { places });
    const shareOf = (test: (colour: number[]) => boolean) => colours.filter(test).length / colours.length;
    return {
      rock: shareOf((colour) => Math.max(...colour) - Math.min(...colour) < 50),
      snow: shareOf((colour) => Math.min(...colour) > 185),
    };
  };
  // The east of the Himalayas with the mountains behind them, and the valley of the Ganges.
  const [heights, plain] = [await groundIn(90, 28, 1), await groundIn(79, 24, 0.5)];
  expect(heights.rock).toBeGreaterThan(0.6);
  expect(heights.snow).toBeGreaterThan(0);
  expect(plain.rock).toBeLessThan(0.1);
  expect(plain.snow).toBe(0);
});

test("joins the stops of a trip, with a whole line if it was made and with dashes if it is planned", async ({
  page,
}) => {
  await openAtlas(page);
  await expect.poll(async () => (await look(page)).dashes.length).toBeGreaterThan(10);
  const { lines, dashes } = await look(page);
  expect(lines.length).toBeGreaterThan(LINE);
  // From here, most of the way from Tokyo to Mexico City lies behind the globe.
  const middle = await middleOfFreeSpace(page);
  expect(dashes.filter((dash) => distance(dash, middle) < 0.9 * middle.radius)).toEqual([]);

  await choose(page, "Istanbul");
  await expectDotInPlace(page);
  const legs = async () => (await dots(page)).filter(({ chosen }) => chosen).map((dot) => dot.legs);
  expect(await legs()).toEqual([2]);
  // The last stop, and a city that is on no trip.
  for (const [name, count] of [
    ["Cairo", 1],
    ["Cape Town", 0],
  ] as const) {
    await choose(page, name);
    await expectDotInPlace(page);
    expect(await legs(), name).toEqual([count]);
  }
});

test.describe("in the colour that the routes really have", () => {
  test.use({ routeColour: "" });

  test("lets them glow in aqua, with the Earth shining through", async ({ page }) => {
    await openAtlas(page);
    await choose(page, "Istanbul");
    await expectStillness(page);
    const { x, y } = await middleOfFreeSpace(page);
    // South of the city, the line to Cairo crosses land and then the sea. This is a row of pixels across it on each.
    const clip = { x: Math.round(x), y: Math.round(y), width: 120, height: 150 };
    const rowsOfPixels = async () => {
      const pixels = await sharp(await page.screenshot({ clip, scale: "css" }))
        .removeAlpha()
        .raw()
        .toBuffer();
      const colourAt = (right: number, down: number) => {
        const start = 3 * (down * clip.width + right);
        return [...pixels.subarray(start, start + 3)] as [red: number, green: number, blue: number];
      };
      return [60, 138].map((down) => Array.from({ length: clip.width }, (_, right) => colourAt(right, down)));
    };
    const withLine = await rowsOfPixels();
    // With this filter, the city can still be seen, but not its trip.
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Planned", exact: true }).click();
    await openByName(page, "Istanbul");
    await expectStillness(page);
    const without = await rowsOfPixels();

    const besideIt = withLine.map((row, i) => {
      const differences = row.map((colour, right) =>
        colour.reduce((sum, part, j) => sum + Math.abs(part - (without[i]?.[right]?.[j] ?? 0)), 0),
      );
      const middle = differences.indexOf(Math.max(...differences));
      const [red, green, blue] = row[middle] ?? [0, 0, 0];
      expect(Math.min(green, blue)).toBeGreaterThan(215);
      expect(Math.min(green, blue) - red).toBeGreaterThan(60);
      // Its glow grows weaker to both sides, and ends.
      for (const side of [-1, 1]) {
        const [near, far, beyond] = [4, 9, 16].map((aside) => differences[middle + side * aside] ?? 0);
        expect(near).toBeLessThan(0.8 * Math.max(...differences));
        expect(far).toBeLessThan(0.5 * (near ?? 0));
        expect(far).toBeGreaterThan(2);
        expect(beyond).toBeLessThan(4);
      }
      return row[middle - 4] ?? [0, 0, 0];
    });
    // The land is warmer than the sea, so the glow is as well.
    const [onLand, atSea] = besideIt.map(([red = 0, , blue = 0]) => red - blue) as [number, number];
    expect(onLand - atSea).toBeGreaterThan(100);
  });
});

test("lays a plane on a route, and it points the way", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Istanbul");
  await expectDotInPlace(page);
  const istanbul = await middleOfFreeSpace(page);
  // It comes from Paris, further up on the left.
  const { planes } = await look(page);
  expect(planes).toHaveLength(1);
  const [{ x, y, heading } = { x: 0, y: 0, heading: 0 }] = planes;
  expect(x).toBeLessThan(istanbul.x - 50);
  expect(y).toBeLessThan(istanbul.y - 50);
  const ahead = Math.atan2(istanbul.y - y, istanbul.x - x);
  expect(Math.cos(heading - ahead)).toBeGreaterThan(Math.cos(0.4));
});

test("shows whole routes and planes at rest to whoever prefers less movement", async ({ page }) => {
  await openAtlas(page);
  await expect.poll(async () => (await look(page)).lines.length).toBeGreaterThan(LINE);
  const before = await look(page);
  await page.waitForTimeout(700);
  const after = await look(page);
  for (const what of ["lines", "dashes", "planes"] as const) expect(after[what]).toEqual(before[what]);
});

test("marks where a planned trip stops, unless the city already has a token", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Seoul");
  const place = await middleOfFreeSpace(page);
  await expect.poll(async () => (await look(page)).stops.map((stop) => distance(stop, place) < 3)).toEqual([true]);
  // Tokyo is a stop on the same trip, and on the wishlist.
  expect((await look(page)).wishes).toHaveLength(1);
});

test("shows only the cities that pass the filter, and only the trips that belong to them", async ({ page }) => {
  await openAtlas(page);
  await expect.poll(async () => (await dots(page)).length).toBe(6);
  const seenWith = async (name: string) => {
    await page.getByRole("button", { name, exact: true }).click();
    // The names fade in and out.
    await page.waitForTimeout(500);
    const { dots: found, wishes, lines, dashes, planes } = await look(page);
    return {
      ...{ dots: found.length, wishes: wishes.length > 0 },
      ...{ line: lines.length > LINE, dashes: dashes.length > 0, planes },
    };
  };
  expect(await seenWith("Visited")).toMatchObject({ dots: 6, wishes: false, line: true, dashes: false });
  expect(await seenWith("Planned")).toMatchObject({ dots: 0, wishes: true, line: false, dashes: true });
  // New York was visited as well.
  expect(await seenWith("Wishlist")).toEqual({ dots: 1, wishes: true, line: false, dashes: false, planes: [] });
  expect(await seenWith("Wishlist")).toMatchObject({ dots: 6, wishes: true, line: true, dashes: true });
});

test("shows a chosen city that the filter leaves out, or that is not in the atlas", async ({ page }) => {
  await openAtlas(page);
  await page.getByRole("button", { name: "Wishlist", exact: true }).click();
  await openByName(page, "Istanbul");
  await expectDotInPlace(page);
  expect(await dots(page)).toHaveLength(1);

  await openByName(page, "Nairobi");
  const place = await middleOfFreeSpace(page);
  await expect.poll(async () => (await look(page, { at: place })).isChosen).toBe(true);
  expect(await dots(page)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await look(page, { at: place })).isChosen).toBe(false);
});

test("keeps the way back and a second way there apart, and leaves a gap where a city is unknown", async ({ page }) => {
  await openAtlas(page);
  const trip = (id: string, status: string, cities: string[]) => ({
    ...{ id: `trip-sample-${id}`, name: id, status, start: null, end: null, notes: "", origin: "user" },
    ...{ createdAt: "2026-01-02T03:04:05.000Z", updatedAt: "2026-01-02T03:04:05.000Z" },
    stops: cities.map((cityId, i) => ({ id: `stop-${id}-${i}`, cityId })),
  });
  // In place of the sample trips: Paris, Istanbul and both again, then from Seoul over some unknown city to Tokyo.
  const trips = [
    trip("london-to-cairo", "completed", ["Q90", "Q406", "Q90", "Q406"]),
    trip("across-the-pacific", "planned", ["Q8684", "Q404", "Q1490"]),
  ];
  await withDatabase(page, { trips });
  await openAtlas(page);
  await choose(page, "Istanbul");
  await expectDotInPlace(page);
  expect((await dots(page)).filter(({ chosen }) => chosen).map(({ legs }) => legs)).toEqual([3]);

  await choose(page, "Seoul");
  await expect.poll(async () => (await look(page)).stops.length).toBe(1);
  expect((await look(page)).dashes).toEqual([]);
});

test("brings a chosen city to its place in the free space, also after the window has changed", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Istanbul");
  await expectDotInPlace(page);
  expect((await dots(page)).find(({ chosen }) => chosen)?.name).toBeTruthy();

  await choose(page, "Sydney");
  await expectDotInPlace(page);
  for (const size of [
    { width: 844, height: 390 },
    { width: 390, height: 844 },
    { width: 1100, height: 700 },
  ]) {
    await page.setViewportSize(size);
    await expectDotInPlace(page);
  }
});

for (const part of ["dot", "name"])
  test(`opens a city by its ${part} on the globe, in the panel that is already there`, async ({ page, hasTouch }) => {
    await openAtlas(page);
    const london = await findNeighbour(page, "Paris");
    const panel = await page.getByRole("region", { name: "Selected city" }).elementHandle();
    // A fingertip rarely hits the middle of the dot.
    const { x, y } = part === "name" ? (london.name as Point) : { x: london.x + 12, y: london.y + 12 };
    if (hasTouch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("London");
    await expectDotInPlace(page);
    expect(await panel?.evaluate((element) => element.isConnected)).toBe(true);
  });

test("has nothing of a city on the globe but its mark and its name", async ({ page }) => {
  await openAtlas(page);
  const london = await findNeighbour(page, "Paris");
  // Above it, where neither its name nor the line to Paris is.
  const places = Array.from({ length: 64 }, (_, i) => ({
    x: london.x + 12 * ((i % 8) - 3.5),
    y: london.y - 32 - 12 * Math.floor(i / 8),
  }));
  const inParis = async () => {
    await expectStillness(page);
    const { dots: found, colours } = await look(page, { places });
    return { isLondonThere: found.some((dot) => distance(dot, london) < 1), colours };
  };
  const before = await inParis();
  expect(before.isLondonThere).toBe(true);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Planned", exact: true }).click();
  await openByName(page, "Paris");
  expect(await inParis()).toEqual({ isLondonThere: false, colours: before.colours });
});

test("brings the row of a city that is chosen on the globe into view", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 420 });
  await openAtlas(page);
  const cairo = await findNeighbour(page, "Istanbul");
  await rowOf(page, "Tokyo").scrollIntoViewIfNeeded();
  await expect(rowOf(page, "Cairo")).not.toBeInViewport();
  await page.mouse.click(cairo.x, cairo.y);
  await expect(rowOf(page, "Cairo")).toBeInViewport({ ratio: 1 });
});

test("does not open a city when the globe is only dragged or the sea is clicked", async ({ page }) => {
  await openAtlas(page);
  // Behind this point in the Atlantic, on the far side of the globe, lies Sydney.
  const { x, y } = (await onScreen(page))([151.21, -33.87]);
  await page.mouse.click(x, y);
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(0);

  const london = await findNeighbour(page, "Paris");
  await page.mouse.move(london.x, london.y);
  await page.mouse.down();
  await page.mouse.move(london.x - 60, london.y - 90, { steps: 5 });
  await page.mouse.move(london.x, london.y, { steps: 5 });
  await page.mouse.up();
  const sea = (await onScreen(page, [2.35, 48.86]))([-6, 46.5]);
  await page.mouse.click(sea.x, sea.y);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Paris");
});

test("returns to a city that is chosen again after the globe was moved away", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Istanbul");
  await expectDotInPlace(page);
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
  await expectDotInPlace(page);
});

test("shows the whole globe again when the city is closed", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "London");
  await expectDotInPlace(page);
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await dots(page)).length).toBeGreaterThanOrEqual(5);
});

test("can be zoomed in as far as the Earth looks sharp, with north still up", async ({ page, hasTouch }) => {
  await openAtlas(page);
  await choose(page, "Paris");
  await expectDotInPlace(page);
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
  expect(after.pixels).toBeGreaterThan(130);
  expect(after.pixels).toBeLessThan(200);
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
  // On the smaller globe, Paris covers half of London.
  await expect.poll(async () => (await dots(page)).length).toBeGreaterThanOrEqual(4);
});

test("can be turned from the keyboard, after the list", async ({ page }) => {
  await openAtlas(page);
  await rowOf(page, "Tokyo").focus();
  for (const name of ["Export", "Import", "Remove the samples"]) {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name })).toBeFocused();
  }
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
    await expect(canvasOf(page)).toHaveAttribute("width", String(width * deviceScaleFactor));
  }
});

test.describe("with movement", () => {
  test.use({ reducedMotion: "no-preference" });

  test.beforeEach(({ page }) => skipWithoutGraphics(page));

  test("turns until someone does something, and flies to a chosen city", async ({ page }) => {
    await openAtlas(page);
    await expect.poll(async () => (await dots(page)).length).toBeGreaterThan(3);
    /** Of the southernmost dot, Cape Town or Sydney, which the turning globe carries to the right. */
    const across = async () => (await dots(page)).sort((a, b) => b.y - a.y)[0]?.x ?? 0;
    const first = await across();
    await page.waitForTimeout(700);
    expect((await across()) - first).toBeGreaterThan(1);

    await page.keyboard.press("Shift");
    await expectRest(page);

    await choose(page, "Istanbul");
    await expectDotInPlace(page);
  });

  test("opens the city whose name is pressed while the globe turns", async ({ page }) => {
    await openAtlas(page);
    // Pressing brings the globe to a stand, but the name must not leave the finger.
    const names = async () => (await dots(page)).flatMap(({ name }) => name ?? []);
    await expect.poll(async () => (await names()).length).toBeGreaterThan(1);
    const [name] = (await names()).sort((a, b) => a.x - b.x);
    await page.mouse.move(name?.x ?? 0, name?.y ?? 0);
    await page.mouse.down();
    await page.waitForTimeout(400);
    await page.mouse.up();
    await expect(card(page)).toBeVisible();
  });

  test("finds room for the names in the view to which the globe returns", async ({ page }) => {
    await openAtlas(page);
    await choose(page, "Istanbul");
    await expectDotInPlace(page);
    await page.keyboard.press("Escape");
    await expect(card(page)).toHaveCount(0);
    await expect.poll(async () => (await dots(page)).length).toBeGreaterThan(4);
    await expectRest(page);
    // From London, the northernmost, the line leads away to the right.
    const [london] = (await dots(page)).sort((a, b) => a.y - b.y);
    expect(london?.name?.x).toBeLessThan(london?.x ?? 0);
  });

  test("lets a plane draw the line of a trip once the globe is there", async ({ page }) => {
    await openAtlas(page);
    let before = await look(page);
    // While the globe fades in, nothing has its own colours yet.
    const cities = async () => {
      before = await look(page);
      return before.dots.length;
    };
    await expect.poll(cities, { intervals: [10] }).toBe(6);
    await page.waitForTimeout(5000);
    const after = await look(page);
    expect(after.lines.length).toBeGreaterThan(LINE);
    expect(before.lines.length).toBeLessThan(after.lines.length / 2);
    expect(before.dashes.length).toBeLessThan(after.dashes.length / 2);
  });

  test("sends a plane to a chosen city and on to the next stop, where it rests", async ({ page }) => {
    await page.clock.install();
    await openAtlas(page);
    await page.keyboard.press("Shift");
    await expectRest(page);
    await stopClock(page);
    await choose(page, "Istanbul");
    /** The planes in sight, by whether they are south of Istanbul, on the way to Cairo. */
    const planesBeyond = async () => {
      const { dots: found, planes } = await look(page);
      const istanbul = found.find(({ chosen }) => chosen);
      return istanbul ? planes.map(({ y }) => y > istanbul.y) : [];
    };
    // First the globe turns there, and the plane arrives.
    await page.clock.runFor(2000);
    let planes: boolean[] = [];
    for (let time = 2000; time < 6000 && !planes.includes(true); time += 100) {
      await page.clock.runFor(100);
      planes = await planesBeyond();
    }
    expect(planes).toEqual([true]);
    await page.clock.runFor(2000);
    expect(await planesBeyond()).toEqual([false]);
  });

  test("brings a route back whole after a filter has hidden it", async ({ page }) => {
    await openAtlas(page);
    await page.keyboard.press("Shift");
    // The plane does not set off at once.
    await expect.poll(async () => (await look(page)).lines.length, { timeout: A_WHILE }).toBeGreaterThan(LINE);
    await expectRest(page);
    const lineNow = async () => (await look(page)).lines.length;
    const line = await lineNow();
    const planned = page.getByRole("button", { name: "Planned", exact: true });
    await planned.click();
    expect(await lineNow()).toBe(0);
    await planned.click();
    // The cities fade in, but a plane would need several seconds to draw it again.
    await expect.poll(lineNow, { intervals: [50], timeout: 1500 }).toBeGreaterThan(0.95 * line);
  });

  test("stops turning when someone asks for less movement", async ({ page }) => {
    await openAtlas(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expectStillness(page);
  });

  test("lets the sea move while someone is there, and come to rest soon after", async ({ page }) => {
    await page.clock.install();
    await openAtlas(page);
    await page.keyboard.press("Shift");
    await expectRest(page);
    // A piece of the Atlantic where neither a line nor a city is.
    const { x: left, y: top } = (await onScreen(page))([-42, 30]);
    const clip = { x: Math.round(left), y: Math.round(top), width: 60, height: 60 };
    const isMoving = async () => {
      const before = await page.screenshot({ clip });
      await page.waitForTimeout(400);
      return !before.equals(await page.screenshot({ clip }));
    };
    expect(await isMoving()).toBe(true);
    // It also moves for as long as a plane does, and some fly on the far side of the globe.
    const isMovingLater = async () => {
      await page.clock.fastForward(16_000);
      return isMoving();
    };
    await expect.poll(isMovingLater, { timeout: A_WHILE }).toBe(false);
    const { x, y } = await middleOfFreeSpace(page);
    await page.mouse.move(x, y);
    await expect.poll(isMoving).toBe(true);
  });

  test("can be caught in flight, and flies on after a mere click", async ({ page }) => {
    await openAtlas(page);
    await choose(page, "Sydney");
    const { x, y } = await middleOfFreeSpace(page);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await expectRest(page);
    expect((await dots(page)).filter((dot) => distance(dot, { x, y }) < 20)).toEqual([]);
    await page.mouse.up();
    await expectDotInPlace(page);
  });
});

test.describe("when the browser takes the graphics away", () => {
  // The app does add it again, as the end of the test shows.
  test.use({
    expectedConsole: [
      /^warning: Custom layer with id '(earth|rivers|scenery|routes|planes)' cannot be restored .* You will need to re-add it/,
    ],
  });

  const notice = (page: Page) => page.getByText(/^Your browser has paused the globe/);

  async function takeGraphics(page: Page) {
    const graphics = await canvasOf(page).evaluateHandle((canvas: HTMLCanvasElement) => {
      const extension = canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context");
      extension?.loseContext();
      return extension;
    });
    await expect(notice(page)).toBeVisible();
    return graphics;
  }

  async function giveBack(page: Page, graphics: Awaited<ReturnType<typeof takeGraphics>>) {
    await graphics.evaluate((extension) => extension?.restoreContext());
    await expect(notice(page)).toHaveCount(0);
  }

  test("says so, and recovers when it gives them back", async ({ page }) => {
    const radius = radiusAtCity(page);
    await openAtlas(page);
    await choose(page, "Istanbul");
    await expectDotInPlace(page);
    const graphics = await takeGraphics(page);
    await choose(page, "Paris");
    await page.setViewportSize({ width: 1100, height: 700 });
    await giveBack(page, graphics);
    await expectDotInPlace(page);
    const places: Record<"biscay" | "spain", Place> = { biscay: [-6, 45.5], spain: [-4, 40] };
    const { biscay, spain } = await coloursOf(page, 3, places, [2.35, 48.86], radius);
    expect(biscay.blue - biscay.red).toBeGreaterThan(30);
    expect(spain.red - spain.blue).toBeGreaterThan(15);
    const { lines, planes } = await look(page);
    expect(lines.length).toBeGreaterThan(200);
    expect(planes).toHaveLength(1);
  });

  test("comes to rest afterwards, even if the finer coasts were still on their way", async ({ page }) => {
    const { drawingsAtRest } = await countDrawings(page);
    let arrive = () => {};
    const isTime = new Promise<void>((resolve) => {
      arrive = resolve;
    });
    await page.route(/coast-\d.*\.avif/, async (route) => {
      await isTime;
      await route.fallback();
    });
    await openAtlas(page);
    await giveBack(page, await takeGraphics(page));
    arrive();
    expect(await drawingsAtRest()).toBeGreaterThan(0);
  });
});

test("ends up with the finer coasts in full, however long each picture takes", async ({ page }) => {
  // So long that they have only half appeared in the last picture that begins before they should all be there.
  await page.addInitScript(() => {
    const { drawArrays } = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.drawArrays = function (mode, first, count) {
      const start = performance.now();
      // The Earth is a single triangle.
      while (count === 3 && performance.now() - start < 320);
      drawArrays.call(this, mode, first, count);
    };
  });
  await openAtlas(page);
  await choose(page, "Istanbul");
  const { x, y } = await middleOfFreeSpace(page);
  const coasts = async () => {
    await expectStillness(page);
    return page.screenshot({ clip: { x: Math.round(x) - 90, y: Math.round(y) - 90, width: 180, height: 180 } });
  };
  const before = await coasts();
  // Everything is drawn once more.
  await page.keyboard.press("Escape");
  await choose(page, "Istanbul");
  expect(before.equals(await coasts())).toBe(true);
});

test.describe("when the finer coasts do not load", () => {
  test.use({ expectedConsole: [/^warning: The coasts could not be loaded in detail|^error: Failed to load resource/] });

  test("shows the globe without them", async ({ page }) => {
    await page.route(/coast-\d.*\.avif/, (route) => route.fulfill({ status: 404, body: "" }));
    await openAtlas(page);
    await choose(page, "Paris");
    await expectDotInPlace(page);
  });
});

test.describe("when the globe cannot be shown", () => {
  test.use({
    expectedConsole: [
      /^warning: The (globe (could not start|reported a problem)|Earth could not be loaded)|^error: (Failed to load|Error: Worker failed to load)/,
    ],
  });

  async function expectNoticeAndList(page: Page, notice: RegExp) {
    await expect(page.getByText(notice)).toBeVisible();
    await expect(canvasOf(page)).toBeHidden();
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
    // Nor can it draw the landmarks. There is a small skyline in place of each.
    await expect(card(page).locator("canvas")).toHaveCount(0);
    await expect(rowOf(page, "Cairo").locator("canvas")).toHaveCount(0);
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

  test("explains that the maps of the Earth did not load", async ({ page }) => {
    await page.route(/(coast|ground)[.-].*\.avif/, (route) => route.fulfill({ status: 404, body: "" }));
    await page.goto("./");
    await expectNoticeAndList(page, /^The globe could not be loaded/);
  });

  test("explains that its worker did not load", async ({ page }) => {
    await page.route(/worker/, (route) => route.fulfill({ status: 404, body: "" }));
    await page.goto("./");
    await expectNoticeAndList(page, /^The globe could not be loaded/);
  });
});
