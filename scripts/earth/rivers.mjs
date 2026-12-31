// The great rivers, each one as a line from its source to its mouth.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { alongLine } from "./coast.mjs";
import { downhill, GAP, NEAR_COAST } from "./flow.mjs";
import { rad, read } from "./grid.mjs";
import { distance, lengthOf, nearest, simpler } from "./lines.mjs";

/** From how many kilometres on a bend is worth a point of its own. */
const PRECISION = 7;
/** Between two pieces with the same name there may be a reservoir. */
const RESERVOIR = 200;
/** How wide an arm is, compared with the river that it leaves. */
const ARM = 0.72;

/** Some are far better known than their place in the source's list, and others the other way round. */
const RANKS = {
  ...Object.fromEntries(
    [
      ...["Rhône", "Po", "Garonne", "Duero", "Don", "Hudson", "Uruguay", "Limpopo", "Cubango", "Okavango"],
      ...["Yamuna", "Narmada", "Krishna", "Chao Phraya", "Hong"],
    ].map((name) => [name, 5]),
  ),
  "Irrawaddy Delta": 4,
  Tongariro: 9,
  Tuotuo: 9,
  Tongtian: 9,
  Damqogkanbab: 9,
  Ideriyn: 9,
  "Bykovskaya Protoka": 9,
  "Olenekskaya Protoka": 9,
  "St. Lawrence": 9,
  Chixoy: 9,
};
/** Where the tide reaches far inland, the source has no river any more, but our map no sea yet. Each has a rank and points. */
const MISSING = {
  "St. Lawrence": [
    2,
    "-76.3 44.2, -75.5 44.7, -74.7 45, -73.9 45.35, -73.5 45.6, -72.55 46.35, -71.2 46.82, -70.8 47, -70.4 47.3",
  ],
  Yangtze: [1, "119.61 32.2, 120.3 31.95, 120.9 31.9, 121.3 31.65"],
  Amur: [3, "140.71 53.11, 141.2 52.95"],
  Uruguay: [5, "-58.2 -32.4, -58.35 -33.1, -58.4 -33.9, -58.3 -34.3"],
  Thelon: [5, "-93.77 63.99, -92.5 63.85, -91.5 63.6, -90.7 63.35"],
};

/**
 * The most important ones come first. Each has a rank, from 1 for the Amazon to 5, and points on the way of the water, every
 * one with how wide the river is there, in pixels on a small globe. None gets narrower on its way.
 */
export function readRivers(folder, shore, heights, { ranks, shortest }) {
  const { features } = JSON.parse(readFileSync(join(folder, "ne_10m_rivers_lake_centerlines.geojson"), "utf8"));
  const pieces = features.flatMap(({ geometry, properties }) => {
    const name = properties.name_en ?? properties.name;
    const rank = RANKS[name] ?? RANKS[properties.name] ?? properties.scalerank;
    if (!geometry || rank > ranks) return [];
    const lines = geometry.type === "LineString" ? [geometry.coordinates] : geometry.coordinates;
    return lines.map((line) => ({ name, rank, line: line.map(([lng, lat]) => [lng, lat]) }));
  });
  for (const [name, [rank, course]] of Object.entries(MISSING)) {
    const line = course.split(", ").map((point) => point.split(" ").map(Number));
    pieces.push({ name, rank, line: alongLine(line, 100) });
  }
  downhill(pieces, shore, heights);
  const rivers = together(pieces, shore)
    .flatMap(({ rank, line }) => onLand(line, shore).map((part) => ({ rank, line: part })))
    .filter(({ line }) => lengthOf(line) > shortest);
  return withWidths(rivers).toSorted((a, b) => a.rank - b.rank || lengthOf(b.line) - lengthOf(a.line));
}

/** Pieces that end where another one begins become a single line. The most important ones choose first. */
function together(pieces, shore) {
  const important = pieces.toSorted((a, b) => a.rank - b.rank || lengthOf(b.line) - lengthOf(a.line));
  const after = new Map(important.map((piece) => [piece, startingAt(piece, GAP)]));
  const followers = new Set([...after.values()].flat());
  // Where a reservoir lies in between, the river goes on under the same name.
  for (const piece of important)
    if (piece.name && !after.get(piece).length && read(shore, ...piece.line.at(-1)) > NEAR_COAST) {
      const beyond = startingAt(piece, RESERVOIR).filter(({ name }) => name === piece.name);
      after.set(piece, beyond.filter((other) => !followers.has(other)).slice(0, 1));
    }
  for (const next of [...after.values()].flat()) followers.add(next);

  const left = new Set(pieces);
  const joined = [];
  // First those that begin at a source, and then whatever is left of circles.
  for (const first of [...important.filter((piece) => !followers.has(piece)), ...important]) {
    if (!left.has(first)) continue;
    const line = [first.line[0]];
    let { rank } = first;
    for (let piece = first; piece; piece = after.get(piece).find((next) => left.has(next))) {
      left.delete(piece);
      line.push(...piece.line.slice(1));
      rank = Math.min(rank, piece.rank);
    }
    joined.push({ rank, line });
  }
  return joined;

  /** The pieces that begin this close to where another one ends, the closest first. */
  function startingAt(piece, most) {
    const far = (other) => distance(other.line[0], piece.line.at(-1));
    return important
      .filter((other) => other !== piece && far(other) < most)
      .toSorted((a, b) => Math.round(far(a) / 3) - Math.round(far(b) / 3));
  }
}

/**
 * The parts of a river that lie on our land, without the bends that nobody could see. The third number of every point is the
 * share of the whole way that the water has behind it.
 */
function onLand(line, shore) {
  const parts = [];
  let part = [];
  const whole = lengthOf(line);
  let gone = 0;
  line.forEach((point, i) => {
    if (i) gone += distance(line[i - 1], point);
    const isLand = read(shore, point[0], point[1]) > -3;
    if (isLand) part.push([...point, gone / whole]);
    else {
      if (part.length > 1) parts.push(part);
      part = [];
    }
  });
  if (part.length > 1) parts.push([...part, ...toCoast(part, shore)]);
  return parts.map((points) => simpler(points, PRECISION));
}

/** Our coasts are rounder than the real ones. Where a river ends close to one, it flows on to it by the shortest way. */
function toCoast(part, shore) {
  const [lng, lat, gone] = part.at(-1);
  const inland = read(shore, lng, lat);
  if (inland > NEAR_COAST) return [];
  const around = Array.from({ length: 32 }, (_, i) => (i * Math.PI) / 16);
  for (let km = 3; km < 1.6 * inland + 9; km += 3)
    for (const way of around) {
      const north = lat + (km * Math.sin(way)) / 111.2;
      const east = lng + (km * Math.cos(way)) / 111.2 / Math.cos(lat * rad);
      if (read(shore, east, north) < -3) return [[east, north, gone]];
    }
  return [];
}

/**
 * Gives every river its width. From where another one flows into it, it is no less important and no narrower than that. An
 * arm that leaves a river is a little narrower than the river is there.
 */
function withWidths(rivers) {
  const arms = armsAmong(rivers);
  const flows = flowsAmong(rivers);
  // One can lead to the next, so all of them take turns until nothing changes any more.
  const settle = (change) => {
    while (flows.filter(change).length);
  };
  settle(({ river, into }) => {
    const isLess = into.rank > river.rank;
    if (isLess) into.rank = river.rank;
    return isLess;
  });
  for (const { rank, line } of rivers)
    for (const point of line) point[2] = (2.5 - 0.27 * rank) * (0.35 + 0.65 * Math.sqrt(point[2]));

  const widen = () =>
    settle(({ river, into, point }) => {
      const wide = river.line.at(-1)[2];
      const narrow = into.line.slice(into.line.indexOf(point)).filter((other) => other[2] < wide);
      for (const other of narrow) other[2] = wide;
      return narrow.length > 0;
    });
  widen();
  for (const { arm, from } of arms) {
    const { next, share } = nearest(from.line, arm.line[0]);
    const [before, after] = [from.line[next - 1][2], from.line[next][2]];
    arm.rank = Math.max(arm.rank, from.rank);
    for (const point of arm.line) point[2] = ARM * (before + share * (after - before));
  }
  widen();
  return rivers;
}

/** The rivers that begin on the way of another one. Where a lake has cut one in two, both parts only have an end there. */
const armsAmong = (rivers) =>
  rivers.flatMap((arm) => {
    const [start] = arm.line;
    const from = rivers.find(
      ({ line }) =>
        line !== arm.line &&
        Math.min(distance(line[0], start), distance(line.at(-1), start)) > GAP &&
        nearest(line, start).far < GAP,
    );
    return from ? [{ arm, from }] : [];
  });

/** Which river flows into which other one, and at which point of that. The point becomes a part of its line. */
const flowsAmong = (rivers) =>
  rivers.flatMap((river) => {
    const [lng, lat] = river.line.at(-1);
    const [met] = rivers
      .filter((other) => other !== river)
      .map((into) => ({ into, ...nearest(into.line, [lng, lat]) }))
      // At its very end, there is nothing left of it.
      .filter(({ into, far, next, share }) => far < GAP && (next < into.line.length - 1 || share < 1))
      .toSorted((a, b) => a.far - b.far);
    if (!met) return [];
    const { into, next, share } = met;
    // The other river may only begin there.
    if (next === 1 && share === 0) return [{ river, into, point: into.line[0] }];
    const [before, after] = [into.line[next - 1][2], into.line[next][2]];
    const point = [lng, lat, before + share * (after - before)];
    into.line.splice(next, 0, point);
    return [{ river, into, point }];
  });
