import type { Page } from "@playwright/test";
import sharp from "sharp";
import { COLOURS, type Picture, type Point, type Stencils, stencilsFor, type Theme, tokensIn } from "./stencils";

export type { Point } from "./stencils";

export const overlays = (page: Page) => [
  // A city or a trip has one as well, but that can have been scrolled out of its panel.
  page.locator("header").first(),
  // On a wide screen, also what can be seen between the header and the list.
  page.locator("main > div").first(),
  page.locator("[data-part=list]"),
  page.getByRole("region", { name: /^Selected (city|trip)$/ }),
  page.locator("[data-part=results]"),
  // The number of a year is as white as the marks.
  page.locator("main > p[aria-hidden]"),
];

/** The marks never change, so they have to be drawn only once. */
let stencils: Promise<Stencils> | undefined;
async function prepare(page: Page): Promise<Stencils> {
  const theme: Theme = await page.locator("[data-state]").evaluate((globe, names) => {
    const style = getComputedStyle(globe);
    return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(`--color-${name}`).trim()]));
  }, COLOURS);
  return stencilsFor(theme);
}

/**
 * To the browser, the globe is one picture, so the tests look at that picture. This finds the marks of the cities by the
 * drawings they are made from, and the streaks of the trips by the colour that only the tests give them. It also tells
 * whether there is a ring around a point, as there is around the chosen city, and which colours the Earth has at some
 * others.
 */
export async function look(page: Page, { at = { x: 0, y: 0 }, places = [] as Point[] } = {}) {
  const png = await page.screenshot({ scale: "css", mask: overlays(page), maskColor: "#000000" });
  stencils ??= prepare(page);
  return see(png, await stencils, at, places);
}

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const around = <Result>(point: Point, radius: number, steps: number, test: (x: number, y: number) => Result) =>
  Array.from({ length: steps }, (_, i) => (i * 2 * Math.PI) / steps).map((angle) =>
    test(point.x + radius * Math.cos(angle), point.y + radius * Math.sin(angle)),
  );

/** The line along which these points lie: through their middle, and in which direction. */
function axisOf(points: Point[]): Point & { angle: number } {
  const [x, y] = [mean(points.map((point) => point.x)), mean(points.map((point) => point.y))];
  const [across, down, both] = [
    mean(points.map((point) => (point.x - x) ** 2)),
    mean(points.map((point) => (point.y - y) ** 2)),
    mean(points.map((point) => (point.x - x) * (point.y - y))),
  ];
  return { x, y, angle: Math.atan2(2 * both, across - down) / 2 };
}

/** The two ends of something long. */
function endsOf(points: Point[]): [Point, Point] {
  const { x, y, angle } = axisOf(points);
  const along = (point: Point) => (point.x - x) * Math.cos(angle) + (point.y - y) * Math.sin(angle);
  const inOrder = points.toSorted((a, b) => along(a) - along(b));
  const few = Math.max(1, Math.round(points.length / 12));
  const middleOf = (some: Point[]) => ({ x: mean(some.map(({ x }) => x)), y: mean(some.map(({ y }) => y)) });
  return [middleOf(inOrder.slice(0, few)), middleOf(inOrder.slice(-few))];
}

/** Every connected area of pixels whose red, green and blue pass this test. */
function areasOf({ pixels, width, height }: Picture, test: (red: number, green: number, blue: number) => boolean) {
  const isLeft = new Uint8Array(width * height);
  for (let at = 0; at < isLeft.length; at++)
    if (test(pixels[3 * at] as number, pixels[3 * at + 1] as number, pixels[3 * at + 2] as number)) isLeft[at] = 1;
  const areas: number[][] = [];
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
    areas.push(parts);
  }
  return areas.map((parts) => parts.map((at): Point => ({ x: at % width, y: Math.floor(at / width) })));
}

/** Nothing on the Earth comes close to the colour that the routes have in the tests. */
const isStreak = (red: number, green: number, blue: number) => Math.min(red, blue) - green > 60;
/** Of the body of a plane: white and grey, and never warm. */
const isBody = (red: number, green: number, blue: number) =>
  red > 95 && red <= green + 4 && green <= blue + 4 && blue - red < 50;
/** Of its fin and the tips of its wings, which are teal. Even its shadow on the sea is bluer than that. */
const isTeal = (red: number, green: number, blue: number) =>
  red < 48 && green > 125 && green < 185 && blue - green > 10 && blue - green < 32;

/** Everything there is to see in such a picture. */
export async function see(png: Buffer, stencils: Stencils, at: Point, places: Point[]) {
  const { data: pixels, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const picture = { pixels, width, height };
  /** Beyond the edge of the picture it is black, as it is on the windows. Space is a little lighter. */
  const colourAt = (x: number, y: number): [red: number, green: number, blue: number] => {
    const start = (Math.round(y) * width + Math.round(x)) * 3;
    const isInside = x >= 0 && x < width - 1;
    return isInside ? [pixels[start] ?? 0, pixels[start + 1] ?? 0, pixels[start + 2] ?? 0] : [0, 0, 0];
  };

  const tokens = tokensIn(picture, stencils);
  const isOnToken = (place: Point, reach: number) => tokens.some((token) => apart(token, place) < reach);
  /** White, with the dark edge that all names have. */
  const isLetter = (x: number, y: number) =>
    Math.min(...colourAt(x, y)) > 185 && [-2, 2].some((aside) => Math.max(...colourAt(x + aside, y)) < 105);

  /** The ring is fine and white, and there is something darker on both sides of it. */
  const isChosen = (point: Point) => {
    const whiteness = (radius: number) => around(point, radius, 24, (x, y) => Math.min(...colourAt(x, y)));
    const [inside, outside] = [whiteness(12.5), whiteness(18.5)];
    const ring = [14.75, 15.5, 16.25].map(whiteness).reduce((a, b) => a.map((value, i) => Math.max(value, b[i] ?? 0)));
    const isRing = ring.filter((value, i) => value > 205 && value - 18 > Math.max(inside[i] ?? 0, outside[i] ?? 0));
    return isRing.length > 13;
  };

  // ---- The routes. A city on a planned trip has the same colour in its middle.
  const streaks = areasOf(picture, isStreak).filter((area) => area.length > 5 && !isOnToken(axisOf(area), 4));

  // ---- The planes. Each hides a piece of its streak, so there is something white where that ends.
  const found = streaks.flatMap((area) =>
    endsOf(area).flatMap((end) => {
      if (area.length < 20) return [];
      const { x, y, angle } = axisOf(area.filter((point) => apart(point, end) < 24));
      const isAhead = (end.x - x) * Math.cos(angle) + (end.y - y) * Math.sin(angle) > 0;
      const way = isAhead ? angle : angle + Math.PI;
      const placeAt = (far: number, aside: number) => ({
        x: end.x + far * Math.cos(way) + aside * Math.sin(way),
        y: end.y + far * Math.sin(way) - aside * Math.cos(way),
      });
      const isPlaneAt = (far: number, aside: number) => {
        const { x, y } = placeAt(far, aside);
        return isBody(...colourAt(x, y)) && !isLetter(x, y) && !isOnToken({ x, y }, 13);
      };
      const body = Array.from({ length: 64 }, (_, far) =>
        [-3, -2, -1, 0, 1, 2, 3].some((side) => isPlaneAt(far, side)),
      );
      const start = body.indexOf(true);
      // It has no gaps.
      const stop = body.findIndex((is, far) => far > start && !is && !body[far + 1] && !body[far + 2]);
      const long = stop - start;
      if (start < 0 || start > 8 || long < 14) return [];
      const sides = [-9, -8, -7, 7, 8, 9];
      const whiteAt = (far: number) =>
        [-6, -3, 0, 3, 6].flatMap((step) => sides.map((aside) => isPlaneAt(far + step, aside))).filter(Boolean).length;
      // Snow and clouds are as white, but nowhere as narrow as its nose.
      if (Math.min(whiteAt(start + long / 6), whiteAt(stop - long / 6)) > 9) return [];
      const middle = start + long / 2;
      /** On which side of its middle there is more teal. That is where its tail is. */
      let tail = 0;
      const reach = Math.round(0.7 * long);
      for (let far = -reach; far <= reach; far++)
        for (let aside = -reach; aside <= reach; aside++) {
          const { x, y } = placeAt(middle + far, aside);
          if (isTeal(...colourAt(x, y))) tail += far;
        }
      // Without it, this is a letter, snow or a cloud, or else a plane that flies straight away from us.
      return tail ? [{ ...placeAt(middle, 0), heading: tail < 0 ? way : way + Math.PI, long }] : [];
    }),
  );
  // Most are found from both sides.
  const planes: typeof found = [];
  for (const plane of found.toSorted((a, b) => b.long - a.long))
    if (!planes.some((other) => apart(other, plane) < 40)) planes.push(plane);

  // ---- Which of the routes are in dashes
  /** What hides the rest of a streak beyond this end of it, if anything does. */
  const coverOf = (end: Point, other: Point) => {
    const way = Math.atan2(end.y - other.y, end.x - other.x);
    const ahead = [4, 8, 12, 16].flatMap((far) =>
      [-0.3, 0, 0.3].map((turn) => ({ x: end.x + far * Math.cos(way + turn), y: end.y + far * Math.sin(way + turn) })),
    );
    const token = tokens.find((token) => ahead.some((place) => apart(token, place) < 10));
    if (token) return token.token.endsWith("visited") ? "visited city" : "city to come";
    if (ahead.some(({ x, y }) => Math.max(...colourAt(x, y)) === 0)) return "window";
    const isHidden = ahead.some(
      (place) => isLetter(place.x, place.y) || planes.some((plane) => apart(plane, place) < 24),
    );
    return isHidden ? "something else" : "nothing";
  };
  const kindOf = (area: Point[]): "line" | "dash" | "scrap" => {
    const [start, end] = endsOf(area);
    // What can be seen between the wings of a plane tells nothing.
    if (planes.some((plane) => area.every((point) => apart(plane, point) < 30))) return "scrap";
    if (apart(start, end) > 48) return "line";
    const covers = [coverOf(start, end), coverOf(end, start)];
    // A whole line belongs to a trip that was made, and then all its cities have been visited.
    if (covers.includes("nothing") || covers.includes("city to come")) return "dash";
    return covers.includes("window") ? "scrap" : "line";
  };
  const dashes = streaks.filter((area) => kindOf(area) === "dash");
  const lines = streaks.filter((area) => kindOf(area) === "line").flat();
  const onLines = new Set(lines.map(({ x, y }) => y * width + x));

  const dots = tokens
    .filter(({ token }) => token.endsWith("visited"))
    .map(({ token, x, y }) => {
      const lettersAround = (middle: Point) => {
        let letters = 0;
        for (let atY = middle.y - 7; atY < middle.y + 7; atY++)
          for (let atX = middle.x - 22; atX < middle.x + 23; atX++)
            if (isLetter(atX, atY) && !isOnToken({ x: atX, y: atY }, 12)) letters++;
        return letters;
      };
      const [name] = [
        ...[
          { x: x + 38, y },
          { x: x - 38, y },
        ],
        ...[
          { x, y: y + 20 },
          { x, y: y - 20 },
        ],
      ]
        .map((middle) => ({ ...middle, letters: lettersAround(middle) }))
        .toSorted((a, b) => b.letters - a.letters);
      const isLine = around({ x, y }, 60, 360, (x, y) => onLines.has(Math.round(y) * width + Math.round(x)));
      return {
        x,
        y,
        /** Where its name is: at one of its sides, below it or above it. */
        name: name && name.letters > 45 ? { x: name.x, y: name.y } : null,
        chosen: isChosen({ x, y }),
        /** Whether it is on the wishlist as well. Then there is a ring around its dot. */
        wished: token === "wished-and-visited",
        /** How many whole lines lead away from it. */
        legs: isLine.filter((is, i) => is && ![1, 2, 3, 4].some((step) => isLine.at(i - step))).length,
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
    /** All pixels of whole lines. The light is wider where a plane has just passed, so there are more of them then. */
    lines,
    dashes: middlesOf(dashes.map(axisOf)),
    planes: planes.map(({ x, y, heading }) => ({ x, y, heading })),
    isChosen: isChosen(at),
    /** The average colour of the pixels around each place. */
    colours: places.map((place) => {
      const near = [-3, -2, -1, 0, 1, 2, 3].flatMap((right) =>
        [-3, -2, -1, 0, 1, 2, 3].map((down) => colourAt(Math.round(place.x) + right, Math.round(place.y) + down)),
      );
      return [0, 1, 2].map((part) => Math.round(mean(near.map((colour) => colour[part] as number))));
    }) as [red: number, green: number, blue: number][],
  };
}
