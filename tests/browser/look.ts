import type { Page } from "@playwright/test";
import { PLANE } from "../../src/features/globe/marks";

export type Point = { x: number; y: number };

export const overlays = (page: Page) => [
  page.locator("header"),
  // On a wide screen, also what can be seen between the header and the list.
  page.locator("main > div").first(),
  page.locator("[data-part=list]"),
  page.getByRole("region", { name: /^Selected (city|trip)$/ }),
  page.locator("[data-part=results]"),
];

/**
 * To the browser, the globe is one picture, so the tests look at that picture. This finds the tokens of the cities, the
 * whole lines and the dashes of the trips, and the planes, all by their colours and shapes. It also tells whether there
 * is a ring around a point, as there is around the chosen city, and which colours the Earth has at some others.
 */
export async function look(page: Page, { at = { x: 0, y: 0 }, places = [] as Point[] } = {}) {
  const png = await page.screenshot({ scale: "css", mask: overlays(page), maskColor: "#000000" });
  return page.evaluate(
    async ({ data, at, places, plane }) => {
      const image = new Image();
      image.src = data;
      await image.decode();
      const { width, height } = image;
      const penFor = (wide: number, high: number) =>
        Object.assign(document.createElement("canvas"), { width: wide, height: high }).getContext("2d", {
          willReadFrequently: true,
        }) as CanvasRenderingContext2D;
      const pen = penFor(width, height);
      pen.drawImage(image, 0, 0);
      const pixels = pen.getImageData(0, 0, width, height).data;

      const theme = getComputedStyle(document.documentElement);
      const read = (name: string) => {
        pen.fillStyle = theme.getPropertyValue(`--color-${name}`);
        pen.fillRect(0, 0, 1, 1);
        return [...pen.getImageData(0, 0, 1, 1).data.subarray(0, 3)];
      };
      const [visited, wished, planned] = [read("visited"), read("wished"), read("planned")] as const;
      const [ink, paper] = [read("ink"), read("paper")] as const;

      /**
       * Whether a pixel has nearly this colour. The sea, the desert and the boats have similar ones, and the edges of
       * everything are mixed with what lies next to them.
       */
      const is = (colour: number[], x: number, y: number, tolerance = 22) => {
        const start = (Math.round(y) * width + Math.round(x)) * 4;
        return colour.every((value, i) => Math.abs((pixels[start + i] ?? -999) - value) < tolerance);
      };

      type Area = { x: number; y: number; stretch: number; parts: number[] };
      /** Every connected area of such pixels: its middle, all that belongs to it, and how many times longer than wide it is. */
      const areasOf = (test: (x: number, y: number) => boolean) => {
        const isLeft = Uint8Array.from({ length: width * height }, (_, at) =>
          Number(test(at % width, Math.floor(at / width))),
        );
        const areas: Area[] = [];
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
          const mean = (value: (x: number, y: number) => number) =>
            parts.reduce((sum, at) => sum + value(at % width, Math.floor(at / width)), 0) / parts.length;
          const [x, y] = [mean((x) => x), mean((_, y) => y)];
          const [across, down] = [mean((at) => (at - x) ** 2), mean((_, at) => (at - y) ** 2)];
          const both = mean((atX, atY) => (atX - x) * (atY - y));
          const [middle, difference] = [(across + down) / 2 + 1 / 12, Math.hypot((across - down) / 2, both)];
          areas.push({ x, y, parts, stretch: Math.sqrt((middle + difference) / (middle - difference)) });
        }
        return areas;
      };
      const isCompact = ({ stretch }: Area) => stretch < 1.6;
      const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
      const around = <Result>(point: Point, radius: number, steps: number, test: (x: number, y: number) => Result) =>
        Array.from({ length: steps }, (_, i) => (i * 2 * Math.PI) / steps).map((angle) =>
          test(point.x + radius * Math.cos(angle), point.y + radius * Math.sin(angle)),
        );

      /** In which of 24 directions there is such a pixel, as far away as one of these distances. */
      const ringOf = (colour: number[], point: Point, radii: number[], tolerance: number) =>
        radii
          .map((radius) => around(point, radius, 24, (x, y) => is(colour, x, y, tolerance)))
          .reduce((found, next) => found.map((isThere, i) => isThere || next[i] === true));
      /** The white ring has ink on both sides. The star of a city on the wishlist covers a part of it. */
      const isChosen = (point: Point) => {
        const inside = ringOf(ink, point, [12.4, 13], 100);
        const white = ringOf(paper, point, [14.6, 15, 15.4], 60);
        const outside = ringOf(ink, point, [17, 17.6], 100);
        return white.filter((isThere, i) => isThere && inside[i] && outside[i]).length > 15;
      };

      const [blue, golden, coral] = [visited, wished, planned].map((colour) => areasOf((x, y) => is(colour, x, y)));
      const [lines, stars, reds] = [blue as Area[], golden as Area[], coral as Area[]] as const;
      /** Lines and dashes have a white edge on both sides. */
      const isLined = (area: Area) => {
        if (isCompact(area) || area.parts.length < 8) return false;
        const isInside = area.parts.filter((at) => {
          const [x, y] = [at % width, Math.floor(at / width)];
          return Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 8).some((angle) =>
            [-1, 1].every((side) =>
              [1.5, 2.5, 3.5].some((far) =>
                is(paper, x + side * far * Math.cos(angle), y + side * far * Math.sin(angle), 90),
              ),
            ),
          );
        });
        return isInside.length > 0.5 * area.parts.length;
      };
      /**
       * The tokens in this colour, by their white rim and the black line around it. How large they are depends on the size
       * of the globe. One can lie half below another.
       */
      const coinsOf = (areas: Area[]) => {
        const rimAt = (point: Point, size: number) => {
          const white = ringOf(paper, point, [7.6 * size, 8.3 * size], 70);
          const black = ringOf(ink, point, [9.6 * size, 10.2 * size], 100);
          return white.filter((isThere, i) => isThere && black[i]).length;
        };
        const coins: Point[] = [];
        for (const area of areas) {
          if (area.parts.length < 12 || coins.some((coin) => apart(coin, area) < 7)) continue;
          const tried = [0.8, 0.9, 1, 1.15].flatMap((size) =>
            Array.from({ length: 25 ** 2 }, (_, i) => {
              const point = { x: area.x + (i % 25) / 2 - 6, y: area.y + Math.floor(i / 25) / 2 - 6 };
              return { ...point, rim: rimAt(point, size) };
            }),
          );
          const most = Math.max(...tried.map(({ rim }) => rim));
          if (most < 11) continue;
          // Several fit as well as each other. Its middle is that of all of them.
          const best = tried.filter(({ rim }) => rim === most);
          const mean = (axis: "x" | "y") => best.reduce((sum, point) => sum + point[axis], 0) / best.length;
          coins.push({ x: mean("x"), y: mean("y") });
        }
        return coins;
      };
      const coins = coinsOf(lines);
      const stops = coinsOf(reds);
      /** Without the parts of a token beside what is drawn on it. */
      const linesIn = (areas: Area[]) =>
        areas.filter((area) => isLined(area) && ![...coins, ...stops].some((coin) => apart(coin, area) < 9));
      const hasRim = (star: Area) => ringOf(paper, star, [5, 6, 7, 8, 9, 10], 90).filter(Boolean).length > 18;
      const golds = stars.filter((area) => isCompact(area) && area.parts.length > 9);
      const isBeside = (star: Area, coin: Point) => star.x > coin.x && star.y < coin.y && apart(star, coin) < 14;

      const dots = coins.map(({ x, y }) => {
        /** Counts the pixels of letters: white with ink right beside it. On some systems they are thinner than on others. */
        const lettersFrom = (left: number) => {
          let letters = 0;
          for (let atY = y - 7; atY < y + 7; atY++)
            for (let atX = left; atX < left + 45; atX++)
              if (
                is(paper, atX, atY, 90) &&
                [-2, 2].some((aside) => is(ink, atX + aside, atY, 75)) &&
                !coins.some((coin) => apart(coin, { x: atX, y: atY }) < 13)
              )
                letters++;
          return letters;
        };
        const [right, left] = [lettersFrom(x + 13), lettersFrom(x - 58)];
        const isLine = around({ x, y }, 60, 360, (atX, atY) => is(visited, atX, atY));
        return {
          x,
          y,
          name: Math.max(right, left) > 45 ? { x: x + (right > left ? 36 : -36), y } : null,
          chosen: isChosen({ x, y }),
          /** Whether it is on the wishlist as well. Then there is a small star at its upper right. */
          wished: golds.some((star) => isBeside(star, { x, y })),
          /** How many whole lines lead away from it. */
          legs: isLine.filter((is, i) => is && ![1, 2, 3].some((step) => isLine.at(i - step))).length,
        };
      });

      // ---- The planes, which are compared with the drawing they are made from
      const SIDE = 45;
      const shape = new Path2D(plane);
      const stencilPen = penFor(SIDE, SIDE);
      /** The plane in this size and direction: which fields of a small square it covers. */
      const stencilOf = (scale: number, turn: number) => {
        stencilPen.setTransform(1, 0, 0, 1, 0, 0);
        stencilPen.clearRect(0, 0, SIDE, SIDE);
        stencilPen.translate(SIDE / 2, SIDE / 2);
        stencilPen.rotate(turn);
        stencilPen.scale(scale, scale);
        stencilPen.fill(shape);
        const { data } = stencilPen.getImageData(0, 0, SIDE, SIDE);
        const fields = Array.from({ length: SIDE ** 2 }, (_, i) => i).filter((i) => (data[4 * i + 3] ?? 0) > 200);
        const mean = (part: (i: number) => number) => fields.reduce((sum, i) => sum + part(i), 0) / fields.length;
        return { fields, x: mean((i) => i % SIDE), y: mean((i) => Math.floor(i / SIDE)) };
      };
      const turns = Array.from({ length: 48 }, (_, i) => (i * Math.PI) / 24);
      const stencils = [0.45, 0.52, 0.6, 0.68, 0.76, 0.85, 0.95, 1.05, 1.15, 1.25].flatMap((scale) =>
        turns.map((turn) => ({ turn, ...stencilOf(scale, turn) })),
      );
      // Letters, foam and snow are just as white. But a plane lies on its line, and has a black one of its own around it.
      const wholeLines = linesIn(lines);
      const dashes = linesIn(reds);
      const painted = new Set([...wholeLines, ...dashes].flatMap(({ parts }) => parts));
      const isOnLine = ({ x, y }: Point) =>
        [9, 12, 15, 18].some((radius) =>
          around({ x, y }, radius, 72, (atX, atY) => painted.has(Math.round(atY) * width + Math.round(atX))).includes(
            true,
          ),
        );
      const isOutlined = ({ parts }: Area) => {
        const own = new Set(parts);
        const edges = parts.flatMap((at) =>
          [1, -1, width, -width].filter((step) => !own.has(at + step)).map((step) => [at, step] as const),
        );
        const isDark = edges.filter(([at, step]) =>
          [1, 2].some((far) => is(ink, (at + far * step) % width, Math.floor((at + far * step) / width), 120)),
        );
        return isDark.length > 0.8 * edges.length;
      };
      const planes = areasOf((x, y) => is(paper, x, y, 60))
        .filter((area) => area.parts.length > 20 && area.parts.length < 420 && isOnLine(area) && isOutlined(area))
        .flatMap((area) => {
          const own = new Set(area.parts);
          const matches = stencils.map(({ turn, fields, x, y }) => {
            const [aside, down] = [Math.round(area.x - x), Math.round(area.y - y)];
            const both = fields.filter((i) =>
              own.has((Math.floor(i / SIDE) + down) * width + (i % SIDE) + aside),
            ).length;
            return { turn, share: both / (fields.length + own.size - both) };
          });
          const best = matches.reduce((a, b) => (b.share > a.share ? b : a));
          // Its picture turns around its own middle, which is not that of the white pixels, but close to it.
          return best.share > 0.63
            ? [{ x: area.x, y: area.y, heading: Math.atan2(-Math.cos(best.turn), Math.sin(best.turn)) }]
            : [];
        });

      const middleOf = ({ x, y }: Area) => ({ x, y });
      return {
        /** The cities that were visited. */
        dots,
        /** Those that are only on the wishlist, and the stops of planned trips that are neither. */
        wishes: golds.filter((star) => hasRim(star) && !coins.some((coin) => isBeside(star, coin))).map(middleOf),
        stops,
        /** How many pixels of whole lines there are. */
        line: wholeLines.reduce((sum, { parts }) => sum + parts.length, 0),
        dashes: dashes.map(middleOf),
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
    { data: `data:image/png;base64,${png.toString("base64")}`, at, places, plane: PLANE },
  );
}
