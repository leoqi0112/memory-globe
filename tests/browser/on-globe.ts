import type { Page } from "@playwright/test";
import { cameraHeight, radiusForOutline } from "../../src/features/globe/view";
import { A_WHILE, expect, test } from "./fixtures";
import { look, overlays, type Point } from "./look";

/** Opens the app and waits until the globe can be seen. */
export async function openAtlas(page: Page) {
  await page.goto("./");
  await expect(page.locator("[data-state]")).toHaveAttribute("data-state", "ready");
}

export const dots = async (page: Page) => (await look(page)).dots;

/** The middle of the part of the window that no overlay covers, and the radius of the whole globe in it. */
export async function middleOfFreeSpace(page: Page): Promise<Point & { radius: number }> {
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
export async function expectStillness(page: Page) {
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

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** The same for whatever is on the globe, while the sea may move. A plane that is on its way flies to the end first. */
export async function expectRest(page: Page) {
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
export async function expectDotInTheMiddle(page: Page) {
  await expect
    .poll(async () => {
      const [middle, found] = await Promise.all([middleOfFreeSpace(page), dots(page)]);
      return found.filter(({ chosen }) => chosen).map((dot) => distance(dot, middle) < 2);
    })
    .toEqual([true]);
}

export type Place = [lng: number, lat: number];
/** What the globe shows at first. */
export const START: Place = [-20, 18];

/** Where a place appears on the screen when the globe has this radius and is seen from above `centre`. */
export async function onScreen(page: Page, [lng, lat]: Place, centre = START, radius?: number): Promise<Point> {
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

/** The lines are thin, so on the small globe of a phone there are only so many blue pixels. */
export const LINE = 30;

/** For tests about movement. */
export async function skipWithoutGraphics(page: Page) {
  const renderer = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    return String(gl?.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? 0));
  });
  test.skip(/SwiftShader|llvmpipe/i.test(renderer), "without a graphics card there are too few frames to judge");
}

/** Counts how often the globe is drawn from now on. It has to be called before the app is opened. */
export async function countDrawings(page: Page) {
  await page.addInitScript(() => {
    let drawings = 0;
    const { drawElements } = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.drawElements = function (...how) {
      drawings++;
      drawElements.apply(this, how);
    };
    Object.assign(window, { countDrawings: () => drawings });
  });
  // The finer relief would arrive at any time, and then the globe has to be drawn once more. So it never does.
  await page.route(/relief-8192/, () => {});
  const drawings = () => page.evaluate(() => (window as unknown as { countDrawings: () => number }).countDrawings());
  /** Once the globe has been at rest for a second. */
  const drawingsAtRest = async () => {
    let before = -1;
    await expect
      .poll(
        async () => {
          const isAtRest = before === (await drawings());
          before = await drawings();
          return isAtRest;
        },
        { intervals: [1000], timeout: A_WHILE },
      )
      .toBe(true);
    return before;
  };
  return { drawings, drawingsAtRest };
}
