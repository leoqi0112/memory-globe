import type { Page } from "@playwright/test";

export type Point = { x: number; y: number };

export const overlays = (page: Page) => [
  page.locator("header"),
  page.locator("[data-part=list]"),
  page.getByRole("region", { name: /^Selected (city|trip)$/ }),
  page.locator("[data-part=results]"),
];

/**
 * To the browser, the globe is one picture, so the tests look at that picture. This finds the dots of the visited
 * cities and the whole lines between them in blue, the rings of the wishlist and of planned stops and the dashes
 * between those in a paler blue, and the paper planes. It also tells whether there is a white ring around a point, as
 * there is around the chosen city, and which colours the Earth has at some others.
 */
export async function look(page: Page, { at = { x: 0, y: 0 }, places = [] as Point[] } = {}) {
  const png = await page.screenshot({ scale: "css", mask: overlays(page), maskColor: "#000000" });
  return page.evaluate(
    async ({ data, at, places }) => {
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
      const [visited, wished, ink] = [read("visited"), read("wished"), read("ink")] as const;
      const [paper, muted] = [read("paper"), read("muted")] as const;

      /** Whether a pixel has nearly this colour. The edges of everything are mixed with what lies next to them. */
      const is = (colour: number[], x: number, y: number, tolerance = 40) => {
        const start = (Math.round(y) * width + Math.round(x)) * 4;
        return colour.every((value, i) => Math.abs((pixels[start + i] ?? 0) - value) < tolerance);
      };
      /** The edges of white letters can be as bright as the pale blue, but they are grey. */
      const isPaleBlue = (x: number, y: number) => {
        const start = (Math.round(y) * width + Math.round(x)) * 4;
        return is(wished, x, y, 50) && (pixels[start + 2] as number) - (pixels[start] as number) > 30;
      };

      /** Every connected area of such pixels: its middle, its size, and how many times longer than wide it is. */
      const areasOf = (test: (x: number, y: number) => boolean) => {
        const isLeft = Uint8Array.from({ length: width * height }, (_, at) =>
          Number(test(at % width, Math.floor(at / width))),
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
          areas.push({ x, y, size: area.length, stretch: Math.sqrt((middle + difference) / (middle - difference)) });
        }
        return areas;
      };
      const isCompact = ({ stretch }: { stretch: number }) => stretch < 1.5;
      const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

      const around = (point: Point, radius: number, steps: number, test: (x: number, y: number) => boolean) =>
        Array.from({ length: steps }, (_, i) => (i * 2 * Math.PI) / steps).map((angle) =>
          test(point.x + radius * Math.cos(angle), point.y + radius * Math.sin(angle)),
        );
      /** The white ring is thin, and nothing next to it is white. */
      const isChosen = (point: Point) => {
        const isWhite = [10, 12.5, 13, 13.5, 16].map((radius) =>
          around(point, radius, 24, (x, y) => is(paper, x, y, 80)),
        );
        const [inside, a, b, c, outside] = isWhite as [boolean[], boolean[], boolean[], boolean[], boolean[]];
        return b.filter((_, i) => (a[i] || b[i] || c[i]) && !(inside[i] && outside[i])).length > 18;
      };

      /**
       * The rings of this radius with such a middle. Every pixel of their colour votes for all points that are as far
       * away from it as the middle of its ring would be, and only the middle of a ring gets votes from all sides.
       */
      const ringsOf = (radius: number, middle: number[]) => {
        const reach = Math.ceil(radius + 1);
        const steps = Array.from({ length: (2 * reach + 1) ** 2 }, (_, i) => ({
          x: (i % (2 * reach + 1)) - reach,
          y: Math.floor(i / (2 * reach + 1)) - reach,
        })).filter(({ x, y }) => Math.abs(Math.hypot(x, y) - radius) < 0.9);
        const votes = new Uint8Array(width * height);
        for (let y = reach; y < height - reach; y++)
          for (let x = reach; x < width - reach; x++)
            if (isPaleBlue(x, y)) for (const step of steps) (votes[(y + step.y) * width + x + step.x] as number)++;
        const found: (Point & { votes: number; isWhole: boolean })[] = [];
        for (const [at, count] of votes.entries()) {
          const [x, y] = [at % width, Math.floor(at / width)];
          if (count < 10 || !is(middle, x, y, 60)) continue;
          const isRound = [radius - 0.6, radius, radius + 0.6].map((r) => around({ x, y }, r, 40, isPaleBlue));
          const parts = [0, 1, 2, 3, 4].map((fifth) =>
            isRound[0]?.slice(fifth * 8, fifth * 8 + 8).filter((_, i) => isRound.some((ring) => ring[fifth * 8 + i])),
          );
          // One of the five dashes of a dashed ring takes up more than half of its fifth.
          const shares = parts.map((part) => (part?.length ?? 0) / 8);
          const all = shares.reduce((sum, share) => sum + share, 0) / 5;
          if (shares.every((share) => share > 0.3)) found.push({ x, y, votes: count, isWhole: all > 0.82 });
        }
        found.sort((a, b) => Number(b.isWhole) - Number(a.isWhole) || b.votes - a.votes);
        return found.filter((ring, i) => !found.slice(0, i).some((better) => apart(ring, better) < 8));
      };
      const rings = ringsOf(4.5, ink);
      const ringsWithDots = ringsOf(6.75, visited);

      const blue = areasOf((x, y) => is(visited, x, y));
      const dots = blue
        // The dot of a city that is on the wishlist as well is smaller.
        .filter((area) => isCompact(area) && area.size > 20)
        .map(({ x, y }) => {
          /** Counts the pixels of letters: white with ink right beside it. On some systems they are thinner than on others. */
          const lettersFrom = (left: number) => {
            let letters = 0;
            for (let atY = y - 7; atY < y + 7; atY++)
              for (let atX = left; atX < left + 45; atX++)
                if (is(paper, atX, atY, 90) && [-2, 2].some((aside) => is(ink, atX + aside, atY, 75))) letters++;
            return letters;
          };
          const [right, left] = [lettersFrom(x + 12), lettersFrom(x - 57)];
          const isLine = around({ x, y }, 60, 360, (atX, atY) => is(visited, atX, atY));
          return {
            x,
            y,
            name: Math.max(right, left) > 30 ? { x: x + (right > left ? 32 : -32), y } : null,
            chosen: isChosen({ x, y }),
            /** Whether it is on the wishlist as well. */
            wished: ringsWithDots.some((ring) => apart(ring, { x, y }) < 3),
            /** How many whole lines lead away from it. */
            legs: isLine.filter((is, i) => is && ![1, 2, 3].some((step) => isLine.at(i - step))).length,
          };
        });

      /** The lines have an edge of ink on both sides. The ice of the Arctic is pale blue here and there, but has none. */
      const isLined = ({ x, y }: Point) =>
        Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 12).some((angle) =>
          [-1, 1].every((side) =>
            [1.5, 2, 2.5].some((far) =>
              is(ink, x + side * far * Math.cos(angle), y + side * far * Math.sin(angle), 60),
            ),
          ),
        );
      const isMark = (area: Point) => [...rings, ...ringsWithDots].some((ring) => apart(ring, area) < 9);
      const isWing = ({ size, stretch }: { size: number; stretch: number }) =>
        size >= 12 && size < 60 && stretch > 1.8 && stretch < 4;
      /** On a coarse screen, the blurred edge between the white wing and the ink around it is as grey as the other wing. */
      const isEdge = (x: number, y: number) =>
        [-1, 0, 1].some((down) =>
          [-1, 0, 1].some((across) => is(paper, x + across, y + down, 24) && is(ink, x - across, y - down, 90)),
        );
      const greyWings = areasOf((x, y) => is(muted, x, y, 24) && !isEdge(x, y)).filter(isWing);
      /**
       * A paper plane has a white wing on its left and a grey one on its right, with an outline in ink around both. Seen
       * whole, the globe of a phone is so small that its planes are too.
       */
      const planes = areasOf((x, y) => is(paper, x, y, 24))
        .filter(isWing)
        .flatMap((left) => {
          const right = greyWings.find((wing) => apart(wing, left) > 2.3 && apart(wing, left) < 4.8);
          if (!right) return [];
          const [x, y] = [(left.x + right.x) / 2, (left.y + right.y) / 2];
          const [acrossX, acrossY] = [right.x - left.x, right.y - left.y];
          const isOutlined = [-1, 1].every((side) =>
            [1.1, 1.2, 1.3, 1.4].some((far) => is(ink, x + side * far * acrossX, y + side * far * acrossY, 90)),
          );
          return isOutlined ? [{ x, y, heading: Math.atan2(-acrossX, acrossY) }] : [];
        });

      return {
        dots,
        /** Cities on the wishlist that were not visited, and stops on planned trips that are neither. */
        wishes: rings.filter(({ isWhole }) => isWhole),
        stops: rings.filter(({ isWhole }) => !isWhole),
        /** How many pixels of whole lines there are. */
        line: blue.filter((area) => !isCompact(area)).reduce((sum, { size }) => sum + size, 0),
        dashes: areasOf(isPaleBlue).filter(
          (area) => !isCompact(area) && area.size > 3 && !isMark(area) && isLined(area),
        ),
        planes,
        isChosen: isChosen(at),
        /** The average colour of the pixels around each place. */
        colours: places.map((place) =>
          [0, 1, 2].map((part) => {
            let sum = 0;
            for (let y = -3; y <= 3; y++)
              for (let x = -3; x <= 3; x++)
                sum += pixels[((Math.round(place.y) + y) * width + Math.round(place.x) + x) * 4 + part] as number;
            return Math.round(sum / 49);
          }),
        ) as [red: number, green: number, blue: number][],
      };
    },
    { data: `data:image/png;base64,${png.toString("base64")}`, at, places },
  );
}
