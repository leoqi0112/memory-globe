// Which places lie at the water: the sea, a lake or a river.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { rad } from "./grid.mjs";
import { readIslands, readLakes } from "./outlines.mjs";

/** So many kilometres from the middle of a city its water can be. */
const REACH = { sea: 12, lake: 8, river: 7 };
/** The smallest lakes that count, in square kilometres, and the last rank of rivers that does. */
const LAKES = 40;
const RIVERS = 7;
/**
 * Places at a small lake or river that these maps leave out, but no traveller would: Zurich, Lucerne, Interlaken, Hallstatt,
 * Prague, Florence, Como, Bled, Annecy, Salzburg, Bern, Heidelberg, Lugano, Bellagio, Bruges, Udaipur, Pokhara, Dali, Guilin,
 * Flores, Mostar, Kazan, Seville, Verona, Oxford, Bath and Austin.
 */
const KNOWN = [
  ...[
    72, 4191, 68103, 131633, 1085, 2044, 1308, 202852, 50189, 34713, 70, 2966, 7024, 244095, 12994, 200340, 6640,
    855228,
  ],
  ...[189633, 679383, 93347, 900, 8717, 2028, 34217, 22889, 16559],
];
/** Points are looked up by the square they are in, of so many degrees. */
const SQUARE = 0.25;
const KM_PER_DEGREE = 111.3;

/** The Wikidata numbers of all places that lie at the water, in order. */
export function harboursAmong(places, folder) {
  const squares = new Map();
  const squareOf = (lng, lat) => `${Math.floor(lng / SQUARE)} ${Math.floor(lat / SQUARE)}`;
  const add = (line, reach) => {
    line.forEach(([lng, lat], i) => {
      // Between two points that are far apart there are some more.
      const [toLng, toLat] = line[i + 1] ?? [lng, lat];
      const steps = Math.max(Math.ceil(Math.hypot(toLng - lng, toLat - lat) / 0.04), 1);
      for (let step = 0; step < steps; step++) {
        const point = [lng + ((toLng - lng) * step) / steps, lat + ((toLat - lat) * step) / steps, reach];
        const name = squareOf(...point);
        const others = squares.get(name);
        if (others) others.push(point);
        else squares.set(name, [point]);
      }
    });
  };
  for (const { rings } of readIslands(folder)) for (const ring of rings) add(ring, REACH.sea);
  for (const { rings } of readLakes(folder, LAKES)) for (const ring of rings) add(ring, REACH.lake);
  const { features } = JSON.parse(readFileSync(join(folder, "ne_10m_rivers_lake_centerlines.geojson"), "utf8"));
  for (const { geometry, properties } of features) {
    if (!geometry || properties.scalerank > RIVERS) continue;
    const lines = geometry.type === "LineString" ? [geometry.coordinates] : geometry.coordinates;
    for (const line of lines) add(line, REACH.river);
  }
  const known = new Set(KNOWN);
  const isAtWater = ([id, , , lat, lng]) => {
    if (known.has(id)) return true;
    const narrow = Math.cos(lat * rad);
    const wide = Math.ceil(0.12 / narrow / SQUARE);
    for (let down = -1; down <= 1; down++)
      for (let across = -wide; across <= wide; across++)
        for (const [east, north, reach] of squares.get(squareOf(lng + across * SQUARE, lat + down * SQUARE)) ?? [])
          if (KM_PER_DEGREE * Math.hypot((east - lng) * narrow, north - lat) < reach) return true;
    return false;
  };
  return places
    .filter(isAtWater)
    .map(([id]) => id)
    .toSorted((a, b) => a - b);
}
