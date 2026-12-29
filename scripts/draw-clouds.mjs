// Makes src/features/globe/clouds.json: the two banks of clouds behind the globe, and the small one that floats over its
// seas. Run it after changing a cloud:
//   node scripts/draw-clouds.mjs
import { writeFileSync } from "node:fs";

/** Each bank repeats after this many units, so that it can drift past without an end. */
const WIDTH = 1600;
const HEIGHT = 560;

// Heaps from the back to the front: where the middle and the top are, half the width, the height of the dome, and how
// many bulges it has. Below the dome the sides widen, down to the foot of the cloud.
const FAR = [
  [330, 270, 130, 120, 8],
  [200, 350, 130, 100, 7],
  [470, 366, 150, 100, 7],
  [1010, 330, 140, 120, 8],
  [860, 406, 150, 90, 7],
  [1170, 396, 150, 100, 7],
  [660, 446, 190, 90, 8],
  [20, 446, 180, 90, 8],
  [1400, 440, 210, 90, 8],
];
const NEAR = [
  [1584, 36, 74, 84, 6],
  [1660, 100, 84, 90, 7],
  [1500, 122, 88, 96, 7],
  [1606, 176, 118, 112, 8],
  [1724, 244, 100, 100, 7],
  [1440, 262, 106, 104, 7],
  [1586, 318, 150, 116, 9],
  [846, 292, 80, 78, 6],
  [764, 356, 92, 80, 7],
  [930, 372, 98, 80, 7],
  [1790, 398, 130, 90, 7],
  [1330, 414, 130, 84, 7],
  [842, 444, 160, 90, 8],
  [1600, 456, 180, 90, 8],
  [500, 482, 150, 70, 7],
  [1110, 490, 160, 66, 7],
];
// 120 wide and 60 high, and flat below.
const SMALL = [
  [44, 14, 22, 30, 5],
  [70, 4, 28, 38, 6],
  [24, 32, 18, 22, 5],
  [96, 26, 18, 26, 5],
  [60, 36, 30, 22, 6],
];

let seed = 7;
/** The same "random" numbers every time, so that the clouds keep their shape. */
function between(low, high) {
  seed = (seed * 16807) % 2147483647;
  return low + ((high - low) * seed) / 2147483647;
}

/** One heap: the points around its whole shape, and around the part that lies in the shade. */
function heap([middle, top, halfWidth, height, count], foot) {
  const base = top + height;
  const dome = Array.from({ length: count + 1 }, (_, i) => {
    const angle = Math.PI * (1 - (i + (i % count === 0 ? 0 : between(-0.28, 0.28))) / count);
    const swell = between(0.95, 1.04);
    return [middle + halfWidth * Math.cos(angle) * swell, base - height * Math.sin(angle) * swell];
  });
  const side = (direction) => {
    const points = [];
    for (let y = base, x = halfWidth; y < foot; ) {
      y += between(0.5, 0.7) * halfWidth;
      x += between(0.06, 0.2) * halfWidth;
      points.push([middle + direction * x, y]);
    }
    return points;
  };
  const outline = [...side(-1).reverse(), ...dome, ...side(1)];

  // The light comes from the upper left. The lit side bulges into the shade, down to the foot of the cloud.
  const from = outline.indexOf(dome[Math.max(2, Math.round(count * 0.62))]);
  const [start, end] = [outline[from], [middle - halfWidth * 0.5, Math.max(foot, outline.at(-1)[1])]];
  const steps = Math.max(3, Math.round(Math.hypot(end[0] - start[0], end[1] - start[1]) / (halfWidth * 0.46)));
  const edge = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const uneven = () => (i % steps === 0 ? 0 : between(-0.06, 0.06) * halfWidth);
    const bow = Math.sin(Math.PI * t) * 0.3 * halfWidth;
    return [start[0] + (end[0] - start[0]) * t + bow + uneven(), start[1] + (end[1] - start[1]) * t + uneven()];
  });
  return { outline, shaded: outline.slice(from), edge: edge.reverse() };
}

const REACH = 0.6; // The radius of a bulge, as a share of the distance it spans.
const round = (number) => Math.round(number);

/** An SVG path with a round bulge from each point to the next. */
function path({ outline, shaded, edge }) {
  const bulges = (points, sweep) =>
    points.slice(1).map(([x, y], i) => {
      const radius = round(Math.hypot(x - points[i][0], y - points[i][1]) * REACH);
      return `A${radius} ${radius} 0 0 ${sweep} ${round(x)} ${round(y)}`;
    });
  const start = ([x, y]) => `M${round(x)} ${round(y)}`;
  return {
    body: [start(outline[0]), ...bulges(outline, 1), "Z"].join(""),
    shade: [
      start(shaded[0]),
      ...bulges(shaded, 1),
      `L${round(edge[0][0])} ${round(edge[0][1])}`,
      ...bulges(edge, 0),
      "Z",
    ].join(""),
  };
}

/** The same shapes as closed rings of points, x to the east and y to the north, for a cloud that lies on the globe. */
function rings({ outline, shaded, edge }, foot) {
  const bulges = (points, side) =>
    points.slice(1).flatMap(([x, y], i) => {
      const [fromX, fromY] = points[i];
      const [dx, dy] = [x - fromX, y - fromY];
      const span = Math.hypot(dx, dy);
      const radius = span * REACH;
      const depth = Math.sqrt(radius ** 2 - (span / 2) ** 2);
      const middle = [(fromX + x) / 2 - (side * dy * depth) / span, (fromY + y) / 2 + (side * dx * depth) / span];
      const first = Math.atan2(fromY - middle[1], fromX - middle[0]);
      const turn = side * 2 * Math.asin(span / 2 / radius);
      return [1, 2, 3, 4, 5, 6].map((step) => {
        const angle = first + (turn * step) / 6;
        return [middle[0] + radius * Math.cos(angle), middle[1] + radius * Math.sin(angle)];
      });
    });
  const close = (points) => {
    const flat = points.map(([x, y]) => [x - 60, foot - Math.min(y, foot)].map((number) => round(number * 10) / 10));
    return [...flat, flat[0]];
  };
  return {
    body: close([outline[0], ...bulges(outline, 1)]),
    shade: close([shaded[0], ...bulges(shaded, 1), edge[0], ...bulges(edge, -1)]),
  };
}

const clouds = {
  width: WIDTH,
  height: HEIGHT,
  far: FAR.map((shape) => path(heap(shape, HEIGHT))),
  near: NEAR.map((shape) => path(heap(shape, HEIGHT))),
  small: SMALL.map((shape) => rings(heap(shape, 60), 60)),
};
writeFileSync(new URL("../src/features/globe/clouds.json", import.meta.url), `${JSON.stringify(clouds)}\n`);
console.log(`Drew ${FAR.length + NEAR.length + SMALL.length} heaps of cloud.`);
