type Draw = (pen: CanvasRenderingContext2D, colour: (name: string) => string) => void;

/** The star that marks a wish, in a square of 16 by 16. The list and the globe both draw it. */
export const STAR = starPath(8, 8.5, 6, 3.1);

function starPath(x: number, y: number, outer: number, inner: number): string {
  const corners = Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (i * Math.PI) / 5;
    return `${(x + radius * Math.sin(angle)).toFixed(2)} ${(y - radius * Math.cos(angle)).toFixed(2)}`;
  });
  return `M${corners.join("L")}Z`;
}

/** The flag that marks a stop on a trip to come, in the same square as the star: its pole and its cloth. */
export const FLAG = { pole: "M4.5 14.5V2.75", cloth: "M4.5 2.75C7 1.5 9 4.25 12.75 2.75V8.75C9 10.25 7 7.5 4.5 8.75Z" };

/** The pictures the globe's style asks for by name, because MapLibre has no such shapes of its own. */
const PICTURES = {
  star(pen, colour) {
    const star = new Path2D(STAR);
    pen.translate(4, 4);
    outline(pen, star, colour("paper"), 5);
    outline(pen, star, colour("ink"), 2.25);
    pen.fillStyle = colour("wished");
    pen.fill(star);
  },
  flag(pen, colour) {
    const [pole, cloth] = [new Path2D(FLAG.pole), new Path2D(FLAG.cloth)];
    pen.translate(4, 4);
    outline(pen, pole, colour("paper"), 4.75);
    outline(pen, cloth, colour("paper"), 4.25);
    outline(pen, pole, colour("ink"), 2);
    outline(pen, cloth, colour("ink"), 1.5);
    pen.fillStyle = colour("wished");
    pen.fill(cloth);
  },
  /** A paper plane seen from above, on its way up. */
  plane(pen, colour) {
    const [sheet, fold] = [
      new Path2D("M0-12 9 8 2.6 6.2 0 9.8-2.6 6.2-9 8Z"),
      new Path2D("M0-12 2.6 6.2 0 9.8-2.6 6.2Z"),
    ];
    pen.translate(14, 15);
    outline(pen, sheet, colour("ink"), 2.5);
    pen.fillStyle = colour("paper");
    pen.fill(sheet);
    pen.fillStyle = colour("cloud-shade");
    pen.fill(fold);
    outline(pen, new Path2D("M2.6 6.2 0-11-2.6 6.2"), colour("ink"), 0.9);
  },
  /** The short lines that a comic draws around something to look at. */
  burst(pen, colour) {
    const lines = new Path2D();
    for (let i = 0; i < 8; i++) {
      const [x, y] = [Math.sin((i * Math.PI) / 4), Math.cos((i * Math.PI) / 4)];
      lines.moveTo(28 + 15 * x, 28 + 15 * y);
      lines.lineTo(28 + 23 * x, 28 + 23 * y);
    }
    outline(pen, lines, colour("paper"), 6.5);
    outline(pen, lines, colour("ink"), 3);
  },
  /** Nothing to see: it only keeps the names away from the marks. */
  transparent() {},
} satisfies Record<string, Draw>;

const SIZES: Record<keyof typeof PICTURES, number> = { star: 24, flag: 24, plane: 28, burst: 56, transparent: 14 };

function outline(pen: CanvasRenderingContext2D, shape: Path2D, colour: string, width: number) {
  pen.lineCap = pen.lineJoin = "round";
  pen.strokeStyle = colour;
  pen.lineWidth = width;
  pen.stroke(shape);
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
  PICTURES[key](pen, colour);
  return pen.getImageData(0, 0, size, size);
}
