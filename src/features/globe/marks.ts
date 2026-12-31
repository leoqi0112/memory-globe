/** One of the shapes that a picture is made of, from the lowest to the highest. The colours are those of the app. */
type Shape = { path: string; fill?: string; stroke?: string; width?: number };

const oval = (x: number, y: number, wide: number, tall = wide) =>
  `M${x - wide} ${y}a${wide} ${tall} 0 1 0 ${2 * wide} 0a${wide} ${tall} 0 1 0 ${-2 * wide} 0z`;

function starAt(x: number, y: number, size: number): string {
  const corners = Array.from({ length: 10 }, (_, i) => {
    const [angle, reach] = [(i * Math.PI) / 5, size * (i % 2 === 0 ? 1 : 0.53)];
    return `${(x + reach * Math.sin(angle)).toFixed(2)} ${(y - reach * Math.cos(angle)).toFixed(2)}`;
  });
  return `M${corners.join("L")}Z`;
}

/** An aeroplane seen from above, on its way up: its wings, its tail and its body. It is 24 wide and 22 long. */
const WINGS = "M0-3.8 11 3Q12 3.8 12 5V6.2L0 3.6-12 6.2V5Q-12 3.8-11 3Z";
const TAIL = "M0 6 4.8 9Q5.4 9.5 5.4 10.4V11L0 10-5.4 11V10.4Q-5.4 9.5-4.8 9Z";
const BODY = "M0-11C1.9-9.6 2.4-7 2.4-4.5V6C2.4 8.5 1.3 10.4 0 11.2-1.3 10.4-2.4 8.5-2.4 6V-4.5C-2.4-7-1.9-9.6 0-11Z";
export const PLANE = WINGS + TAIL + BODY;

/** A coin with a white rim, whose lower edge lies in the shade. */
const coin = (colour: string): Shape[] => [
  { path: oval(0, 0, 10.5), fill: "ink" },
  { path: oval(0, 0, 9), fill: "paper" },
  { path: oval(0, 0, 7), fill: `${colour}-edge` },
  { path: oval(0, -0.6, 7, 6.4), fill: colour },
];

const star = (x: number, y: number, size: number): Shape[] => {
  const path = starAt(x, y, size);
  return [
    { path, stroke: "ink", width: 0.35 * size + 3.6 },
    { path, stroke: "paper", width: 0.35 * size + 1.2 },
    { path, fill: "wished", stroke: "wished", width: 0.12 * size },
  ];
};

const CHECK = "M-3.4-.4-1 2.1 3.5-2.9";
/** On its way up and to the right. */
const SMALL_PLANE =
  "M4.6-4.6C5-4 4.7-3.2 4.1-2.6L2.2-.7 3.3 4.2 2.2 5.2-.2 1.6-2 3.4-1.9 4.9-2.7 5.7-3.7 3.7-5.7 2.7-4.9 1.9-3.4 2-1.6.2-5.2-2.2-4.2-3.3.7-2.2 2.6-4.1C3.2-4.7 4-5 4.6-4.6Z";

/**
 * The tokens of the cities, which the globe, the list and the switches share. They are told apart by their shape as well
 * as their colour. The middle of each is at zero.
 */
export const TOKENS = {
  visited: [...coin("visited"), { path: CHECK, stroke: "paper", width: 2.4 }],
  wished: star(0, 0.6, 8.2),
  "wished-and-visited": [
    ...coin("visited"),
    { path: "M-4.2.4-1.8 2.9 2.4-1.6", stroke: "paper", width: 2.4 },
    ...star(7.2, -6.6, 4.6),
  ],
  planned: [...coin("planned"), { path: SMALL_PLANE, fill: "paper" }],
  /** A city in which nothing has happened yet. */
  blank: [
    { path: oval(0, 0, 5), fill: "ink" },
    { path: oval(0, 0, 3.4), fill: "paper" },
  ],
  /** One of the cities of earlier years, while the timeline shows a later one. */
  past: [
    { path: oval(0, 0, 5.6), fill: "ink" },
    { path: oval(0, 0, 4.4), fill: "paper" },
    { path: oval(0, 0, 3), fill: "visited" },
  ],
} satisfies Record<string, Shape[]>;
export type Token = keyof typeof TOKENS;

/** Which of them a city has. A planned trip only shows on a city that has nothing else. */
export function tokenOf({ visited, wished, planned }: { visited: boolean; wished: boolean; planned: boolean }): Token {
  if (visited) return wished ? "wished-and-visited" : "visited";
  return wished ? "wished" : planned ? "planned" : "blank";
}

/** What else the globe draws. */
const PICTURES = {
  ...TOKENS,
  /** Behind the token of the chosen city, whichever that is. */
  chosen: [
    { path: oval(0, 0, 18), fill: "ink" },
    { path: oval(0, 0, 15), stroke: "paper", width: 3 },
  ],
  plane: [
    { path: PLANE, stroke: "ink", width: 3.6 },
    { path: PLANE, fill: "paper" },
    { path: "M-1.6-7.4Q0-9 1.6-7.4L1.2-6Q0-6.6-1.2-6Z", fill: "visited-edge" },
  ],
  /** Nothing to see: it only keeps the names away from the tokens. */
  transparent: [],
} satisfies Record<string, Shape[]>;

const SIZES: Record<keyof typeof PICTURES, number> = {
  ...{ visited: 24, wished: 24, "wished-and-visited": 30, planned: 24, blank: 12, past: 12 },
  ...{ chosen: 38, plane: 28, transparent: 20 },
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
  pen.lineJoin = "round";
  pen.lineCap = "round";
  for (const { path, fill, stroke, width } of PICTURES[key] as Shape[]) {
    const shape = new Path2D(path);
    if (fill) {
      pen.fillStyle = colour(fill);
      pen.fill(shape);
    }
    if (stroke) {
      pen.strokeStyle = colour(stroke);
      pen.lineWidth = width ?? 1;
      pen.stroke(shape);
    }
  }
  return pen.getImageData(0, 0, size, size);
}
