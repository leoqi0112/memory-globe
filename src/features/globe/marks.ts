type Draw = (pen: CanvasRenderingContext2D, colour: (name: string) => string) => void;

/** The ring that marks a wish: alone, or around the dot of a city that was visited. The list and the globe draw it. */
export const RING = { alone: 4.5, around: 6.75, width: 1.5 };
/** The ring of a stop on a planned trip is dashed, as the line that leads there. Five dashes, and the gaps between. */
export const DASHED = [0.6, 0.4].map((share) => (share * 2 * Math.PI * RING.alone) / 5);

/** The pictures the globe's style asks for by name, because MapLibre has no such shapes of its own. */
const PICTURES = {
  wished: (pen, colour) => ring(pen, colour, RING.alone),
  "wished-and-visited": (pen, colour) => ring(pen, colour, RING.around),
  planned: (pen, colour) => ring(pen, colour, RING.alone, DASHED),
  /** Around the chosen city, whatever its own mark. */
  chosen(pen, colour) {
    outline(pen, circle(13), colour("ink"), 3, 0.55);
    outline(pen, circle(13), colour("paper"), 1.25);
  },
  /** A paper plane seen from above, on its way up. */
  plane(pen, colour) {
    const sheet = new Path2D("M0-9 6.5 6.5 0 3.5-6.5 6.5Z");
    outline(pen, sheet, colour("ink"), 2.5, 0.85);
    pen.fillStyle = colour("paper");
    pen.fill(sheet);
    // One wing lies in the shade.
    pen.fillStyle = colour("muted");
    pen.fill(new Path2D("M0-9 6.5 6.5 0 3.5Z"));
  },
  /** Nothing to see: it only keeps the names away from the marks. */
  transparent() {},
} satisfies Record<string, Draw>;

const SIZES: Record<keyof typeof PICTURES, number> = {
  ...{ wished: 16, "wished-and-visited": 20, planned: 16, chosen: 32, plane: 24, transparent: 14 },
};

/** Filled with ink, and with an edge of ink, so that it stands out from bright ground too. */
function ring(pen: CanvasRenderingContext2D, colour: (name: string) => string, radius: number, dashes: number[] = []) {
  pen.fillStyle = colour("ink");
  pen.globalAlpha = 0.75;
  pen.fill(circle(radius + 2));
  pen.globalAlpha = 1;
  pen.setLineDash(dashes);
  outline(pen, circle(radius), colour("wished"), RING.width);
}

function circle(radius: number): Path2D {
  const path = new Path2D();
  path.arc(0, 0, radius, 0, 2 * Math.PI);
  return path;
}

function outline(pen: CanvasRenderingContext2D, shape: Path2D, colour: string, width: number, strength = 1) {
  pen.globalAlpha = strength;
  pen.lineJoin = "round";
  pen.strokeStyle = colour;
  pen.lineWidth = width;
  pen.stroke(shape);
  pen.globalAlpha = 1;
}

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
  PICTURES[key](pen, colour);
  return pen.getImageData(0, 0, size, size);
}
