// Reads the real outlines of all land, island by island. Nothing has been made simpler yet.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { rad } from "./grid.mjs";

/** How many lines across each row of the map are looked at. The more, the more exactly a coast lies between two pixels. */
const LINES = 4;

const shapesIn = (folder, name) =>
  JSON.parse(readFileSync(join(folder, `${name}.geojson`), "utf8")).features.flatMap(({ geometry }) =>
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates,
  );

/** Every piece of land that is surrounded by water: its outline, its size and a point in its middle. The largest first. */
export function readIslands(folder) {
  const pieces = [...shapesIn(folder, "ne_10m_land"), ...shapesIn(folder, "ne_10m_minor_islands")]
    .map((rings) => ({ rings, km2: areaOf(rings[0]), ...middleOf(rings[0]) }))
    .toSorted((a, b) => b.km2 - a.km2);
  return joinHalves(pieces).toSorted((a, b) => b.km2 - a.km2);
}

/** The files cut everything along the 180th meridian. What touches it from both sides at the same place is one piece. */
function joinHalves(pieces) {
  const edgesAt = (meridian) =>
    pieces.flatMap((piece) => {
      const lats = piece.rings[0].filter(([lng]) => Math.abs(lng - meridian) < 1e-4).map(([, lat]) => lat);
      return lats.length > 1 ? [{ piece, south: Math.min(...lats), north: Math.max(...lats) }] : [];
    });
  const parts = new Map();
  for (const east of edgesAt(180))
    for (const west of edgesAt(-180)) {
      if (east.piece === west.piece || east.south > west.north || west.south > east.north) continue;
      // The larger half keeps its place, and the smaller one becomes a part of it.
      const [small, large] = [east.piece, west.piece].toSorted((a, b) => a.km2 - b.km2);
      parts.set(small, large);
    }
  return pieces.flatMap((piece) => {
    if (parts.has(piece)) return [];
    const others = [...parts].filter(([, large]) => large === piece).map(([small]) => small);
    const all = [piece, ...others];
    return [{ ...piece, rings: all.flatMap(({ rings }) => rings), km2: all.reduce((sum, { km2 }) => sum + km2, 0) }];
  });
}

/** The lakes above this size, in square kilometres. */
export const readLakes = (folder, smallest) =>
  shapesIn(folder, "ne_10m_lakes")
    .map((rings) => ({ rings, km2: areaOf(rings[0]) }))
    .filter(({ km2 }) => km2 > smallest);

/** Calls `touch` for every pixel of a map that lies inside this outline and outside its holes, with its share of it. */
export function fill(rings, width, touch) {
  const height = width / 2;
  const at = ([lng, lat]) => [((lng + 180) / 360) * width, ((90 - lat) / 180) * height * LINES];
  const crossings = new Map();
  for (const ring of rings)
    for (let i = 1; i < ring.length; i++) {
      const [[x0, y0], [x1, y1]] = [at(ring[i - 1]), at(ring[i])];
      const [low, high] = [Math.min(y0, y1), Math.max(y0, y1)];
      for (let line = Math.max(Math.ceil(low - 0.5), 0); line + 0.5 < high && line < height * LINES; line++) {
        const x = x0 + ((line + 0.5 - y0) / (y1 - y0)) * (x1 - x0);
        const found = crossings.get(line);
        if (found) found.push(x);
        else crossings.set(line, [x]);
      }
    }
  for (const [line, found] of crossings) {
    found.sort((a, b) => a - b);
    const start = Math.floor(line / LINES) * width;
    for (let i = 0; i + 1 < found.length; i += 2) {
      const [from, to] = [Math.max(found[i], 0), Math.min(found[i + 1], width)];
      for (let x = Math.floor(from); x < to; x++) touch(start + x, (Math.min(x + 1, to) - Math.max(x, from)) / LINES);
    }
  }
}

/** In square kilometres. */
function areaOf(ring) {
  let sum = 0;
  for (let i = 1; i < ring.length; i++) {
    const [[x0, y0], [x1, y1]] = [ring[i - 1], ring[i]];
    sum += (x1 - x0) * rad * (2 + Math.sin(y0 * rad) + Math.sin(y1 * rad));
  }
  return Math.abs((sum * 6371 ** 2) / 2);
}

function middleOf(ring) {
  const [lngs, lats] = [ring.map(([lng]) => lng), ring.map(([, lat]) => lat)];
  const half = (values) => (values.reduce((a, b) => Math.min(a, b)) + values.reduce((a, b) => Math.max(a, b))) / 2;
  return { lng: half(lngs), lat: half(lats) };
}
