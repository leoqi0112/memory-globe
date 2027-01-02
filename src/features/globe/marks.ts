/** One of the shapes that a picture is made of, from the lowest to the highest. Its colours are those of the app. */
export type Shape = { path: string; fill?: string; stroke?: string; width?: number; alpha?: number };

const disc = (radius: number) =>
  `M${-radius} 0a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0z`;

/** A soft shadow around something round, made of a few thin ones. */
const shadow = (radius: number): Shape[] =>
  [3.5, 2.6, 1.8, 1.1, 0.5].map((more) => ({ path: disc(radius + more), fill: "ink", alpha: 0.11 }));

/** A white disc with something on it. */
const dot = (radius: number, ...inside: Shape[]): Shape[] => [
  ...shadow(radius),
  { path: disc(radius), fill: "paper" },
  ...inside,
];

/**
 * The marks of the cities on the globe. They are told apart by their shape as well as their colour: a full one for a city
 * that someone has visited, and an open one for a city that is still to come. The middle of each is at zero.
 */
const TOKENS = {
  visited: dot(8, { path: disc(5.75), fill: "visited" }),
  wished: dot(8, { path: disc(5.25), fill: "ink" }),
  /** Someone wants to go there again. */
  "wished-and-visited": [
    ...shadow(10.5),
    { path: disc(10.5), fill: "paper" },
    { path: disc(8.75), fill: "ink" },
    { path: disc(5.75), fill: "visited" },
  ],
  planned: dot(8, { path: disc(5.75), fill: "ink" }, { path: disc(3.25), fill: "route" }),
  /** A city in which nothing has happened yet. */
  blank: dot(3.5),
  /** One of the cities of earlier years, while the timeline shows a later one. */
  past: dot(4.75, { path: disc(3.25), fill: "visited" }),
} satisfies Record<string, Shape[]>;
export type Token = keyof typeof TOKENS;

/** The same marks in the list and on the switches, where there is no Earth below them that they have to stand out from. */
export const MARKS: Record<Exclude<Token, "past">, Shape[]> = {
  visited: [{ path: disc(5), fill: "visited" }],
  wished: [{ path: disc(4.5), stroke: "paper", width: 1.5 }],
  "wished-and-visited": [
    { path: disc(3.25), fill: "visited" },
    { path: disc(6), stroke: "paper", width: 1.5 },
  ],
  planned: [
    { path: disc(4.5), stroke: "route", width: 1.5 },
    { path: disc(1.75), fill: "route" },
  ],
  blank: [{ path: disc(1.75), fill: "faint" }],
};

/** Which of them a city has. A planned trip only shows on a city that has nothing else. */
export function tokenOf({ visited, wished, planned }: { visited: boolean; wished: boolean; planned: boolean }) {
  if (visited) return wished ? "wished-and-visited" : "visited";
  return wished ? "wished" : planned ? "planned" : "blank";
}

/** All that the globe draws in this way. */
export const PICTURES = {
  ...TOKENS,
  /** Around the mark of the chosen city, whichever that is. */
  chosen: [
    { path: disc(15.5), stroke: "ink", width: 5, alpha: 0.12 },
    { path: disc(15.5), stroke: "ink", width: 3.5, alpha: 0.16 },
    { path: disc(15.5), fill: "paper", alpha: 0.24 },
    { path: disc(15.5), stroke: "paper", width: 2 },
  ],
  /** Nothing to see: it only keeps the names away from the marks. */
  transparent: [],
} satisfies Record<string, Shape[]>;

const SIZES: Record<keyof typeof PICTURES, number> = {
  ...{ visited: 24, wished: 24, "wished-and-visited": 30, planned: 24, blank: 16, past: 18 },
  ...{ chosen: 38, transparent: 18 },
};

/** Fine enough for the screens of phones. */
export const PIXEL_RATIO = 3;

export function drawPicture(name: string, colour: (name: string) => string): ImageData | null {
  if (!(name in PICTURES)) return null;
  const key = name as keyof typeof PICTURES;
  const size = SIZES[key] * PIXEL_RATIO;
  const pen = Object.assign(document.createElement("canvas"), { width: size, height: size }).getContext("2d");
  if (!pen) return null;
  pen.scale(PIXEL_RATIO, PIXEL_RATIO);
  // The middle of the picture is at zero.
  pen.translate(SIZES[key] / 2, SIZES[key] / 2);
  for (const { path, fill, stroke, width = 1, alpha = 1 } of PICTURES[key] as Shape[]) {
    const shape = new Path2D(path);
    pen.globalAlpha = alpha;
    if (fill) {
      pen.fillStyle = colour(fill);
      pen.fill(shape);
    }
    if (stroke) {
      pen.strokeStyle = colour(stroke);
      pen.lineWidth = width;
      pen.stroke(shape);
    }
  }
  return pen.getImageData(0, 0, size, size);
}
