// Holds our coasts against the true ones. Straits and thin islands are lines that someone has set by hand, and one of them
// in the wrong place cuts an island in two without anybody noticing.
import { distancesTo, kmPerPixel, latitudeOf, pieceAround, shrinkOf, widthOf } from "./grid.mjs";
import { fill } from "./outlines.mjs";

/** Up to here it is only the coast that is a little rounder than the true one, in kilometres. */
const ROUNDER = 8;
/** No strait, however much wider than the true one, may reach this far into the land, in kilometres. */
const DEEPEST = 45;

/** Stops if an island of at least this many square kilometres is in pieces or hangs together with another one. */
export function checkCoast(shore, { islands, lakes }, smallest) {
  const width = widthOf(shore);
  // Further north and south, ice hides the coasts.
  const large = islands.filter(({ km2, lat }) => km2 >= smallest && lat > -60 && lat < 80);
  const owner = new Int32Array(shore.length).fill(-1);
  for (const [id, { rings }] of large.entries()) fill(rings, width, (at) => (owner[at] = id));
  for (const { rings } of lakes) fill(rings, width, (at) => (owner[at] = -1));
  const inland = distancesTo((at) => owner[at] < 0, width, DEEPEST + 1);

  // How much of the inside of each island lies in which of our pieces of land.
  const parts = large.map(() => new Map());
  const seen = new Uint8Array(shore.length);
  for (let start = 0; start < shore.length; start++) {
    if (seen[start]) continue;
    const isLand = shore[start] > 0;
    const { pixels } = pieceAround(start, seen, (at) => shore[at] > 0 === isLand);
    if (!isLand) continue;
    for (const at of pixels) {
      const id = owner[at];
      if (id < 0 || inland[at] < Math.min(ROUNDER, Math.sqrt(large[id].km2) / 8)) continue;
      const km2 = kmPerPixel(width) ** 2 * shrinkOf(Math.floor(at / width), width);
      parts[id].set(start, (parts[id].get(start) ?? 0) + km2);
    }
  }

  const flaws = [];
  const owners = new Map();
  for (const [id, found] of parts.entries()) {
    const { km2, lng, lat } = large[id];
    const name = `the island of ${Math.round(km2)} km² at ${lat.toFixed(1)}, ${lng.toFixed(1)}`;
    // A smaller piece is only an island close by, whose place is not quite exact.
    const pieces = [...found].filter(([, part]) => part > Math.min(0.05 * km2, 500)).map(([start]) => start);
    if (pieces.length > 1) flaws.push(`${name} is in pieces`);
    for (const piece of pieces) {
      if (owners.has(piece)) flaws.push(`${name} hangs together with ${owners.get(piece)}`);
      else owners.set(piece, name);
    }
  }
  const wet = shore.findIndex((km, at) => km < 0 && inland[at] > DEEPEST);
  if (wet >= 0) {
    const lng = (((wet % width) + 0.5) / width) * 360 - 180;
    flaws.push(`there is water at ${latitudeOf(Math.floor(wet / width), width).toFixed(1)}, ${lng.toFixed(1)}`);
  }
  if (flaws.length) throw new Error(`These coasts are wrong: ${flaws.join("; ")}.`);
}
