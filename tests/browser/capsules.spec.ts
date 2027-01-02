import type { Locator } from "@playwright/test";
import {
  card,
  choose,
  expect,
  openTrip,
  openView,
  plate,
  results,
  rowOf,
  searchFor,
  test,
  withDatabase,
} from "./fixtures";
import { openAtlas } from "./on-globe";

/** How opaque each dot of a picture is, from 0 to 255, row by row, and how many of them make up a row. */
const opacities = (canvas: Locator) =>
  canvas.evaluate((canvas: HTMLCanvasElement) => {
    const [width, height] = [canvas.width || 1, canvas.height || 1];
    // Chrome complains about reading a canvas again and again, unless it is one that is meant for that.
    const copy = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true });
    copy?.drawImage(canvas, 0, 0);
    const colours = Array.from(copy?.getImageData(0, 0, width, height).data ?? []);
    return { width, values: colours.filter((_, i) => i % 4 === 3) };
  });

/** All pictures of landmarks in a part of the page, once each of them is there. */
async function drawingsIn(part: Locator): Promise<string[]> {
  const drawings: string[] = [];
  for (const canvas of await part.locator("canvas").all()) {
    // Those far down in a list are drawn when someone gets there.
    await canvas.scrollIntoViewIfNeeded();
    /** How much of it is covered. */
    const painted = async () => {
      const { values } = await opacities(canvas);
      return values.filter((value) => value === 255).length / values.length;
    };
    await expect.poll(painted).toBeGreaterThan(0.15);
    drawings.push(await canvas.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL()));
  }
  return drawings;
}

/** How many pixels lie between a landmark and a round button. */
async function roomBetween(canvas: Locator, button: Locator): Promise<number> {
  const [box, round, { width, values }] = [
    await canvas.boundingBox(),
    await button.boundingBox(),
    await opacities(canvas),
  ];
  if (!box || !round) throw new Error("Cannot see both of them");
  const [x, y] = [round.x + round.width / 2 - box.x, round.y + round.height / 2 - box.y];
  const dot = box.width / width;
  const distances = values.flatMap((value, i) =>
    value ? [Math.hypot(((i % width) + 0.5) * dot - x, (Math.floor(i / width) + 0.5) * dot - y)] : [],
  );
  return distances.reduce((least, distance) => Math.min(least, distance)) - round.width / 2;
}

const howManyDiffer = (drawings: string[]) => new Set(drawings).size;

test("shows each city with its landmark in the lists of cities, trips and years", async ({ page }) => {
  await openAtlas(page);
  const cities = await drawingsIn(page.locator("[data-part=list]"));
  expect(cities).toHaveLength(12);
  expect(howManyDiffer(cities)).toBe(12);

  await openView(page, "Trips");
  const ofTrip = await drawingsIn(rowOf(page, "London to Cairo"));
  expect(ofTrip).toHaveLength(4);
  expect(howManyDiffer(ofTrip)).toBe(4);
  expect(await drawingsIn(rowOf(page, "Across the Pacific"))).toHaveLength(4);

  await openView(page, "Timeline");
  // New York, and then the cities of the trip, which look as they do there.
  const [, ...ofYear] = await drawingsIn(rowOf(page, "2024"));
  expect(ofYear).toEqual(ofTrip);
  expect(await drawingsIn(rowOf(page, "2018"))).toHaveLength(1);
});

test("shows them among the results of the search as well, also for places that are not in the atlas", async ({
  page,
}) => {
  await openAtlas(page);
  await searchFor(page, "united");
  await expect(results(page).getByRole("listitem")).toHaveCount(10);
  const drawings = await drawingsIn(results(page));
  expect(drawings).toHaveLength(10);
  expect(howManyDiffer(drawings)).toBeGreaterThan(3);
});

test("shows one at each stop of a trip", async ({ page }) => {
  await openAtlas(page);
  await openTrip(page, "London to Cairo");
  const drawings = await drawingsIn(plate(page));
  expect(drawings).toHaveLength(4);
  expect(howManyDiffer(drawings)).toBe(4);
});

test("says how many more cities a trip leads to than there is room for", async ({ page }) => {
  await openAtlas(page);
  const cities = ["Q90", "Q84", "Q406", "Q85", "Q60", "Q5465", "Q3130", "Q1156", "Q1490"];
  await withDatabase(page, {
    trips: [
      {
        ...{
          id: "trip-far",
          name: "Far and wide",
          status: "planned",
          start: null,
          end: null,
          notes: "",
          origin: "user",
        },
        ...{ createdAt: "2026-01-02T03:04:05.000Z", updatedAt: "2026-01-02T03:04:05.000Z" },
        stops: cities.map((cityId) => ({ id: `stop-${cityId}`, cityId })),
      },
    ],
  });
  await page.reload();
  await openView(page, "Trips");
  expect(await drawingsIn(rowOf(page, "Far and wide"))).toHaveLength(5);
  await expect(rowOf(page, "Far and wide").getByText("+4", { exact: true })).toBeVisible();
});

test("draws the landmark of a city at the top of its panel, as sharp as the screen is", async ({ page }) => {
  await openAtlas(page);
  const drawings: string[] = [];
  for (const name of ["Istanbul", "Paris"]) {
    await choose(page, name);
    drawings.push(...(await drawingsIn(card(page))));
  }
  expect(drawings).toHaveLength(2);
  expect(howManyDiffer(drawings)).toBe(2);
  const [dots, wanted] = await card(page)
    .locator("canvas")
    .evaluate((canvas: HTMLCanvasElement) => [canvas.width, canvas.clientWidth * Math.min(devicePixelRatio, 3)]);
  expect(Math.abs(Number(dots) - Number(wanted))).toBeLessThan(1);
});

test("keeps the landmark clear of the button that closes the panel of its city", async ({ page, isMobile }) => {
  await openAtlas(page);
  const phones = [
    { width: 390, height: 844 },
    { width: 320, height: 568 },
    { width: 844, height: 390 },
  ];
  const windows = [
    { width: 1024, height: 768 },
    { width: 1440, height: 900 },
  ];
  for (const size of isMobile ? phones : windows) {
    await page.setViewportSize(size);
    // One with towers all around, and the widest ones.
    for (const name of ["Istanbul", "Cape Town", "Sydney"]) {
      await choose(page, name);
      await drawingsIn(card(page));
      const room = await roomBetween(card(page).locator("canvas"), card(page).getByRole("button", { name: "Close" }));
      expect(room, `${name} at ${size.width} x ${size.height}`).toBeGreaterThan(5);
    }
  }
});
