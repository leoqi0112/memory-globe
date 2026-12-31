// In which direction the water flows. The source has drawn every piece of a river in either one.
import { read, widthOf } from "./grid.mjs";
import { distance, nearest } from "./lines.mjs";

/** Two pieces belong together if one ends this close to the other, in kilometres. */
export const GAP = 15;
/** This far from the coast a river can end, because the tide goes on from there. */
export const NEAR_COAST = 110;
/** Rather than one metre uphill, water would take a detour of so many kilometres. Small steps may be mistakes. */
const UPHILL = 10;
const STEP = 10;
/** A mouth lies no higher than this above the sea, or above the lowest place if there is no sea. */
const LOW = 25;

/**
 * Turns the pieces so that each of them leads to the sea by the shortest way there is through all of them. Where there is no
 * sea, the water flows to the lowest place.
 */
export function downhill(pieces, shore, heights) {
  const ways = waysAlong(pieces, heights);
  for (const network of networksOf(ways)) flood(mouthsOf(network, shore));
  for (const [i, way] of ways.entries()) if (way[0].left < way.at(-1).left) pieces[i].line.reverse();
}

/**
 * For every piece its ends, and the places on it where another one begins or ends. All of them are linked to what they can
 * be reached from. `left` is how far it still is from there to the sea.
 */
function waysAlong(pieces, heights) {
  const stopAt = (point, at, isEnd) => ({
    ...{ point, at, isEnd, isFree: isEnd, links: [], left: Infinity },
    height: lowestAround(heights, point),
  });
  const link = (a, b, far) => {
    a.links.push({ to: b, far });
    b.links.push({ to: a, far });
  };
  const ways = pieces.map(({ line }) => {
    let km = 0;
    const along = line.map((point, i) => {
      if (i) km += distance(line[i - 1], point);
      return km;
    });
    return { along, stops: [stopAt(line[0], 0, true), stopAt(line.at(-1), km, true)] };
  });
  for (const [i, { stops }] of ways.entries())
    for (const [j, { line }] of pieces.entries()) {
      if (i === j) continue;
      for (const end of stops.slice(0, 2)) {
        const { far, next, share } = nearest(line, end.point);
        if (far > GAP) continue;
        const { along, stops: others } = ways[j];
        const at = along[next - 1] + share * (along[next] - along[next - 1]);
        let stop = others.find((other) => Math.abs(other.at - at) < 1);
        if (!stop) {
          stop = stopAt(end.point, at, false);
          others.push(stop);
        }
        link(end, stop, far);
        end.isFree = false;
      }
    }
  return ways.map(({ stops }) => {
    const way = stops.toSorted((a, b) => a.at - b.at);
    way.slice(1).forEach((stop, i) => {
      link(way[i], stop, stop.at - way[i].at);
    });
    return way;
  });
}

/** Rivers flow through valleys, which lie lower than the average of what is around them. */
function lowestAround(heights, [lng, lat]) {
  const step = 360 / widthOf(heights);
  return Math.min(...[-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => read(heights, lng + x * step, lat + y * step))));
}

/** The stops that hang together. */
function networksOf(ways) {
  const seen = new Set();
  return ways.flatMap(([start]) => {
    if (seen.has(start)) return [];
    seen.add(start);
    const network = [start];
    // It grows while we go through it.
    for (const { links } of network)
      for (const { to } of links)
        if (!seen.has(to)) {
          seen.add(to);
          network.push(to);
        }
    return [network];
  });
}

/** Where the water leaves, with the way that is left from there. */
function mouthsOf(network, shore) {
  const ends = network.filter(({ isEnd }) => isEnd);
  const lowest = (stops) => stops.reduce((a, b) => (b.height < a.height ? b : a));
  const sea = Math.max(lowest(ends).height, 0);
  const mouths = ends.filter(({ point, height }) => height < sea + LOW && read(shore, ...point) < NEAR_COAST);
  if (!mouths.length) {
    const free = ends.filter(({ isFree }) => isFree);
    mouths.push(lowest(free.length ? free : ends));
  }
  // If another piece goes on from there, that is most likely the way to the sea.
  for (const mouth of mouths) mouth.left = mouth.isFree ? 0 : 300 + 5 * Math.max(read(shore, ...mouth.point), 0);
  return mouths;
}

/** From the mouths upwards, every stop finds the shortest way to the sea. */
function flood(mouths) {
  let changed = new Set(mouths);
  while (changed.size) {
    const next = new Set();
    for (const { left, height, links } of changed)
      for (const { to, far } of links) {
        const longer = left + far + UPHILL * Math.max(height - to.height - STEP, 0);
        if (longer > to.left - 0.01) continue;
        to.left = longer;
        next.add(to);
      }
    changed = next;
  }
}
