import type { Page } from "@playwright/test";

export type Point = { x: number; y: number };

export const overlays = (page: Page) => [
  page.locator("header"),
  page.locator("[data-part=list]"),
  page.getByRole("region", { name: "Selected city" }),
  page.locator("[data-part=results]"),
];

/**
 * To the browser, the globe is one picture, so the tests look at that picture. This finds what is drawn in blue, the
 * dots of the visited cities and the whole lines between them, and what is drawn in yellow, the stars and the flags of
 * other cities and the dashes between those. It finds the paper planes too, and counts the pixels of the land, the ice,
 * the beaches, the coast, the islets and the shadow. It also tells whether there is a burst of ink around a point, as
 * there is around the chosen city.
 */
export async function look(page: Page, at: Point = { x: 0, y: 0 }) {
  const png = await page.screenshot({ scale: "css", mask: overlays(page), maskColor: "#000000" });
  return page.evaluate(
    async ({ data, at }) => {
      const image = new Image();
      image.src = data;
      await image.decode();
      const { width, height } = image;
      const canvas = Object.assign(document.createElement("canvas"), { width, height });
      const context = canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, width, height).data;

      const theme = getComputedStyle(document.documentElement);
      const read = (name: string) => {
        context.fillStyle = theme.getPropertyValue(`--color-${name}`);
        context.fillRect(0, 0, 1, 1);
        return [...context.getImageData(0, 0, 1, 1).data.subarray(0, 3)];
      };
      const [visited, wished, ink, paper] = [read("visited"), read("wished"), read("ink"), read("paper")] as const;
      const [land, ice, beach, shade] = [read("land"), read("ice"), read("beach"), read("shade")] as const;
      const [sea, shallows, fold] = [read("sea"), read("shallows"), read("cloud-shade")] as const;
      const shadow = land.map((value, i) => (value * (shade[i] as number)) / 255);

      /** Whether a pixel has nearly this colour. The edges of everything are mixed with what lies next to them. */
      const is = (colour: number[], x: number, y: number, tolerance = 40) => {
        const start = (Math.round(y) * width + Math.round(x)) * 4;
        return colour.every((value, i) => Math.abs((pixels[start + i] ?? 0) - value) < tolerance);
      };

      /** Every connected area of this colour: its middle, its size, how many times longer than wide it is, and its slant. */
      const areasOf = (colour: number[], tolerance?: number) => {
        const isLeft = Uint8Array.from({ length: width * height }, (_, at) =>
          Number(is(colour, at % width, Math.floor(at / width), tolerance)),
        );
        const areas = [];
        for (let start = 0; start < isLeft.length; start++) {
          if (!isLeft[start]) continue;
          isLeft[start] = 0;
          const area = [start];
          // It grows while it is being walked through.
          for (const at of area)
            for (const step of [1, width - 1, width, width + 1])
              for (const next of [at - step, at + step])
                if (isLeft[next]) {
                  isLeft[next] = 0;
                  area.push(next);
                }
          const mean = (value: (x: number, y: number) => number) =>
            area.reduce((sum, at) => sum + value(at % width, Math.floor(at / width)), 0) / area.length;
          const [x, y] = [mean((x) => x), mean((_, y) => y)];
          const [across, down] = [mean((at) => (at - x) ** 2), mean((_, at) => (at - y) ** 2)];
          const both = mean((atX, atY) => (atX - x) * (atY - y));
          const [middle, difference] = [(across + down) / 2 + 1 / 12, Math.hypot((across - down) / 2, both)];
          const stretch = Math.sqrt((middle + difference) / (middle - difference));
          areas.push({ x, y, size: area.length, stretch, slant: Math.atan2(2 * both, across - down) / 2 });
        }
        return areas;
      };
      const isCompact = ({ stretch }: { stretch: number }) => stretch < 1.5;

      const seen = { land: 0, ice: 0, beach: 0, coast: 0, islets: 0, shadow: 0 };
      for (let y = 7; y < height - 7; y++)
        for (let x = 7; x < width - 7; x++) {
          if (is(land, x, y, 5)) seen.land++;
          if (is(ice, x, y, 2)) seen.ice++;
          if (is(beach, x, y, 12)) seen.beach++;
          if (is(shadow, x, y, 5)) seen.shadow++;
          // Something dark with sand on one side and shallows on the other.
          const isDark = (pixels[(y * width + x) * 4 + 1] as number) < 150;
          if (isDark && [3, -3].some((step) => is(beach, x + step, y) && is(shallows, x - step, y))) seen.coast++;
          // Shallows by themselves in the open sea.
          if (is(shallows, x, y, 12) && [7, -7].every((step) => is(sea, x + step, y, 12) && is(sea, x, y + step, 12)))
            seen.islets++;
        }

      const around = (point: Point, colour: number[], radius: number, steps: number) =>
        Array.from({ length: steps }, (_, i) => (i * 2 * Math.PI) / steps).map((angle) =>
          is(colour, point.x + radius * Math.cos(angle), point.y + radius * Math.sin(angle)),
        );
      const isBurst = (point: Point) => around(point, ink, 19, 8).filter(Boolean).length > 6;

      const blue = areasOf(visited);
      // The dot inside the star of a city that is both visited and wished is smaller.
      const dots = blue
        .filter((area) => isCompact(area) && area.size > 40)
        .map(({ x, y }) => {
          /** Counts the pixels of letters: ink with white right beside it. */
          const lettersFrom = (left: number) => {
            let letters = 0;
            for (let atY = y - 7; atY < y + 7; atY++)
              for (let atX = left; atX < left + 45; atX++)
                if (is(ink, atX, atY) && (is(paper, atX - 2, atY) || is(paper, atX + 2, atY))) letters++;
            return letters;
          };
          const [right, left] = [lettersFrom(x + 15), lettersFrom(x - 60)];
          return {
            x,
            y,
            name: Math.max(right, left) > 40 ? { x: x + (right > left ? 36 : -36), y } : null,
            chosen: isBurst({ x, y }),
            /** How many whole lines lead away from it. */
            legs: around({ x, y }, visited, 60, 360).filter((isLine, i, circle) => isLine && !circle.at(i - 1)).length,
          };
        });

      const yellow = areasOf(wished);
      const marks = yellow.filter((area) => isCompact(area) && area.size > 30);
      /** A flag stands on a pole: a thin line of ink below its left side, with white to the left and right. */
      const isFlag = ({ x, y }: { x: number; y: number }) =>
        [-6, -5, -4, -3].some((aside) =>
          [5, 6, 7, 8].every(
            (below) =>
              is(ink, x + aside, y + below) && [-2, 2].every((beside) => is(paper, x + aside + beside, y + below)),
          ),
        );

      // The ice is almost white as well.
      const white = areasOf(paper, 10).filter(({ size }) => size > 12 && size < 100);
      /** A paper plane is a fold with a white wing on either side. Both run towards the tip, so there they would meet. */
      const planes = areasOf(fold).flatMap((middle) => {
        const wings = white.filter(({ x, y }) => Math.hypot(x - middle.x, y - middle.y) < 10);
        const [one, other] = wings;
        if (middle.size < 15 || wings.length !== 2 || !one || !other) return [];
        const [x, y] = [(one.x + other.x) / 2, (one.y + other.y) / 2];
        const [cos, sin] = [Math.cos(other.slant), Math.sin(other.slant)];
        const reach = ((other.x - one.x) * sin - (other.y - one.y) * cos) / Math.sin(other.slant - one.slant);
        const tip = { x: one.x + reach * Math.cos(one.slant), y: one.y + reach * Math.sin(one.slant) };
        return [{ x, y, heading: Math.atan2(tip.y - y, tip.x - x) }];
      });

      return {
        dots,
        stars: marks.filter((mark) => !isFlag(mark)),
        flags: marks.filter(isFlag),
        /** How many pixels of whole lines there are. */
        line: blue.filter((area) => !isCompact(area)).reduce((sum, { size }) => sum + size, 0),
        dashes: yellow.filter((area) => !isCompact(area) && area.size > 8),
        planes,
        burst: isBurst(at),
        ...seen,
      };
    },
    { data: `data:image/png;base64,${png.toString("base64")}`, at },
  );
}
