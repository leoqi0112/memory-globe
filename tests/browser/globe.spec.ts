import type { Locator, Page } from "@playwright/test";
import sharp from "sharp";
import { cameraHeight, radiusForOutline } from "../../src/features/globe/view";
import { A_WHILE, choose, expect, openByName, rowOf, test, withDatabase } from "./fixtures";
import { look, overlays, type Point } from "./look";

async function openAtlas(page: Page) {
  await page.goto("./");
  await expect(page.locator("[data-state]")).toHaveAttribute("data-state", "ready");
}

const dots = async (page: Page) => (await look(page)).dots;

/** The middle of the part of the window that no overlay covers, and the radius of the whole globe in it. */
async function middleOfFreeSpace(page: Page): Promise<Point & { radius: number }> {
  const window = page.viewportSize() as { width: number; height: number };
  const [header, list, panel] = await Promise.all(
    overlays(page).map(async (overlay) => ((await overlay.isVisible()) ? overlay.boundingBox() : null)),
  );
  const sheet = list ?? panel;
  if (!header || !sheet) throw new Error("the page has no header or no list");
  // Side by side on a wide screen, or one above the other on a phone.
  const isWide = sheet.width < window.width;
  const [left, right] = isWide ? [sheet.x + sheet.width, list && panel ? panel.x : window.width] : [0, window.width];
  const [top, bottom] = isWide ? [0, window.height] : [header.height, sheet.y];
  return { x: (left + right) / 2, y: (top + bottom) / 2, radius: 0.45 * Math.min(right - left, bottom - top) };
}

const picture = (page: Page) => page.screenshot({ mask: overlays(page) });

/** Waits until the globe looks the same half a second later. */
async function expectStillness(page: Page) {
  await expect
    .poll(
      async () => {
        const before = await picture(page);
        await page.waitForTimeout(500);
        return before.equals(await picture(page));
      },
      { timeout: A_WHILE },
    )
    .toBe(true);
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** The same for whatever is on the globe, while the sea may move. A plane that is on its way flies to the end first. */
async function expectRest(page: Page) {
  await expect
    .poll(
      async () => {
        const before = await look(page);
        await page.waitForTimeout(500);
        const after = await look(page);
        const marksIn = ({ dots, planes }: typeof before): Point[] => [...dots, ...planes];
        const [from, to] = [marksIn(before), marksIn(after)];
        const isSame = from.length === to.length && from.every((mark, i) => distance(mark, to[i] as Point) < 0.5);
        return isSame && Math.abs(before.line - after.line) <= 0.02 * before.line;
      },
      { timeout: A_WHILE },
    )
    .toBe(true);
}

/** Waits until the chosen city, one that was visited, is exactly in the middle of the free space. */
async function expectDotInTheMiddle(page: Page) {
  await expect
    .poll(async () => {
      const [middle, found] = await Promise.all([middleOfFreeSpace(page), dots(page)]);
      return found.filter(({ chosen }) => chosen).map((dot) => distance(dot, middle) < 2);
    })
    .toEqual([true]);
}

/** Opens a city and finds the dot of the one nearest to it. From Paris that is London, and from Istanbul it is Cairo. */
async function findNeighbour(page: Page, name: string) {
  await choose(page, name);
  await expectDotInTheMiddle(page);
  const middle = await middleOfFreeSpace(page);
  const [, nearest] = (await dots(page)).sort((a, b) => distance(a, middle) - distance(b, middle));
  if (!nearest) throw new Error("there is no other dot in sight");
  return nearest;
}

type Place = [lng: number, lat: number];
/** What the globe shows at first. */
const START: Place = [-20, 18];

/** Where a place appears on the screen when the globe has this radius and is seen from above `centre`. */
async function onScreen(page: Page, [lng, lat]: Place, centre = START, radius?: number): Promise<Point> {
  const middle = await middleOfFreeSpace(page);
  const { height: windowHeight } = page.viewportSize() as { height: number };
  const size = radius ?? radiusForOutline(middle.radius, windowHeight);
  const height = cameraHeight(size, windowHeight);
  const sin = (degrees: number) => Math.sin((degrees * Math.PI) / 180);
  const cos = (degrees: number) => sin(degrees + 90);
  const [across, centreLat] = [cos(lat) * sin(lng - centre[0]), centre[1]];
  const upwards = cos(centreLat) * sin(lat) - sin(centreLat) * cos(lat) * cos(lng - centre[0]);
  const forwards = sin(centreLat) * sin(lat) + cos(centreLat) * cos(lat) * cos(lng - centre[0]);
  const scale = (size * height) / (1 + height - forwards);
  return { x: middle.x + across * scale, y: middle.y - upwards * scale };
}

/** Which colour the Earth has at each of these places, seen from the same point. */
async function coloursOf<Name extends string>(
  page: Page,
  places: Record<Name, Place>,
  centre = START,
  radius?: number,
) {
  const names = Object.keys(places) as Name[];
  const points = await Promise.all(names.map((name) => onScreen(page, places[name], centre, radius)));
  const { colours } = await look(page, { places: points });
  const found = names.map((name, i) => {
    const [red = 0, green = 0, blue = 0] = colours[i] ?? [];
    return [name, { red, green, blue }] as const;
  });
  return Object.fromEntries(found) as Record<Name, { red: number; green: number; blue: number }>;
}

/** The radius of the globe while it shows a city, if the window has not changed since. */
const radiusAtCity = (page: Page) => Math.max(900, 1.2 * (page.viewportSize()?.height ?? 0));

/** The lines are thin, so on the small globe of a phone there are only so many blue pixels. */
const LINE = 30;

test("marks the visited cities on the globe and names them", async ({ page }) => {
  await openAtlas(page);
  // New York, London, Paris, Istanbul, Cairo and Cape Town. Sydney is on the other side.
  await expect.poll(async () => (await dots(page)).length).toBe(6);
  await expect.poll(async () => (await dots(page)).filter(({ name }) => name).length).toBeGreaterThanOrEqual(4);
});

test("draws a ring for each city on the wishlist, also around the dot of one that was visited", async ({ page }) => {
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
  const { sahara, greenland, amazon, congo, southAtlantic, northAtlantic, offNewfoundland } = await coloursOf(page, {
    ...{ sahara: [5, 23], greenland: [-42, 74], amazon: [-62, -4], congo: [22, 1] },
    ...{ southAtlantic: [-14, -14], northAtlantic: [-46, 27], offNewfoundland: [-50.5, 45.5] },
  });
  expect(sahara.red).toBeGreaterThan(130);
  expect(sahara.red - sahara.blue).toBeGreaterThan(40);
  expect(Math.min(greenland.red, greenland.blue)).toBeGreaterThan(170);
  for (const { red, green, blue } of [amazon, congo]) {
    expect(green).toBeLessThan(110);
    expect(green - Math.max(red, blue)).toBeGreaterThan(4);
  }
  // Where the sun is reflected, the water is a little greyer.
  for (const { red, green, blue } of [southAtlantic, northAtlantic, offNewfoundland]) {
    expect(blue - green).toBeGreaterThan(5);
    expect(blue - red).toBeGreaterThan(15);
  }
  // There it is only some 100 metres deep, and in the South Atlantic several thousand.
  expect(offNewfoundland.green - southAtlantic.green).toBeGreaterThan(25);
});

/** How much of this part of the page has the colour of the page itself. */
async function shareOfInk(part: Locator) {
  const ink = await part.evaluate(() => getComputedStyle(document.documentElement).backgroundColor.match(/\d+/g));
  const image = sharp(await part.screenshot({ scale: "css" })).removeAlpha();
  const pixels = await image.raw().toBuffer();
  let count = 0;
  for (let i = 0; i < pixels.length; i += 3)
    if (ink?.every((value, j) => Math.abs(Number(value) - (pixels[i + j] as number)) <= 1)) count++;
  return count / (pixels.length / 3);
}

test("keeps the texts on plain black, however bright the Earth behind them is", async ({ page, isMobile }) => {
  await openAtlas(page);
  // It lies in the desert.
  await choose(page, "Cairo");
  await expectStillness(page);
  expect(await shareOfInk(page.getByRole("region", { name: "Selected city" }))).toBeGreaterThan(0.7);
  if (!isMobile) expect(await shareOfInk(page.locator("[data-part=list]"))).toBeGreaterThan(0.7);
});

test("shades the mountains by how steep they are, but not the plains", async ({ page, isMobile }) => {
  /** Places all over an area below or above Kathmandu. */
  const area = (south: number) =>
    Array.from({ length: 60 }, (_, i): [string, Place] => [
      `${i}`,
      [83 + 0.4 * (i % 12), south + 0.25 * Math.floor(i / 12)],
    ]);
  const areas = { himalayas: Object.fromEntries(area(27.4)), ganges: Object.fromEntries(area(25)) };
  const brightnessOf = async (name: keyof typeof areas) => {
    const colours = await coloursOf(page, areas[name], [85.32, 27.71], radiusAtCity(page));
    return Object.values(colours).map(({ red, green, blue }) => (red + green + blue) / 3);
  };
  const openKathmandu = async () => {
    await openAtlas(page);
    await openByName(page, "Kathmandu");
    const middle = await middleOfFreeSpace(page);
    await expect.poll(async () => (await look(page, { at: middle })).isChosen).toBe(true);
  };
  await openKathmandu();
  await expectStillness(page);
  const before = { himalayas: await brightnessOf("himalayas"), ganges: await brightnessOf("ganges") };

  // The same map, but as flat as a sheet of paper. Green tells land from water, so that stays. From this close, a large
  // window shows the finer map. A phone has no memory to spare for it.
  const relief = sharp("src/features/globe/earth/relief-4096.avif").removeAlpha();
  const flat = await relief.linear([0, 1, 0], [128, 0, 128]).png({ compressionLevel: 1 }).toBuffer();
  const shown = isMobile ? /relief-4096/ : /relief-8192/;
  await page.route(shown, (route) => route.fulfill({ body: flat, contentType: "image/png" }));
  await openKathmandu();
  const differenceIn = async (name: keyof typeof areas) => {
    const after = await brightnessOf(name);
    return before[name].reduce((sum, shade, i) => sum + Math.abs(shade - (after[i] ?? 0)), 0) / after.length;
  };
  await expect.poll(() => differenceIn("himalayas")).toBeGreaterThan(3);
  expect(await differenceIn("ganges")).toBeLessThan(1);
});

test("joins the stops of a trip, with a whole line if it was made and with dashes if it is planned", async ({
  page,
}) => {
  await openAtlas(page);
  await expect.poll(async () => (await look(page)).dashes.length).toBeGreaterThan(10);
  const { line, dashes } = await look(page);
  expect(line).toBeGreaterThan(LINE);
  // From here, most of the way from Tokyo to Mexico City lies behind the globe.
  const middle = await middleOfFreeSpace(page);
  expect(dashes.filter((dash) => distance(dash, middle) < 0.9 * middle.radius)).toEqual([]);

  await choose(page, "Istanbul");
  await expectDotInTheMiddle(page);
  const legs = async () => (await dots(page)).filter(({ chosen }) => chosen).map((dot) => dot.legs);
  expect(await legs()).toEqual([2]);
  // The last stop, and a city that is on no trip.
  for (const [name, count] of [
    ["Cairo", 1],
    ["Cape Town", 0],
  ] as const) {
    await choose(page, name);
    await expectDotInTheMiddle(page);
    expect(await legs(), name).toEqual([count]);
  }
});

test("lays a paper plane on a route, and it points the way", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Istanbul");
  await expectDotInTheMiddle(page);
  const istanbul = await middleOfFreeSpace(page);
  // It comes from Paris, further up on the left.
  const { planes } = await look(page);
  expect(planes).toHaveLength(1);
  const [plane = { x: 0, y: 0, heading: 0 }] = planes;
  expect(plane.x).toBeLessThan(istanbul.x - 50);
  expect(plane.y).toBeLessThan(istanbul.y - 50);
  const ahead = Math.atan2(istanbul.y - plane.y, istanbul.x - plane.x);
  expect(Math.abs(plane.heading - ahead)).toBeLessThan(0.4);
});

test("shows whole routes and planes at rest to whoever prefers less movement", async ({ page }) => {
  await openAtlas(page);
  await expect.poll(async () => (await look(page)).line).toBeGreaterThan(LINE);
  const before = await look(page);
  await page.waitForTimeout(700);
  const after = await look(page);
  for (const what of ["line", "dashes", "planes"] as const) expect(after[what]).toEqual(before[what]);
});

test("draws a dashed ring where a planned trip stops, unless the city already has a mark", async ({ page }) => {
  await openAtlas(page);
  await choose(page, "Seoul");
  const middle = await middleOfFreeSpace(page);
  await expect.poll(async () => (await look(page)).stops.map((stop) => distance(stop, middle) < 3)).toEqual([true]);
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
    const { dots: found, wishes, line, dashes, planes } = await look(page);
    return { dots: found.length, wishes: wishes.length > 0, line: line > LINE, dashes: dashes.length > 0, planes };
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
  await expectDotInTheMiddle(page);
  expect(await dots(page)).toHaveLength(1);

  await openByName(page, "Nairobi");
  const middle = await middleOfFreeSpace(page);
  await expect.poll(async () => (await look(page, { at: middle })).isChosen).toBe(true);
  expect(await dots(page)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await look(page, { at: middle })).isChosen).toBe(false);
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
  await expectDotInTheMiddle(page);
  expect((await dots(page)).filter(({ chosen }) => chosen).map(({ legs }) => legs)).toEqual([3]);

  await choose(page, "Seoul");
  await expect.poll(async () => (await look(page)).stops.length).toBe(1);
  expect((await look(page)).dashes).toEqual([]);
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
    const london = await findNeighbour(page, "Paris");
    const panel = await page.getByRole("region", { name: "Selected city" }).elementHandle();
    // A fingertip rarely hits the middle of the dot.
    const { x, y } = part === "name" ? (london.name as Point) : { x: london.x + 12, y: london.y + 12 };
    if (hasTouch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("London");
    await expectDotInTheMiddle(page);
    expect(await panel?.evaluate((element) => element.isConnected)).toBe(true);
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

test("does not open a city when the globe is only dragged or the sea is clicked", async ({ page, isMobile }) => {
  await openAtlas(page);
  // Behind this point in the Atlantic, on the far side of the globe, lies Sydney.
  const { x, y } = await middleOfFreeSpace(page);
  await page.mouse.click(x + (isMobile ? 18 : 39), y + (isMobile ? 40 : 84));
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(0);

  const london = await findNeighbour(page, "Paris");
  await page.mouse.move(london.x, london.y);
  await page.mouse.down();
  await page.mouse.move(london.x - 60, london.y - 90, { steps: 5 });
  await page.mouse.move(london.x, london.y, { steps: 5 });
  await page.mouse.up();
  await page.mouse.click(london.x - 60, london.y - 40);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Paris");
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

test("can be zoomed in as far as the Earth looks sharp, with north still up", async ({ page, hasTouch }) => {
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
    /** Of the southernmost dot, Cape Town or Sydney, which the turning globe carries to the right. */
    const across = async () => (await dots(page)).sort((a, b) => b.y - a.y)[0]?.x ?? 0;
    const first = await across();
    await page.waitForTimeout(700);
    expect((await across()) - first).toBeGreaterThan(1);

    await page.keyboard.press("Shift");
    await expectRest(page);

    await choose(page, "Istanbul");
    await expectDotInTheMiddle(page);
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
    expect(after.line).toBeGreaterThan(LINE);
    expect(before.line).toBeLessThan(after.line / 2);
    expect(before.dashes.length).toBeLessThan(after.dashes.length / 2);
  });

  test("sends a plane to a chosen city and on to the next stop, where it rests", async ({ page }) => {
    await openAtlas(page);
    await page.keyboard.press("Shift");
    await expectRest(page);
    await choose(page, "Istanbul");
    /** The planes in sight, by whether they are south of Istanbul, on the way to Cairo. */
    const planesBeyond = async () => {
      const { dots: found, planes } = await look(page);
      const istanbul = found.find(({ chosen }) => chosen);
      return istanbul ? planes.map(({ y }) => y > istanbul.y) : [];
    };
    await expect.poll(planesBeyond, { intervals: [10] }).toEqual([true]);
    await expectRest(page);
    expect(await planesBeyond()).toEqual([false]);
  });

  test("brings a route back whole after a filter has hidden it", async ({ page }) => {
    await openAtlas(page);
    await page.keyboard.press("Shift");
    // The plane does not set off at once.
    await expect.poll(async () => (await look(page)).line, { timeout: A_WHILE }).toBeGreaterThan(LINE);
    await expectRest(page);
    const { line } = await look(page);
    const lineAfterClick = async () => {
      await page.getByRole("button", { name: "Planned", exact: true }).click();
      return (await look(page)).line;
    };
    expect(await lineAfterClick()).toBe(0);
    // A plane would need seconds to draw it again.
    expect(await lineAfterClick()).toBeGreaterThan(0.95 * line);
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
    // A piece of the Atlantic where nothing else is.
    const { x: left, y: top } = await onScreen(page, [-45, 30]);
    const clip = { x: Math.round(left), y: Math.round(top), width: 24, height: 24 };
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
    await expectDotInTheMiddle(page);
  });
});

test.describe("when the browser takes the graphics away", () => {
  // The app does add it again, as the end of the test shows.
  test.use({
    expectedConsole: [
      /^warning: Custom layer with id '(earth|routes)' cannot be restored .* You will need to re-add it/,
    ],
  });

  test("says so, and recovers when it gives them back", async ({ page }) => {
    const radius = radiusAtCity(page);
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
    const { biscay, spain } = await coloursOf(page, { biscay: [-6, 45.5], spain: [-4, 40] }, [2.35, 48.86], radius);
    expect(biscay.blue - biscay.red).toBeGreaterThan(30);
    expect(spain.red - spain.blue).toBeGreaterThan(15);
    const { line, planes } = await look(page);
    expect(line).toBeGreaterThan(200);
    expect(planes).toHaveLength(1);
  });
});

test.describe("when the finer relief does not come", () => {
  test.use({ expectedConsole: [/^warning: The finer relief could not be loaded|^error: Failed to load resource/] });

  test("shows the Earth without it", async ({ page, isMobile }) => {
    let asked = 0;
    await page.route(/relief-8192/, (route) => {
      asked++;
      return route.fulfill({ status: 404, body: "" });
    });
    await openAtlas(page);
    await expectStillness(page);
    // From this far away nobody would see the difference.
    expect(asked).toBe(0);
    await choose(page, "Istanbul");
    await expectDotInTheMiddle(page);
    await expect.poll(() => asked).toBe(isMobile ? 0 : 1);
    await expectStillness(page);
    const places: Record<"blackSea" | "anatolia", Place> = { blackSea: [32.5, 43], anatolia: [32.5, 39] };
    const { blackSea, anatolia } = await coloursOf(page, places, [28.96, 41.01], radiusAtCity(page));
    expect(blackSea.blue - blackSea.red).toBeGreaterThan(30);
    expect(anatolia.red - anatolia.blue).toBeGreaterThan(15);
    expect(asked).toBe(isMobile ? 0 : 1);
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

  test("explains that the maps of the Earth did not load", async ({ page }) => {
    await page.route(/heights-.*\.avif/, (route) => route.fulfill({ status: 404, body: "" }));
    await page.goto("./");
    await expectNoticeAndList(page, /^The globe could not be loaded/);
  });

  test("explains that its worker did not load", async ({ page }) => {
    await page.route(/worker/, (route) => route.fulfill({ status: 404, body: "" }));
    await page.goto("./");
    await expectNoticeAndList(page, /^The globe could not be loaded/);
  });
});
