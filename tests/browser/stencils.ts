import sharp from "sharp";
import { PICTURES, REACH, type Shape } from "../../src/features/globe/marks";

/** The colours of the app by their names. */
export type Theme = Record<string, string>;
/** How one of the app's drawings can lie on the screen. Its middle can be anywhere between four pixels. */
type Way = { size: number; turn: number; right: number; down: number };
/**
 * A drawing that lies like this: the pixels it covers, seen from its middle, and their colours. They come in no order, so
 * that the first of them are a sample of all. Every drawing has a white rim with a black line around it: these are the
 * outermost points of both in twelve directions.
 */
export type Stencil = Way & { pixels: Int16Array; rim: Point[]; line: Point[] };
type Point = { x: number; y: number };
/** So many numbers belong to a pixel: how far right and down it is, and how red, green and blue. */
const PARTS = 5;

/** The names of all colours in these drawings, and of those that the tests look for besides. */
export const COLOURS = [
  ...new Set(
    ["ink", "paper", "visited", "wished", "planned"].concat(
      (Object.values(PICTURES).flat() as Shape[]).flatMap(({ fill = [], stroke = [] }) => [fill, stroke].flat(2)),
    ),
  ),
];

/** The side of the square in which each of them is drawn. */
const SIDE = 46;

/** So many of them are drawn next to each other on one sheet. */
const SHEET = 100;

/** Draws a picture of the app the way a browser does, once for each of these places. */
async function draw(name: keyof typeof PICTURES, theme: Theme, ways: Way[]): Promise<Stencil[]> {
  if (ways.length > SHEET)
    return (await Promise.all([ways.slice(0, SHEET), ways.slice(SHEET)].map((some) => draw(name, theme, some)))).flat();
  const paints = new Map<string, string>();
  const paint = (colours: Shape["fill"]) => {
    if (typeof colours !== "object") return colours ? theme[colours] : "none";
    const id = colours.join("-to-");
    const stops = colours.map((colour, i) => `<stop offset="${i}" stop-color="${theme[colour]}"/>`).join("");
    const ends = `x1="0" y1="${-REACH}" x2="0" y2="${REACH}"`;
    paints.set(id, `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" ${ends}>${stops}</linearGradient>`);
    return `url(#${id})`;
  };
  const shapes = (PICTURES[name] as Shape[]).map(
    ({ path, fill, stroke, width = 1, alpha = 1, down = 0 }) =>
      `<path d="${path}" transform="translate(0 ${down})" fill="${paint(fill)}" fill-opacity="${alpha}" stroke="${paint(stroke)}" stroke-opacity="${alpha}" stroke-width="${width}"/>`,
  );
  const uses = ways.map(({ size, turn, right, down }, i) => {
    const middle = `translate(${(i + 0.5) * SIDE + right} ${SIDE / 2 + down})`;
    return `<use href="#it" transform="${middle} rotate(${(turn * 180) / Math.PI}) scale(${size})"/>`;
  });
  const drawing = `<g id="it" stroke-linejoin="round" stroke-linecap="round">${shapes.join("")}</g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ways.length * SIDE}" height="${SIDE}"><defs>${[...paints.values()].join("")}${drawing}</defs>${uses.join("")}</svg>`;
  const { data, info } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return ways.map((way, i): Stencil => {
    const pixels: number[][] = [];
    const [rim, line] = [new Map<number, Point>(), new Map<number, Point>()];
    for (let y = -SIDE / 2; y < SIDE / 2; y++)
      for (let x = -SIDE / 2; x < SIDE / 2; x++) {
        const at = ((y + SIDE / 2) * info.width + (i + 0.5) * SIDE + x) * 4;
        const [red = 0, green = 0, blue = 0, alpha = 0] = data.subarray(at, at + 4);
        if (alpha === 255) pixels.push([x, y, red, green, blue]);
        const outermost = Math.min(red, green, blue) > 180 ? rim : Math.max(red, green, blue) < 40 ? line : null;
        if (alpha < 130 || !outermost) continue;
        const direction = Math.floor((Math.atan2(y, x) / (2 * Math.PI) + 1) * 12) % 12;
        const { x: atX, y: atY } = outermost.get(direction) ?? { x: 0, y: 0 };
        if (Math.hypot(x, y) > Math.hypot(atX, atY)) outermost.set(direction, { x, y });
      }
    const inOrder = (points: Map<number, Point>) =>
      Array.from({ length: 12 }, (_, i) => points.get(i) ?? { x: 0, y: 0 });
    const mixed = pixels.map((pixel, i) => ({ pixel, at: (i * 0.618034) % 1 })).toSorted((a, b) => a.at - b.at);
    return {
      ...way,
      pixels: Int16Array.from(mixed.flatMap(({ pixel }) => pixel)),
      rim: inOrder(rim),
      line: inOrder(line),
    };
  });
}

const BETWEEN = [0, 0.5].flatMap((right) => [0, 0.5].map((down) => ({ right, down })));
const steps = (count: number, from: number, to: number) =>
  Array.from({ length: count }, (_, i) => from + ((to - from) * i) / (count - 1));

const TOKENS = ["visited", "wished", "wished-and-visited", "planned"] as const;
export type Token = (typeof TOKENS)[number];
export type Stencils = { tokens: Record<Token, Stencil[]>; planes: Stencil[] };

export async function stencilsFor(theme: Theme): Promise<Stencils> {
  // How large they are depends on the size of the globe.
  const sizes = steps(8, 0.8, 1.15).flatMap((size) => BETWEEN.map((place) => ({ size, turn: 0, ...place })));
  const directions = Array.from({ length: 48 }, (_, i) => (i * Math.PI) / 24);
  const ways = steps(8, 0.56, 1.22).flatMap((size) =>
    directions.flatMap((turn) => BETWEEN.map((place) => ({ size, turn, ...place }))),
  );
  const [planes, ...tokens] = await Promise.all([
    draw("plane", theme, ways),
    ...TOKENS.map((token) => draw(token, theme, sizes)),
  ]);
  return { tokens: Object.fromEntries(TOKENS.map((token, i) => [token, tokens[i]])) as Stencils["tokens"], planes };
}

/** A picture of the page, three numbers for each pixel. */
export type Picture = { pixels: Uint8Array; width: number; height: number };

/** How different two colours may be: a drawing never lies on the pixels in quite the same way. */
const TOLERANCE = 56;

/** Whether a pixel of the picture looks like one of a stencil whose middle is here. */
function isLike({ pixels, width, height }: Picture, stencil: Int16Array, i: number, x: number, y: number) {
  const [atX, atY] = [x + (stencil[i] as number), y + (stencil[i + 1] as number)];
  if (atX < 0 || atY < 0 || atX >= width || atY >= height) return false;
  const at = (atY * width + atX) * 3;
  for (let part = 0; part < 3; part++)
    if (Math.abs((pixels[at + part] as number) - (stencil[i + 2 + part] as number)) > TOLERANCE) return false;
  return true;
}

/** How much of a drawing there is in a picture. */
function shareOf(picture: Picture, { pixels }: Stencil, x: number, y: number): number {
  let found = 0;
  for (let i = 0; i < pixels.length; i += PARTS) if (isLike(picture, pixels, i, x, y)) found++;
  return (found * PARTS) / pixels.length;
}

/** The same from a few of its pixels. In most places the first ones already tell that it is not there. */
function guessOf(picture: Picture, { pixels }: Stencil, x: number, y: number): number {
  const count = Math.min(40, pixels.length / PARTS);
  let found = 0;
  for (let i = 0; i < count; i++) {
    if (i === 10 && found < 2) return 0;
    if (isLike(picture, pixels, i * PARTS, x, y)) found++;
  }
  return found / count;
}

type Guess = Point & { stencil: Stencil };
export type Fit = Guess & { share: number };

/** The one that fits best. A large drawing is less likely to fit by chance than a small one. */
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
    steps(2 * reach + 1, -reach, reach).map((down) => ({ x: Math.round(x) + right, y: Math.round(y) + down })),
  );

/** Where a plane is blue, seen from its middle while it points upwards: the tips of its wings, and its tail. */
const TIPS = [-10.4, 10.4].map((x) => ({ x, y: 3.9 }));
const TAIL = { x: 0, y: 8.7 };
/** The same place on a plane that lies in this way. */
const turned = ({ x, y }: Point, { size, turn }: Way): Point => ({
  x: size * (Math.cos(turn) * x - Math.sin(turn) * y),
  y: size * (Math.sin(turn) * x + Math.cos(turn) * y),
});

/** The plane that fits best if this is the tip of one of its wings. */
export function planeAt(picture: Picture, { planes }: Stencils, tip: Point): Fit {
  const guesses = planes.flatMap((stencil) =>
    TIPS.map((place) => turned(place, stencil)).flatMap(({ x, y }) =>
      pixelsAround({ x: tip.x - x, y: tip.y - y }, 1).map((place) => ({ ...place, stencil })),
    ),
  );
  return bestOf(picture, guesses);
}

/** Where a plane that was found is blue. */
export const bluesOf = ({ x, y, stencil }: Fit): Point[] =>
  [...TIPS, TAIL].map((place) => turned(place, stencil)).map((place) => ({ x: x + place.x, y: y + place.y }));

/** The most or the least of the nine values around each pixel. */
function spread(values: Uint8Array, width: number, pick: "max" | "min"): Uint8Array {
  const along = (from: Uint8Array, step: number) => {
    const to = new Uint8Array(from.length);
    for (let at = step; at < from.length - step; at++)
      to[at] = Math[pick](from[at - step] as number, from[at] as number, from[at + step] as number);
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

/** All tokens in a picture, and where they are on the page. One can lie half below another. */
export function tokensIn(picture: Picture, { tokens }: Stencils): { token: Token; x: number; y: number }[] {
  const { pixels, width, height } = picture;
  const [least, most] = [new Uint8Array(width * height), new Uint8Array(width * height)];
  for (let at = 0; at < least.length; at++) {
    const [red, green, blue] = [pixels[3 * at] as number, pixels[3 * at + 1] as number, pixels[3 * at + 2] as number];
    least[at] = Math.min(red, green, blue);
    most[at] = Math.max(red, green, blue);
  }
  const [white, black] = [spread(least, width, "max"), spread(most, width, "min")];
  // It is enough to look at every second pixel, as long as white and black may be one pixel away.
  const middles: number[] = [];
  for (let y = 6; y < height - 6; y += 2)
    // None is black in the middle, but space is, and so is what covers the windows.
    for (let x = 6; x < width - 6; x += 2) if ((most[y * width + x] as number) > 40) middles.push(y * width + x);
  const guesses: { token: Token; x: number; y: number; share: number }[] = [];
  for (const token of TOKENS)
    for (const stencil of [2, 14, 26].map((i) => tokens[token][i] as Stencil)) {
      const [rim, line] = [stencil.rim, stencil.line].map((points) => points.map(({ x, y }) => y * width + x));
      for (const at of middles) {
        let missing = 0;
        for (let i = 0; i < 12 && missing < 8; i++)
          if ((white[at + (rim?.[i] ?? 0)] ?? 0) < 160 || (black[at + (line?.[i] ?? 0)] ?? 0) > 110) missing++;
        if (missing >= 8) continue;
        const [x, y] = [at % width, Math.floor(at / width)];
        for (const [right, down] of AROUND) {
          const share = guessOf(picture, stencil, x + right, y + down);
          if (share > 0.4) guesses.push({ token, x: x + right, y: y + down, share });
        }
      }
    }
  const fits: (Fit & { token: Token })[] = [];
  for (const { token, x, y } of guesses.toSorted((a, b) => b.share - a.share))
    if (!fits.some((fit) => fit.token === token && Math.hypot(fit.x - x, fit.y - y) < 4))
      fits.push({
        ...bestOf(
          picture,
          pixelsAround({ x, y }, 2).flatMap((place) => tokens[token].map((stencil) => ({ ...place, stencil }))),
        ),
        token,
      });

  /** What belongs to a token that has been found already. */
  const taken = new Uint8Array(width * height);
  return fits
    .toSorted((a, b) => b.share - a.share)
    .filter(({ stencil: { pixels }, x, y }) => {
      const own = Array.from({ length: pixels.length / PARTS }, (_, i) => i * PARTS);
      const placeOf = (i: number) => (y + (pixels[i + 1] as number)) * width + x + (pixels[i] as number);
      const free = own.filter((i) => !taken[placeOf(i)]);
      const alike = free.filter((i) => isLike(picture, pixels, i, x, y));
      if (free.length < 0.25 * own.length || alike.length < 0.72 * free.length) return false;
      for (const i of own) taken[placeOf(i)] = 1;
      return true;
    })
    .map(({ token, x, y, stencil: { right, down } }) => ({ token, x: x + right, y: y + down }));
}
