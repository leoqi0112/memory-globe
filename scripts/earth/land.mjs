// Reads where there is land, how high it lies and what colour it has. All of this is still the real Earth.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { rad } from "./grid.mjs";

/** The map of the land is this wide, and the others half as wide. */
const WIDTH = 8192;
const HEIGHT = WIDTH / 2;
/** Only the great lakes, in square kilometres. */
const SMALLEST_LAKE = 6000;

/** The heights and the depths, in metres. */
export async function readHeights(folder) {
  const data = await sharp(join(folder, "ETOPO_2022_v1_60s_N90W180_surface.tif"), { limitInputPixels: false })
    .resize(WIDTH / 2, HEIGHT / 2, { fit: "fill", kernel: "linear" })
    // Or else sharp makes three colours of it.
    .toColourspace("b-w")
    .raw({ depth: "float" })
    .toBuffer();
  const metres = new Float32Array(data.buffer, data.byteOffset, data.length / 4);
  if (metres.length !== (WIDTH / 2) * (HEIGHT / 2)) throw new Error("The heights are not what they should be.");
  return metres;
}

/** The land as it looks from space in August: red, green and blue for each pixel of a map a quarter as wide. */
export const readColours = (folder) =>
  sharp(join(folder, "world.200408.3x21600x10800.jpg"), { limitInputPixels: false })
    .resize(WIDTH / 4, HEIGHT / 4, { fit: "fill", kernel: "linear" })
    .raw()
    .toBuffer();

/** 1 for every pixel that is land, and 0 for the sea and the great lakes. */
export function readLand(folder, heights) {
  const shapes = (name) =>
    JSON.parse(readFileSync(join(folder, `${name}.geojson`), "utf8")).features.flatMap(({ geometry }) =>
      geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates,
    );
  const land = new Uint8Array(WIDTH * HEIGHT);
  for (const rings of [...shapes("ne_10m_land"), ...shapes("ne_10m_minor_islands")]) fill(land, rings, 1);
  for (const rings of shapes("ne_10m_lakes")) if (areaOf(rings[0]) > SMALLEST_LAKE) fill(land, rings, 0);
  // The outlines leave out the ice that floats on the sea around Antarctica.
  for (let row = Math.round((150 / 180) * HEIGHT); row < HEIGHT; row++)
    for (let x = 0; x < WIDTH; x++) if (heights[(row >> 1) * (WIDTH / 2) + (x >> 1)] > 5) land[row * WIDTH + x] = 1;
  return land;
}

/** Writes this into every pixel whose middle lies inside the outline and outside its holes. */
function fill(map, rings, value) {
  const at = ([lng, lat]) => [((lng + 180) / 360) * WIDTH, ((90 - lat) / 180) * HEIGHT];
  const crossings = new Map();
  for (const ring of rings)
    for (let i = 1; i < ring.length; i++) {
      const [[x0, y0], [x1, y1]] = [at(ring[i - 1]), at(ring[i])];
      const [low, high] = [Math.min(y0, y1), Math.max(y0, y1)];
      for (let row = Math.max(Math.ceil(low - 0.5), 0); row + 0.5 < high && row < HEIGHT; row++) {
        const x = x0 + ((row + 0.5 - y0) / (y1 - y0)) * (x1 - x0);
        const found = crossings.get(row);
        if (found) found.push(x);
        else crossings.set(row, [x]);
      }
    }
  for (const [row, found] of crossings) {
    found.sort((a, b) => a - b);
    for (let i = 0; i + 1 < found.length; i += 2)
      for (let x = Math.max(Math.ceil(found[i] - 0.5), 0); x + 0.5 < found[i + 1] && x < WIDTH; x++)
        map[row * WIDTH + x] = value;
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
