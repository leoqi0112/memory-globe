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

/** What the globe is drawn on. The lists and panels have pictures of the landmarks besides. */
export const canvasOf = (page: Page) => page.locator("canvas.maplibregl-canvas");

/** The middle of the part of the window that is kept free for the globe, and the radius of the whole globe in it. */
export async function middleOfFreeSpace(page: Page): Promise<Point & { radius: number }> {
  const space = await page.locator(".globe-space").boundingBox();
  if (!space) throw new Error("the page has no space for the globe");
  const { x, y, width, height } = space;
  return { x: x + width / 2, y: y + height / 2, radius: 0.45 * Math.min(width, height) };
}

/** The radius of the globe while it shows a city. It stays the same when the window becomes smaller. */
export const radiusAtCity = (page: Page) => Math.max(900, 1.2 * (page.viewportSize()?.height ?? 0));

/** MapLibre says this about our own layers when the graphics are gone. The app does add them again. */
export const LOST_LAYERS =
  /^warning: Custom layer with id '(world|routes|planes)' cannot be restored .* You will need to re-add it/;

/** Takes the graphics away from the globe, as a browser may do. The result gives them back. */
export async function takeGraphics(page: Page) {
  const graphics = await canvasOf(page).evaluateHandle((canvas: HTMLCanvasElement) => {
    const extension = canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context");
    extension?.loseContext();
    return extension;
  });
  const notice = page.getByText(/^Your browser has paused the globe/);
  await expect(notice).toBeVisible();
  return async () => {
    await graphics.evaluate((extension) => extension?.restoreContext());
    await expect(notice).toHaveCount(0);
  };
}

const picture = (page: Page) => page.screenshot({ mask: overlays(page) });

/** Waits for the finer coasts, which come last. Without a graphics card, the globe looks finished for a while before. */
const expectFineCoasts = (page: Page) => expect(page.locator("[data-coasts=fine]")).toBeAttached({ timeout: A_WHILE });

/** Waits until the globe is complete, and looks the same half a second later. */
export async function expectStillness(page: Page) {
  await expectFineCoasts(page);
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

/**
 * The same for whatever is on the globe, while the sea may move. A plane that is on its way flies to the end first. Above a
 * city it can be out of sight for more than half a second, so there is a whole second between the two looks.
 */
export async function expectRest(page: Page) {
  await expect
    .poll(
      async () => {
        const before = await look(page);
        await page.waitForTimeout(1000);
        const after = await look(page);
        const marksIn = ({ dots, planes }: typeof before): Point[] => [...dots, ...planes];
        const [from, to] = [marksIn(before), marksIn(after)];
        const isSame = from.length === to.length && from.every((mark, i) => distance(mark, to[i] as Point) < 0.5);
        return isSame && Math.abs(before.lines.length - after.lines.length) <= 0.02 * before.lines.length;
      },
      { timeout: A_WHILE },
    )
    .toBe(true);
}

/** Waits until the chosen city, one that was visited, is exactly in the middle. */
export async function expectDotInPlace(page: Page) {
  await expect
    .poll(async () => {
      const [place, found] = await Promise.all([middleOfFreeSpace(page), dots(page)]);
      return found.filter(({ chosen }) => chosen).map((dot) => distance(dot, place) < 2);
    })
    .toEqual([true]);
}

export type Place = [lng: number, lat: number];
/** What the globe shows at first. */
export const START: Place = [-20, 18];

/** Where places appear on the screen while the whole globe is seen, or the region around the chosen city. */
export async function onScreen(page: Page, chosen?: Place, radius = radiusAtCity(page)) {
  const middle = await middleOfFreeSpace(page);
  const { height: windowHeight } = page.viewportSize() as { height: number };
  const size = chosen ? radius : radiusForOutline(middle.radius, windowHeight);
  const height = cameraHeight(size, windowHeight);
  const sin = (degrees: number) => Math.sin((degrees * Math.PI) / 180);
  const cos = (degrees: number) => sin(degrees + 90);
  const [centreLng, centreLat] = chosen ?? START;
  return ([lng, lat]: Place): Point => {
    const across = cos(lat) * sin(lng - centreLng);
    const upwards = cos(centreLat) * sin(lat) - sin(centreLat) * cos(lat) * cos(lng - centreLng);
    const forwards = sin(centreLat) * sin(lat) + cos(centreLat) * cos(lat) * cos(lng - centreLng);
    const scale = (size * height) / (1 + height - forwards);
    return { x: middle.x + across * scale, y: middle.y - upwards * scale };
  };
}

/** The lines are thin, so on the small globe of a phone there are only so many pixels of them. */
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
  const drawings = () => page.evaluate(() => (window as unknown as { countDrawings: () => number }).countDrawings());
  /** Once the globe is complete, and has been at rest for a second. */
  const drawingsAtRest = async () => {
    await expectFineCoasts(page);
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
