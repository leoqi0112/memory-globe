import type { Page } from "@playwright/test";
import sharp from "sharp";
import { bluesOf, COLOURS, type Fit, planeAt, type Stencils, stencilsFor, type Theme, tokensIn } from "./stencils";

export type Point = { x: number; y: number };

export const overlays = (page: Page) => [
  page.locator("header"),
  // On a wide screen, also what can be seen between the header and the list.
  page.locator("main > div").first(),
  page.locator("[data-part=list]"),
  page.getByRole("region", { name: /^Selected (city|trip)$/ }),
  page.locator("[data-part=results]"),
];

/** The colours of the app, and the drawings in these colours. */
export type Tools = { theme: Theme; stencils: Stencils };
/** They never change, so they have to be prepared only once. */
let tools: Promise<Tools> | undefined;
async function prepare(page: Page): Promise<Tools> {
  const theme: Theme = await page.evaluate((names) => {
    const style = getComputedStyle(document.documentElement);
    return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(`--color-${name}`).trim()]));
  }, COLOURS);
  return { theme, stencils: await stencilsFor(theme) };
}

/** A connected area of one colour: its middle, all pixels that belong to it, and how many times longer than wide it is. */
type Area = Point & { stretch: number; parts: number[] };

const isCompact = ({ stretch }: Area) => stretch < 1.6;
const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const around = <Result>(point: Point, radius: number, steps: number, test: (x: number, y: number) => Result) =>
  Array.from({ length: steps }, (_, i) => (i * 2 * Math.PI) / steps).map((angle) =>
    test(point.x + radius * Math.cos(angle), point.y + radius * Math.sin(angle)),
  );

/**
 * To the browser, the globe is one picture, so the tests look at that picture. This finds the tokens of the cities and
 * the planes by the drawings they are made from, and the whole lines and the dashes of the trips by their colours and
 * shapes. It also tells whether there is a ring around a point, as there is around the chosen city, and which colours
 * the Earth has at some others.
 */
export async function look(page: Page, { at = { x: 0, y: 0 }, places = [] as Point[] } = {}) {
  const png = await page.screenshot({ scale: "css", mask: overlays(page), maskColor: "#000000" });
  tools ??= prepare(page);
  return see(png, await tools, at, places);
}

/** Everything there is to see in such a picture. */
export async function see(png: Buffer, { theme, stencils }: Tools, at: Point, places: Point[]) {
  const { data: pixels, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const picture = { pixels, width, height };

  const read = (name: string) => [1, 3, 5].map((i) => Number.parseInt(theme[name]?.slice(i, i + 2) ?? "", 16));
  const [visited, planned, ink, paper] = [read("visited"), read("planned"), read("ink"), read("paper")];

  /**
   * Whether a pixel has nearly this colour. The sea, the desert and the landmarks have similar ones, and the edges of
   * everything are mixed with what lies next to them.
   */
  const is = (colour: number[], x: number, y: number, tolerance = 22) => {
    const start = (Math.round(y) * width + Math.round(x)) * 3;
    return colour.every((value, i) => Math.abs((pixels[start + i] ?? -999) - value) < tolerance);
  };

  /** Every connected area of pixels whose red, green and blue pass this test. */
  const areasOf = (test: (red: number, green: number, blue: number) => boolean) => {
    const isLeft = new Uint8Array(width * height);
    for (let at = 0; at < isLeft.length; at++)
      if (test(pixels[3 * at] as number, pixels[3 * at + 1] as number, pixels[3 * at + 2] as number)) isLeft[at] = 1;
    const areas: Area[] = [];
    for (let start = 0; start < isLeft.length; start++) {
      if (!isLeft[start]) continue;
      isLeft[start] = 0;
      const parts = [start];
      // It grows while it is being walked through.
      for (const at of parts)
        for (const step of [1, width - 1, width, width + 1])
          for (const next of [at - step, at + step])
            if (isLeft[next]) {
              isLeft[next] = 0;
              parts.push(next);
            }
      const mean = (value: (x: number, y: number) => number) =>
        parts.reduce((sum, at) => sum + value(at % width, Math.floor(at / width)), 0) / parts.length;
      const [x, y] = [mean((x) => x), mean((_, y) => y)];
      const [across, down] = [mean((at) => (at - x) ** 2), mean((_, at) => (at - y) ** 2)];
      const both = mean((atX, atY) => (atX - x) * (atY - y));
      const [middle, difference] = [(across + down) / 2 + 1 / 12, Math.hypot((across - down) / 2, both)];
      areas.push({ x, y, parts, stretch: Math.sqrt((middle + difference) / (middle - difference)) });
    }
    return areas;
  };

  // ---- The tokens
  const tokens = tokensIn(picture, stencils);

  /** In which of 24 directions there is such a pixel, as far away as one of these distances. */
  const ringOf = (colour: number[], point: Point, radii: number[], tolerance: number) =>
    radii
      .map((radius) => around(point, radius, 24, (x, y) => is(colour, x, y, tolerance)))
      .reduce((found, next) => found.map((isThere, i) => isThere || next[i] === true));
  /** The white ring has ink on both sides. The star of a city on the wishlist covers a part of it. */
  const isChosen = (point: Point) => {
    const inside = ringOf(ink, point, [12.4, 13], 100);
    const white = ringOf(paper, point, [14.6, 15, 15.4], 60);
    const outside = ringOf(ink, point, [17, 17.6], 100);
    return white.filter((isThere, i) => isThere && inside[i] && outside[i]).length > 15;
  };

  // ---- The lines
  /** Lines and dashes have a white edge on both sides. */
  const isLined = (area: Area) => {
    if (isCompact(area) || area.parts.length < 8) return false;
    const isInside = area.parts.filter((at) => {
      const [x, y] = [at % width, Math.floor(at / width)];
      return Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 8).some((angle) =>
        [-1, 1].every((side) =>
          [1.5, 2.5, 3.5].some((far) =>
            is(paper, x + side * far * Math.cos(angle), y + side * far * Math.sin(angle), 90),
          ),
        ),
      );
    });
    return isInside.length > 0.5 * area.parts.length;
  };
  /**
   * Without the parts of a token beside what is drawn on it. The colour has to be more exact here, since the water at a
   * landmark can look much like a line, with foam on both sides.
   */
  const linesIn = ([r = 0, g = 0, b = 0]: number[]) =>
    areasOf((red, green, blue) => Math.max(Math.abs(red - r), Math.abs(green - g), Math.abs(blue - b)) < 16).filter(
      (area) => isLined(area) && !tokens.some((token) => apart(token, area) < 9),
    );
  const blue = linesIn(visited);
  // A single one can be a sail.
  const dashes = linesIn(planned).filter((dash, _, all) =>
    all.some((other) => other !== dash && apart(dash, other) < 45),
  );
  const pixelsOf = (areas: Area[]) => new Set(areas.flatMap(({ parts }) => parts));
  const crossing = (painted: Set<number>, point: Point, radius: number) =>
    around(point, radius, 360, (x, y) => painted.has(Math.round(y) * width + Math.round(x)));

  // ---- The planes. The tips of their wings are blue, even if they are blurred, and all of them lie on a line.
  const planes: Fit[] = [];
  const onAny = pixelsOf([...blue, ...dashes]);
  for (const tip of areasOf((red, green, blue) => blue > green + 75 && blue > red + 120)) {
    if (tip.parts.length < 2 || tip.parts.length > 30 || tokens.some((token) => apart(token, tip) < 9)) continue;
    if (planes.some((plane) => apart(plane, tip) < 16)) continue;
    if (![0, 5, 10, 15, 20, 25, 30, 35].some((radius) => crossing(onAny, tip, radius).includes(true))) continue;
    const plane = planeAt(picture, stencils, tip);
    if (plane.share > 0.72) planes.push(plane);
  }
  // What is blue on them is no part of a line.
  const blues = planes.flatMap(bluesOf);
  const onLines = pixelsOf(blue.filter((area) => !blues.some((place) => apart(place, area) < 3.5)));

  const dots = tokens
    .filter(({ token }) => token === "visited" || token === "wished-and-visited")
    .map(({ token, x, y }) => {
      /** Counts the pixels of letters: white with ink right beside it. On some systems they are thinner than on others. */
      const lettersAround = (middle: Point) => {
        let letters = 0;
        for (let atY = middle.y - 7; atY < middle.y + 7; atY++)
          for (let atX = middle.x - 22; atX < middle.x + 23; atX++)
            if (
              is(paper, atX, atY, 90) &&
              [-2, 2].some((aside) => is(ink, atX + aside, atY, 75)) &&
              !tokens.some((other) => apart(other, { x: atX, y: atY }) < 13)
            )
              letters++;
        return letters;
      };
      const [name] = [
        { x: x + 36, y },
        { x: x - 36, y },
        { x, y: y + 21 },
      ]
        .map((middle) => ({ ...middle, letters: lettersAround(middle) }))
        .toSorted((a, b) => b.letters - a.letters);
      const isLine = crossing(onLines, { x, y }, 60);
      return {
        x,
        y,
        /** Where its name is: at one of its sides, or below it. Above it there is its landmark. */
        name: name && name.letters > 45 ? { x: name.x, y: name.y } : null,
        chosen: isChosen({ x, y }),
        /** Whether it is on the wishlist as well. Then there is a small star at its upper right. */
        wished: token === "wished-and-visited",
        /** How many whole lines lead away from it. */
        legs: isLine.filter((is, i) => is && ![1, 2, 3].some((step) => isLine.at(i - step))).length,
      };
    });

  const middlesOf = (points: Point[]) => points.map(({ x, y }) => ({ x, y }));
  return {
    /** The cities that were visited. */
    dots,
    /** Those that are only on the wishlist. */
    wishes: middlesOf(tokens.filter(({ token }) => token === "wished")),
    /** The stops of planned trips that are neither. */
    stops: middlesOf(tokens.filter(({ token }) => token === "planned")),
    /** How many pixels of whole lines there are. */
    line: onLines.size,
    dashes: middlesOf(dashes),
    planes: planes.map(({ x, y, stencil: { turn } }) => ({
      x,
      y,
      heading: Math.atan2(-Math.cos(turn), Math.sin(turn)),
    })),
    isChosen: isChosen(at),
    /** The average colour of the pixels around each place. */
    colours: places.map((place) =>
      [0, 1, 2].map((part) => {
        let sum = 0;
        for (let y = -3; y <= 3; y++)
          for (let x = -3; x <= 3; x++)
            sum += pixels[((Math.round(place.y) + y) * width + Math.round(place.x) + x) * 3 + part] as number;
        return Math.round(sum / 49);
      }),
    ) as [red: number, green: number, blue: number][],
  };
}
