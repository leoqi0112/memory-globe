import sharp from "sharp";
import { PICTURES, type Shape } from "../../src/features/globe/marks";

/** The colours of the app by their names. */
export type Theme = Record<string, string>;
export type Point = { x: number; y: number };
/** How one of the app's marks can lie on the screen. Its middle can be anywhere between four pixels. */
type Way = { size: number; right: number; down: number };
/**
 * A mark that lies like this: the pixels it covers, seen from its middle, and their colours. They come in no order, so
 * that the first of them are a sample of all. Each mark has a white rim, and these are its outermost points in twelve
 * directions. Around it lies a soft shadow.
 */
type Stencil = Way & { pixels: Int16Array; rim: Point[]; middle: number[]; shadow: Point[] };
/** So many numbers belong to a pixel: how far right and down it is, and how red, green and blue. */
const PARTS = 5;

const TOKENS = ["visited", "wished", "wished-and-visited", "planned"] as const;
export type Token = (typeof TOKENS)[number];
export type Stencils = Record<Token, Stencil[]>;
const shapesOf = (token: Token): Shape[] => PICTURES[token];

/** The names of all colours in the marks. */
export const COLOURS = [
  ...new Set(
    TOKENS.flatMap((token) => shapesOf(token).flatMap(({ fill, stroke }) => [fill ?? [], stroke ?? []].flat())),
  ),
];

/** The side of the square in which each of them is drawn. */
const SIDE = 46;

/** Draws a mark of the app the way a browser does, once for each of these places. */
async function draw(token: Token, theme: Theme, ways: Way[]): Promise<Stencil[]> {
  const paint = (colour: string | undefined) => (colour ? theme[colour] : "none");
  const shapes = shapesOf(token).map(
    ({ path, fill, stroke, width = 1, alpha = 1 }) =>
      `<path d="${path}" fill="${paint(fill)}" stroke="${paint(stroke)}" stroke-width="${width}" opacity="${alpha}"/>`,
  );
  const uses = ways.map(({ size, right, down }, i) => {
    const middle = `translate(${(i + 0.5) * SIDE + right} ${SIDE / 2 + down})`;
    return `<use href="#it" transform="${middle} scale(${size})"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ways.length * SIDE}" height="${SIDE}"><defs><g id="it">${shapes.join("")}</g></defs>${uses.join("")}</svg>`;
  const { data, info } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return ways.map((way, i): Stencil => {
    const [pixels, shadow]: [number[][], Point[]] = [[], []];
    const rim = new Map<number, Point>();
    for (let y = -SIDE / 2; y < SIDE / 2; y++)
      for (let x = -SIDE / 2; x < SIDE / 2; x++) {
        const at = ((y + SIDE / 2) * info.width + (i + 0.5) * SIDE + x) * 4;
        const [red = 0, green = 0, blue = 0, alpha = 0] = data.subarray(at, at + 4);
        if (alpha === 255) pixels.push([x, y, red, green, blue]);
        else if (alpha > 0) shadow.push({ x, y });
        if (alpha < 200 || Math.min(red, green, blue) < 180) continue;
        const direction = Math.floor((Math.atan2(y, x) / (2 * Math.PI) + 1) * 12) % 12;
        const outermost = rim.get(direction) ?? { x: 0, y: 0 };
        if (Math.hypot(x, y) > Math.hypot(outermost.x, outermost.y)) rim.set(direction, { x, y });
      }
    const mixed = pixels.map((pixel, i) => ({ pixel, at: (i * 0.618034) % 1 })).toSorted((a, b) => a.at - b.at);
    return {
      ...way,
      pixels: Int16Array.from(mixed.flatMap(({ pixel }) => pixel)),
      rim: Array.from({ length: 12 }, (_, i) => rim.get(i) ?? { x: 0, y: 0 }),
      middle: pixels.find(([x, y]) => x === 0 && y === 0)?.slice(2) ?? [],
      shadow,
    };
  });
}

const steps = (count: number, from: number, to: number) =>
  Array.from({ length: count }, (_, i) => from + ((to - from) * i) / (count - 1));

export async function stencilsFor(theme: Theme): Promise<Stencils> {
  const between = [0, 0.5].flatMap((right) => [0, 0.5].map((down) => ({ right, down })));
  // How large they are depends on the size of the globe.
  const ways = steps(8, 0.8, 1.15).flatMap((size) => between.map((place) => ({ size, ...place })));
  const drawn = await Promise.all(TOKENS.map(async (token) => [token, await draw(token, theme, ways)]));
  return Object.fromEntries(drawn) as Stencils;
}

/** A picture of the page, three numbers for each pixel. */
export type Picture = { pixels: Uint8Array; width: number; height: number };

/** How different two colours may be: a mark never lies on the pixels in quite the same way. */
const TOLERANCE = 56;
/** The same in its middle, where it has only one colour. */
const TOLERANCE_INSIDE = 10;

function isLike(pixels: Uint8Array, at: number, colour: ArrayLike<number>, from: number, tolerance: number): boolean {
  for (let part = 0; part < 3; part++)
    if (Math.abs((pixels[at + part] as number) - (colour[from + part] as number)) > tolerance) return false;
  return true;
}

/** Whether a pixel of the picture looks like one of a stencil whose middle is here. */
function isThere({ pixels, width, height }: Picture, stencil: Int16Array, i: number, x: number, y: number) {
  const [atX, atY] = [x + (stencil[i] as number), y + (stencil[i + 1] as number)];
  if (atX < 0 || atY < 0 || atX >= width || atY >= height) return false;
  return isLike(pixels, (atY * width + atX) * 3, stencil, i + 2, TOLERANCE);
}

/** How much of a mark there is in a picture. */
function shareOf(picture: Picture, { pixels }: Stencil, x: number, y: number): number {
  let found = 0;
  for (let i = 0; i < pixels.length; i += PARTS) if (isThere(picture, pixels, i, x, y)) found++;
  return (found * PARTS) / pixels.length;
}

/** The same from a few of its pixels. In most places the first ones already tell that it is not there. */
function guessOf(picture: Picture, { pixels }: Stencil, x: number, y: number): number {
  const count = Math.min(40, pixels.length / PARTS);
  let found = 0;
  for (let i = 0; i < count; i++) {
    if (i === 10 && found < 3) return 0;
    if (isThere(picture, pixels, i * PARTS, x, y)) found++;
  }
  return found / count;
}

type Guess = Point & { stencil: Stencil };
type Fit = Guess & { share: number };

/** The one that fits best. A large mark is less likely to fit by chance than a small one. */
function bestOf(picture: Picture, guesses: Guess[]): Fit {
  const proofOf = ({ share, stencil }: Fit) => (share - 0.4) * Math.sqrt(stencil.pixels.length);
  const inOrder = (some: Guess[], measure: typeof shareOf): Fit[] =>
    some
      .map((guess) => ({ ...guess, share: measure(picture, guess.stencil, guess.x, guess.y) }))
      .toSorted((a, b) => proofOf(b) - proofOf(a));
  const [fit] = inOrder(inOrder(guesses, guessOf).slice(0, 24), shareOf);
  return fit as Fit;
}

/** All pixels that are not further from this one than that to the right, to the left, up or down. */
const pixelsAround = ({ x, y }: Point, reach: number): Point[] =>
  steps(2 * reach + 1, -reach, reach).flatMap((right) =>
    steps(2 * reach + 1, -reach, reach).map((down) => ({ x: x + right, y: y + down })),
  );

/** The whitest of the nine values around each pixel. */
function spread(values: Uint8Array, width: number): Uint8Array {
  const along = (from: Uint8Array, step: number) => {
    const to = new Uint8Array(from.length);
    for (let at = step; at < from.length - step; at++)
      to[at] = Math.max(from[at - step] as number, from[at] as number, from[at + step] as number);
    return to;
  };
  return along(along(values, 1), width);
}

const AROUND = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** All marks in a picture, and where they are on the page. One can lie half below another. */
export function tokensIn(picture: Picture, stencils: Stencils): { token: Token; x: number; y: number }[] {
  const { pixels, width, height } = picture;
  const least = new Uint8Array(width * height);
  for (let at = 0; at < least.length; at++)
    least[at] = Math.min(pixels[3 * at] as number, pixels[3 * at + 1] as number, pixels[3 * at + 2] as number);
  // It is enough to look at every second pixel, as long as white may be one pixel away.
  const white = spread(least, width);
  const guesses: { token: Token; x: number; y: number; share: number }[] = [];
  for (const token of TOKENS) {
    const { middle } = stencils[token][0] as Stencil;
    const isMiddle = new Uint8Array(width * height);
    for (let at = 0; at < isMiddle.length; at++)
      isMiddle[at] = Number(isLike(pixels, 3 * at, middle, 0, TOLERANCE_INSIDE));
    for (const stencil of [2, 14, 26].map((i) => stencils[token][i] as Stencil)) {
      const rim = stencil.rim.map(({ x, y }) => y * width + x);
      for (let y = 12; y < height - 12; y += 2)
        for (let x = 12; x < width - 12; x += 2) {
          const at = y * width + x;
          // Where another mark covers its middle, it can still be seen beside that.
          if (![0, 2, -2, 2 * width, -2 * width].some((step) => isMiddle[at + step])) continue;
          let whites = 0;
          for (const step of rim) if ((white[at + step] as number) > 160) whites++;
          if (whites < 5) continue;
          for (const [right, down] of AROUND) {
            const share = guessOf(picture, stencil, x + right, y + down);
            if (share > 0.3) guesses.push({ token, x: x + right, y: y + down, share });
          }
        }
    }
  }
  const fits: (Fit & { token: Token })[] = [];
  for (const { token, x, y } of guesses.toSorted((a, b) => b.share - a.share))
    if (!fits.some((fit) => fit.token === token && Math.hypot(fit.x - x, fit.y - y) < 4)) {
      const ways = pixelsAround({ x, y }, 2).flatMap((place) =>
        stencils[token].map((stencil) => ({ ...place, stencil })),
      );
      fits.push({ ...bestOf(picture, ways), token });
    }

  /** What belongs to a mark that has been found already, or lies in its shadow. */
  const taken = new Uint8Array(width * height);
  return fits
    .toSorted((a, b) => b.share - a.share)
    .filter(({ stencil: { pixels, shadow }, x, y }) => {
      const own = Array.from({ length: pixels.length / PARTS }, (_, i) => i * PARTS);
      const placeOf = (i: number) => (y + (pixels[i + 1] as number)) * width + x + (pixels[i] as number);
      const free = own.filter((i) => !taken[placeOf(i)]);
      const alike = free.filter((i) => isThere(picture, pixels, i, x, y));
      if (free.length < 0.2 * own.length || alike.length < 0.78 * free.length) return false;
      for (const i of own) taken[placeOf(i)] = 1;
      for (const place of shadow) taken[(y + place.y) * width + x + place.x] = 1;
      return true;
    })
    .map(({ token, x, y, stencil: { right, down } }) => ({ token, x: x + right, y: y + down }));
}
