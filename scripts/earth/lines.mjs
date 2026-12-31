// What can be done with a line on the globe: a list of points, each with its longitude and its latitude in degrees, and
// whatever else is known about it. All distances are in kilometres.
import { rad } from "./grid.mjs";

const KM_PER_DEGREE = 111.2;

export const distance = ([a, b], [c, d]) => Math.hypot((c - a) * Math.cos(((b + d) / 2) * rad), d - b) * KM_PER_DEGREE;
export const lengthOf = (line) => line.slice(1).reduce((sum, point, i) => sum + distance(line[i], point), 0);

/** How a point sees the others: so many kilometres to the east and to the north. */
const seenFrom = ([lng, lat]) => {
  const narrow = Math.cos(lat * rad) * KM_PER_DEGREE;
  return ([x, y]) => [(x - lng) * narrow, (y - lat) * KM_PER_DEGREE];
};

/** How far along the way from the first to the second the point is that lies closest to the third, from 0 to 1. */
function shareOf([x0, y0], [x1, y1], [x, y]) {
  const [dx, dy] = [x1 - x0, y1 - y0];
  return Math.min(Math.max(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1), 0), 1);
}

/**
 * How far a point is from a line, and where the line is closest to it: before its point number `next`, after this share of
 * the way there from the one before.
 */
export function nearest(line, point) {
  const seen = line.map(seenFrom(point));
  let best = { far: Math.hypot(...seen[0]), next: 1, share: 0 };
  for (let next = 1; next < line.length; next++) {
    const [from, to] = [seen[next - 1], seen[next]];
    const share = shareOf(from, to, [0, 0]);
    const far = Math.hypot(from[0] + share * (to[0] - from[0]), from[1] + share * (to[1] - from[1]));
    if (far < best.far) best = { far, next, share };
  }
  return best;
}

/**
 * The same line without the bends that are smaller than this. It is the method of Douglas and Peucker: the point that is the
 * furthest from the straight way stays, if it is far enough.
 */
export function simpler(line, precision) {
  if (line.length < 3) return line;
  const seen = line.map(seenFrom(line[0]));
  const last = seen.at(-1);
  let [most, at] = [0, 0];
  for (let i = 1; i < line.length - 1; i++) {
    const share = shareOf(seen[0], last, seen[i]);
    const far = Math.hypot(seen[i][0] - share * last[0], seen[i][1] - share * last[1]);
    if (far > most) [most, at] = [far, i];
  }
  if (most < precision) return [line[0], line.at(-1)];
  return [...simpler(line.slice(0, at + 1), precision), ...simpler(line.slice(at), precision).slice(1)];
}
