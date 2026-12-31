/** A colour of the app, or two of them: at the top and at the bottom. */
type Paint = string | readonly [top: string, bottom: string];
/** One of the shapes that a picture is made of, from the lowest to the highest. */
export type Shape = {
  path: string;
  fill?: Paint;
  stroke?: Paint;
  width?: number;
  alpha?: number;
  /** How far it lies below the rest, such as a shadow. */
  down?: number;
};

const short = (value: number) => Math.round(value * 100) / 100;
const point = (x: number, y: number) => `${short(x)} ${short(y)}`;
const oval = (x: number, y: number, wide: number, tall = wide) =>
  `M${point(x - wide, y)}a${wide} ${tall} 0 1 0 ${short(2 * wide)} 0a${wide} ${tall} 0 1 0 ${short(-2 * wide)} 0z`;

/** An aeroplane seen from above, on its way up: its wings, its tail and its body. It is 24 wide and 22 long. */
const WINGS = "M0-3.8 11 3Q12 3.8 12 5V6.2L0 3.6-12 6.2V5Q-12 3.8-11 3Z";
const TAIL = "M0 6 4.8 9Q5.4 9.5 5.4 10.4V11L0 10-5.4 11V10.4Q-5.4 9.5-4.8 9Z";
const BODY = "M0-11C1.9-9.6 2.4-7 2.4-4.5V6C2.4 8.5 1.3 10.4 0 11.2-1.3 10.4-2.4 8.5-2.4 6V-4.5C-2.4-7-1.9-9.6 0-11Z";
export const PLANE = WINGS + TAIL + BODY;

const RIM = ["paper", "paper-edge"] as const;
const enamel = (colour: string) => [`${colour}-light`, `${colour}-deep`] as const;

/** A coin of enamel in a white rim. Its upper half reflects the sky. */
const coin = (colour: string): Shape[] => [
  { path: oval(0, 0, 10.8), fill: "ink" },
  { path: oval(0, 0, 9.6), fill: RIM },
  { path: oval(0, 0, 7.7), fill: `${colour}-edge` },
  { path: oval(0, 0.35, 7.3), fill: enamel(colour) },
  { path: "M-6.3-1.5A6.6 6.6 0 0 1 6.3-1.5Q0 1.5-6.3-1.5Z", fill: "paper", alpha: 0.24 },
];

/** Something white on enamel, and its shadow. */
const raised = (colour: string, shape: Shape): Shape[] => [
  { ...shape, ...(shape.fill && { fill: colour }), ...(shape.stroke && { stroke: colour }), alpha: 0.75, down: 1.1 },
  shape,
];

const cornerOfStar = (i: number, x: number, y: number, size: number): [number, number] => {
  const [angle, reach] = [(i * Math.PI) / 5, size * (i % 2 === 0 ? 1 : 0.52)];
  return [x + reach * Math.sin(angle), y - reach * Math.cos(angle)];
};

/** A star of gold with a ridge along each of its points: one side of it is in the light, the other one in the shade. */
function star(x: number, y: number, size: number, rim = 1): Shape[] {
  const corners = Array.from({ length: 11 }, (_, i) => cornerOfStar(i, x, y, size));
  const path = `M${corners
    .slice(1)
    .map(([x, y]) => point(x, y))
    .join("L")}Z`;
  const facets = corners.slice(1).map((to, i): Shape => {
    const from = corners[i] as [number, number];
    const [across, down] = [to[0] - from[0], to[1] - from[1]];
    // The light comes from the upper left. Rounded, because the server and the browser have to agree.
    const light = Math.round((83 * across - 55 * down) / Math.hypot(across, down)) / 100;
    return {
      path: `M${point(x, y)}L${point(...from)}L${point(...to)}Z`,
      ...(light > 0 ? { fill: "paper", alpha: 0.6 * light } : { fill: "wished-deep", alpha: -light }),
    };
  });
  return [
    { path, stroke: "ink", width: 0.34 * size + 4.4 * rim },
    { path, stroke: RIM, width: 0.34 * size + 1.9 * rim },
    { path, stroke: "wished-edge", width: 0.2 * size + 0.45 },
    { path, fill: "wished", stroke: ["wished-light", "wished"], width: 0.2 * size - 0.45 },
    ...facets,
  ];
}

/** The outline of a ticket, a little askew, with a piece missing on both sides where it can be torn. */
function ticket(wide: number, high: number, corner: number, notch: number): string {
  const at = (x: number, y: number) => point(0.978 * x + 0.208 * y, 0.978 * y - 0.208 * x);
  const half = (side: 1 | -1) => [
    `L${at(side * (wide - corner), -side * high)}`,
    `A${corner} ${corner} 0 0 1 ${at(side * wide, -side * (high - corner))}`,
    `L${at(side * wide, -side * notch)}A${notch} ${notch} 0 0 0 ${at(side * wide, side * notch)}`,
    `L${at(side * wide, side * (high - corner))}`,
    `A${corner} ${corner} 0 0 1 ${at(side * (wide - corner), side * high)}`,
  ];
  return `${[...half(1), ...half(-1)].join("").replace("L", "M")}Z`;
}

const CHECK = "M-3.5-.2-1.1 2.3 3.6-2.8";
/** On its way up and to the right. */
const SMALL_PLANE =
  "M4.6-4.6C5-4 4.7-3.2 4.1-2.6L2.2-.7 3.3 4.2 2.2 5.2-.2 1.6-2 3.4-1.9 4.9-2.7 5.7-3.7 3.7-5.7 2.7-4.9 1.9-3.4 2-1.6.2-5.2-2.2-4.2-3.3.7-2.2 2.6-4.1C3.2-4.7 4-5 4.6-4.6Z";
/** The half of it that lies in the shade. */
const ITS_LOWER_HALF = "M4.6-4.6C5-4 4.7-3.2 4.1-2.6L2.2-.7 3.3 4.2 2.2 5.2-.2 1.6-2 3.4-1.9 4.9-2.7 5.7-3.7 3.7Z";

/**
 * The tokens of the cities, which the globe, the list and the switches share. They are told apart by their shape as well
 * as their colour. The middle of each is at zero.
 */
export const TOKENS = {
  /** Another coin for the collection */
  visited: [...coin("visited"), ...raised("visited-edge", { path: CHECK, stroke: "paper", width: 2.7 })],
  wished: star(0, 0.7, 8),
  "wished-and-visited": [
    ...coin("visited"),
    ...raised("visited-edge", { path: "M-4.3-.1-1.9 2.4 2.4-2.1", stroke: "paper", width: 2.6 }),
    ...star(7.2, -6.6, 4.4, 0.72),
  ],
  /** The ticket has been bought already. */
  planned: [
    { path: ticket(11.3, 8.4, 3.4, 1.5), fill: "ink" },
    { path: ticket(10.1, 7.2, 2.4, 2.1), fill: RIM },
    { path: ticket(8.5, 5.7, 1.4, 2.4), fill: "planned-edge" },
    { path: ticket(8.2, 5.4, 1.4, 2.5), fill: enamel("planned"), down: 0.2 },
    ...raised("planned-edge", { path: SMALL_PLANE, fill: "paper" }),
    { path: ITS_LOWER_HALF, fill: "paper-edge", alpha: 0.6 },
  ],
  /** A city in which nothing has happened yet. */
  blank: [
    { path: oval(0, 0, 5.1), fill: "ink" },
    { path: oval(0, 0, 3.7), fill: RIM },
  ],
  /** One of the cities of earlier years, while the timeline shows a later one. */
  past: [
    { path: oval(0, 0, 5.7), fill: "ink" },
    { path: oval(0, 0, 4.5), fill: RIM },
    { path: oval(0, 0, 3.1), fill: enamel("visited") },
  ],
} satisfies Record<string, Shape[]>;
export type Token = keyof typeof TOKENS;

/** Which of them a city has. A planned trip only shows on a city that has nothing else. */
export function tokenOf({ visited, wished, planned }: { visited: boolean; wished: boolean; planned: boolean }): Token {
  if (visited) return wished ? "wished-and-visited" : "visited";
  return wished ? "wished" : planned ? "planned" : "blank";
}

/** All that the globe draws in this way. */
export const PICTURES = {
  ...TOKENS,
  /** Behind the token of the chosen city, whichever that is. */
  chosen: [
    { path: oval(0, 0, 18), fill: "ink" },
    { path: oval(0, 0, 15), stroke: RIM, width: 3 },
  ],
  plane: [
    { path: PLANE, stroke: "ink", width: 3.6 },
    { path: WINGS + TAIL, fill: RIM },
    { path: "M8.4 1.4 11 3Q12 3.8 12 5V6.2L8.4 5.15ZM-8.4 1.4-11 3Q-12 3.8-12 5V6.2L-8.4 5.15Z", fill: "visited" },
    { path: BODY, fill: "paper" },
    { path: "M0-11C1.9-9.6 2.4-7 2.4-4.5V6C2.4 8.5 1.3 10.4 0 11.2Z", fill: "paper-edge", alpha: 0.6 },
    { path: "M-1.6-7.4Q0-9 1.6-7.4L1.2-6Q0-6.6-1.2-6Z", fill: "visited-edge" },
    { path: "M-.6 6.2H.6V10.6L0 11.2-.6 10.6Z", fill: "visited" },
  ],
  /** Nothing to see: it only keeps the names away from the tokens. */
  transparent: [],
} satisfies Record<string, Shape[]>;

const SIZES: Record<keyof typeof PICTURES, number> = {
  ...{ visited: 24, wished: 24, "wished-and-visited": 30, planned: 24, blank: 12, past: 12 },
  ...{ chosen: 38, plane: 28, transparent: 20 },
};

/** Where the two colours of a paint are, above and below the middle. */
export const REACH = 9;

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
  const paint = (paint: Paint) => {
    if (typeof paint === "string") return colour(paint);
    const gradient = pen.createLinearGradient(0, -REACH, 0, REACH);
    for (const [i, name] of paint.entries()) gradient.addColorStop(i, colour(name));
    return gradient;
  };
  for (const { path, fill, stroke, width = 1, alpha = 1, down = 0 } of PICTURES[key] as Shape[]) {
    const shape = new Path2D(path);
    pen.save();
    pen.translate(0, down);
    pen.globalAlpha = alpha;
    if (fill) {
      pen.fillStyle = paint(fill);
      pen.fill(shape);
    }
    if (stroke) {
      pen.strokeStyle = paint(stroke);
      pen.lineWidth = width;
      pen.stroke(shape);
    }
    pen.restore();
  }
  return pen.getImageData(0, 0, size, size);
}
