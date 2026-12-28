// Makes src/features/globe/land.json from Natural Earth's 1:50m data, which is in the public domain. Download
// ne_50m_land.geojson and ne_50m_lakes.geojson from https://github.com/nvkelso/natural-earth-vector, then run:
//   node scripts/pack-land.mjs <the folder with both files>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const EARTH_RADIUS_KM = 6371;
const SMALLEST_LAKE_KM2 = 5000;

const [folder] = process.argv.slice(2);
if (!folder) throw new Error("Name the folder that holds the two downloaded files.");

const read = (name) => JSON.parse(readFileSync(join(folder, `${name}.geojson`), "utf8")).features;
const polygonsOf = ({ geometry }) => (geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates);

function areaKm2([outer]) {
  const rad = Math.PI / 180;
  let sum = 0;
  for (let i = 1; i < outer.length; i++) {
    const [[x0, y0], [x1, y1]] = [outer[i - 1], outer[i]];
    sum += (x1 - x0) * rad * (2 + Math.sin(y0 * rad) + Math.sin(y1 * rad));
  }
  return Math.abs((sum * EARTH_RADIUS_KM ** 2) / 2);
}

/** Hundredths of a degree, about a kilometre, each point as the step from the one before: lng, lat, lng, lat… */
function pack(ring) {
  const steps = [];
  let last = [0, 0];
  for (const point of ring) {
    const next = point.map((degrees) => Math.round(degrees * 100));
    if (steps.length > 0 && next[0] === last[0] && next[1] === last[1]) continue;
    steps.push(next[0] - last[0], next[1] - last[1]);
    last = next;
  }
  return steps;
}

const MIN_NUMBERS = 8; // Three corners and the first one again. Anything less has shrunk to a line.
const packAll = (polygons) =>
  polygons.map((rings) => rings.map(pack).filter((ring) => ring.length >= MIN_NUMBERS)).filter((rings) => rings.length);

const land = packAll(read("ne_50m_land").flatMap(polygonsOf));
const lakes = packAll(
  read("ne_50m_lakes")
    .filter(({ properties }) => properties.featurecla === "Lake")
    .flatMap(polygonsOf)
    .filter((polygon) => areaKm2(polygon) >= SMALLEST_LAKE_KM2),
);

writeFileSync(new URL("../src/features/globe/land.json", import.meta.url), `${JSON.stringify({ land, lakes })}\n`);
console.log(`Packed ${land.length} pieces of land and ${lakes.length} lakes.`);
