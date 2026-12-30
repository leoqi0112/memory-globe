// Makes the maps in src/features/globe/earth, from which the globe is drawn. Everyone may use what they are made of, and
// public/licences.txt says whose work it is. Put these files in one folder:
//   ETOPO_2022_v1_60s_N90W180_surface.tif, heights and depths, from https://www.ncei.noaa.gov/products/etopo-global-relief-model
//   world.200408.3x21600x10800.jpg, the land seen from space, from https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/
//   ne_10m_land.geojson, ne_10m_minor_islands.geojson and ne_10m_lakes.geojson, from https://github.com/nvkelso/natural-earth-vector
// and run:
//   node scripts/pack-earth.mjs <the folder>
import { readFileSync } from "node:fs";
import { mkdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

/** The finest map is this wide, and half as high. Each row is a parallel, from north to south, and starts at 180° west. */
const WIDTH = 8192;
const HEIGHT = WIDTH / 2;
const METRES_AROUND = 40_075_017;
const SMALLEST_LAKE_KM2 = 400;
/** The row of 60° south. */
const ANTARCTICA = Math.round((150 / 180) * HEIGHT);

// How numbers become shades of grey, from 0 to 255. src/features/globe/earth-shaders.ts turns them back.
/** Slopes up to this one, rising by so many metres per metre, with more shades for the gentle ones. */
const STEEPEST = 0.2;
/** Heights and depths up to these, in metres, also with more shades for the small ones. */
const HIGHEST = 9000;
const DEEPEST = 11_000;
/** The distance from the coast, up to so many thousandths of the way around the Earth. */
const FURTHEST = 0.5;

const [folder] = process.argv.slice(2);
if (!folder) throw new Error("Name the folder that holds the downloaded files.");
const target = fileURLToPath(new URL("../src/features/globe/earth/", import.meta.url));
await mkdir(target, { recursive: true });

const rad = Math.PI / 180;
const latitudeOf = (row) => 90 - ((row + 0.5) * 180) / HEIGHT;
/** How much shorter the parallel of each row is than the equator. */
const shrink = Float32Array.from({ length: HEIGHT }, (_, row) => Math.cos(latitudeOf(row) * rad));

const toX = (lng) => ((lng + 180) / 360) * WIDTH;
const toY = (lat) => ((90 - lat) / 180) * HEIGHT;
/** From -1 to 1 becomes 0 to 255. */
const toGrey = (value) => Math.round(127.5 + 127.5 * Math.sign(value) * Math.sqrt(Math.min(Math.abs(value), 1)));

const heights = await readHeights();
const { isLand, coast, surface, depths } = drawLand();
await Promise.all([packRelief(), packHeights(), packColours()]);

// ---- Heights

async function readHeights() {
  const data = await sharp(join(folder, "ETOPO_2022_v1_60s_N90W180_surface.tif"), { limitInputPixels: false })
    .resize(WIDTH, HEIGHT, { fit: "fill", kernel: "linear" })
    // Or else sharp makes three colours of it.
    .toColourspace("b-w")
    .raw({ depth: "float" })
    .toBuffer();
  const metres = new Float32Array(data.buffer, data.byteOffset, data.length / 4);
  if (metres.length !== WIDTH * HEIGHT) throw new Error("The heights are not what they should be.");
  return metres;
}

/** The same map without details that are smaller than so many pixels of the equator, everywhere on the globe. */
function blur(map, reach) {
  const across = new Float32Array(map.length);
  for (let row = 0; row < HEIGHT; row++) {
    // Towards the poles, as many metres are more and more pixels.
    const radius = Math.min(Math.round(reach / shrink[row]), WIDTH / 4);
    const start = row * WIDTH;
    const at = (x) => map[start + ((x + WIDTH) % WIDTH)];
    let sum = 0;
    for (let x = -radius; x <= radius; x++) sum += at(x);
    for (let x = 0; x < WIDTH; x++) {
      across[start + x] = sum / (2 * radius + 1);
      sum += at(x + radius + 1) - at(x - radius);
    }
  }
  const radius = Math.round(reach);
  if (radius === 0) return across;
  const both = new Float32Array(map.length);
  const sums = new Float64Array(WIDTH);
  const rowAt = (row) => Math.min(Math.max(row, 0), HEIGHT - 1) * WIDTH;
  for (let row = -radius; row <= radius; row++) for (let x = 0; x < WIDTH; x++) sums[x] += across[rowAt(row) + x];
  for (let row = 0; row < HEIGHT; row++)
    for (let x = 0; x < WIDTH; x++) {
      both[row * WIDTH + x] = sums[x] / (2 * radius + 1);
      sums[x] += across[rowAt(row + radius + 1) + x] - across[rowAt(row - radius) + x];
    }
  return both;
}

/**
 * How high the land and the lakes lie, and how deep the water is. The depths are carried on below the land, or else the
 * water at a steep coast would be as deep as a mixture of the mountain and the sea.
 */
async function packHeights() {
  const [width, height] = [WIDTH / 2, HEIGHT / 2];
  const pixels = new Uint8Array(width * height * 3);
  const water = new Float32Array(width * height * 4);
  for (let row = 0; row < height; row++)
    for (let x = 0; x < width; x++) {
      const at = row * width + x;
      let rise = 0;
      for (const pixel of fourPixels(row, x)) {
        rise += Math.sqrt(surface[pixel] / HIGHEST) / 4;
        if (isLand[pixel]) continue;
        water[at * 4] += Math.sqrt(depths[pixel] / DEEPEST) / 4;
        water[at * 4 + 3] += 1 / 4;
      }
      pixels[at * 3] = Math.round(255 * Math.min(rise, 1));
    }
  const full = spread(water, width, height);
  for (let at = 0; at < width * height; at++)
    pixels.fill(Math.round(255 * Math.min(full[at * 4], 1)), at * 3 + 1, at * 3 + 3);
  await save("heights", 2048, sharp(pixels, { raw: { width, height, channels: 3 } }), 84);
}

/** The pixels of the finest map that make up one of a map half as wide. */
function fourPixels(row, x) {
  const first = 2 * row * WIDTH + 2 * x;
  return [first, first + 1, first + WIDTH, first + WIDTH + 1];
}

// ---- Slopes, and the distance from the coast

async function packRelief() {
  // Near the poles a pixel is only a few metres wide, and every little bump would look like a cliff.
  const smooth = blur(heights, 0.45);
  const pixels = new Uint8Array(WIDTH * HEIGHT * 3);
  const step = METRES_AROUND / WIDTH;
  for (let row = 0; row < HEIGHT; row++) {
    const [above, start, below] = [Math.max(row - 1, 0), row, Math.min(row + 1, HEIGHT - 1)].map((at) => at * WIDTH);
    for (let x = 0; x < WIDTH; x++) {
      const [west, east] = [start + ((x + WIDTH - 1) % WIDTH), start + ((x + 1) % WIDTH)];
      const eastwards = (smooth[east] - smooth[west]) / (2 * step * Math.max(shrink[row], 0.02));
      const northwards = (smooth[above + x] - smooth[below + x]) / (2 * step);
      pixels[(start + x) * 3] = toGrey(eastwards / STEEPEST);
      pixels[(start + x) * 3 + 2] = toGrey(northwards / STEEPEST);
      const distance = isLand[start + x] ? coast[start + x] : -coast[start + x];
      // In green, which such files store most exactly.
      pixels[(start + x) * 3 + 1] = Math.round(127.5 + 127.5 * distance);
    }
  }
  const relief = () => sharp(pixels, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } });
  await save("relief", 4096, relief(), 60);
  await save("relief", 8192, relief(), 56);
}

/**
 * Which pixels are land, how far each one is from the coast, where 1 is as far as FURTHEST or further, how high its
 * land or the surface of its lake lies, and how deep its water is.
 */
function drawLand() {
  const read = (name) =>
    JSON.parse(readFileSync(join(folder, `${name}.geojson`), "utf8")).features.flatMap(({ geometry }) =>
      geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates,
    );
  const pieces = [...read("ne_10m_land"), ...read("ne_10m_minor_islands")];
  const lakes = read("ne_10m_lakes").filter(([outline]) => areaKm2(outline) >= SMALLEST_LAKE_KM2);

  const isLand = new Uint8Array(WIDTH * HEIGHT);
  for (const rings of pieces) for (const at of inside(rings)) isLand[at] = 1;
  // The outlines leave out the ice that floats on the sea around Antarctica.
  for (let at = ANTARCTICA * WIDTH; at < isLand.length; at++) if (heights[at] > 5) isLand[at] = 1;
  const coast = new Float32Array(WIDTH * HEIGHT).fill(1);
  for (const rings of [...pieces, ...lakes]) for (const ring of rings) measure(ring, coast);

  const surface = heights.map((height, at) => (isLand[at] ? Math.max(height, 0) : 0));
  const depths = heights.map((height) => Math.max(-height, 0));
  for (const rings of lakes) {
    const pixels = inside(rings);
    if (pixels.length === 0) continue;
    // Most lakes are as flat in the data as they look. Of a few, the bottom is known.
    const sorted = pixels.map((at) => heights[at]).sort((a, b) => a - b);
    const level = sorted[Math.floor(sorted.length * 0.85)];
    for (const at of pixels) {
      isLand[at] = 0;
      surface[at] = Math.max(level, 0);
      depths[at] = Math.max(level - heights[at], 90 + 350 * coast[at]);
    }
  }
  measureAntarctica(isLand, coast);
  return { isLand, coast, surface, depths };
}

function areaKm2(ring) {
  let sum = 0;
  for (let i = 1; i < ring.length; i++) {
    const [[x0, y0], [x1, y1]] = [ring[i - 1], ring[i]];
    sum += (x1 - x0) * rad * (2 + Math.sin(y0 * rad) + Math.sin(y1 * rad));
  }
  return Math.abs((sum * 6371 ** 2) / 2);
}

/** Every pixel whose middle lies inside the outline and outside its holes. */
function inside(rings) {
  const crossings = new Map();
  for (const ring of rings)
    for (let i = 1; i < ring.length; i++) {
      const [x0, y0, x1, y1] = [toX(ring[i - 1][0]), toY(ring[i - 1][1]), toX(ring[i][0]), toY(ring[i][1])];
      const [low, high] = [Math.min(y0, y1), Math.max(y0, y1)];
      for (let row = Math.max(Math.ceil(low - 0.5), 0); row + 0.5 < high && row < HEIGHT; row++) {
        const x = x0 + ((row + 0.5 - y0) / (y1 - y0)) * (x1 - x0);
        const found = crossings.get(row);
        if (found) found.push(x);
        else crossings.set(row, [x]);
      }
    }
  const pixels = [];
  for (const [row, found] of crossings) {
    found.sort((a, b) => a - b);
    for (let i = 0; i + 1 < found.length; i += 2)
      for (let x = Math.max(Math.ceil(found[i] - 0.5), 0); x + 0.5 < found[i + 1] && x < WIDTH; x++)
        pixels.push(row * WIDTH + x);
  }
  return pixels;
}

/** Notes for every pixel near an outline how far it is, if no other one is closer. */
function measure(ring, map) {
  const reach = (FURTHEST / 1000) * WIDTH;
  for (let i = 1; i < ring.length; i++) {
    const [a, b] = [ring[i - 1], ring[i]];
    // Not where the outlines were only cut, along the date line and around the South Pole.
    if ((Math.abs(a[0]) > 179.99 && Math.abs(b[0]) > 179.99) || (a[1] < -85 && b[1] < -85)) continue;
    const [x0, y0, x1, y1] = [toX(a[0]), toY(a[1]), toX(b[0]), toY(b[1])];
    const first = Math.max(Math.floor(Math.min(y0, y1) - reach), 0);
    const last = Math.min(Math.ceil(Math.max(y0, y1) + reach), HEIGHT - 1);
    for (let row = first; row <= last; row++) {
      const narrow = Math.max(shrink[row], 0.05);
      const [dx, dy] = [(x1 - x0) * narrow, y1 - y0];
      const length = dx * dx + dy * dy;
      const [from, to] = [Math.min(x0, x1) - reach / narrow, Math.max(x0, x1) + reach / narrow];
      for (let x = Math.floor(from); x <= to; x++) {
        const [px, py] = [(x + 0.5 - x0) * narrow, row + 0.5 - y0];
        const along = length > 0 ? Math.min(Math.max((px * dx + py * dy) / length, 0), 1) : 0;
        const distance = Math.hypot(px - along * dx, py - along * dy) / reach;
        const at = row * WIDTH + ((x + WIDTH) % WIDTH);
        if (distance < map[at]) map[at] = distance;
      }
    }
  }
}

/** The edge of the floating ice comes from the heights, so its distance has to be counted in pixels. */
function measureAntarctica(isLand, map) {
  map.fill(1, ANTARCTICA * WIDTH);
  const reach = Math.ceil((FURTHEST / 1000) * WIDTH);
  for (let row = ANTARCTICA; row < HEIGHT - 1; row++) {
    const narrow = Math.max(shrink[row], 0.05);
    const wide = Math.min(Math.ceil(reach / narrow), 40);
    for (let x = 0; x < WIDTH; x++) {
      const at = row * WIDTH + x;
      const around = [at - WIDTH, at + WIDTH, row * WIDTH + ((x + 1) % WIDTH), row * WIDTH + ((x + WIDTH - 1) % WIDTH)];
      if (around.every((other) => isLand[other] === isLand[at])) continue;
      for (let dy = Math.max(-reach, ANTARCTICA - row); dy <= reach && row + dy < HEIGHT; dy++)
        for (let dx = -wide; dx <= wide; dx++) {
          const other = (row + dy) * WIDTH + ((x + dx + WIDTH) % WIDTH);
          if (isLand[other] !== isLand[at])
            map[other] = Math.min(map[other], (Math.hypot(dx * narrow, dy) - 0.5) / reach);
        }
    }
  }
}

// ---- Colours

/** The land as it looks from space, and the same colours carried on across the sea, so that no water shows at the coast. */
async function packColours() {
  const [width, height] = [WIDTH / 2, HEIGHT / 2];
  const data = await sharp(join(folder, "world.200408.3x21600x10800.jpg"), { limitInputPixels: false })
    .resize(width, height, { fit: "fill", kernel: "linear" })
    .raw()
    .toBuffer();
  const relief = shadeValleys();
  // Red, green, blue and how much each pixel counts. Those on a coast are partly water, and the last column is grey.
  const light = new Float32Array(width * height * 4);
  for (let row = 0; row < height; row++)
    for (let x = 0; x < width; x++) {
      const at = row * width + x;
      const four = fourPixels(row, x);
      const inland = Math.min(...four.map((pixel) => (isLand[pixel] ? coast[pixel] : -1)));
      const weight = x > width - 4 || row < 3 || inland < 0 ? 0 : inland > 0.3 ? 1 : 0.01;
      const shade = relief[four[0]];
      for (let part = 0; part < 3; part++) light[at * 4 + part] = weight * shade * (data[at * 3 + part] / 255) ** 2.2;
      light[at * 4 + 3] = weight;
    }
  const full = spread(light, width, height);
  const pixels = new Uint8Array(width * height * 3);
  for (let at = 0; at < width * height; at++)
    for (let part = 0; part < 3; part++)
      pixels[at * 3 + part] = Math.round(255 * Math.min(full[at * 4 + part], 1) ** (1 / 2.2));
  await save("land", width, sharp(pixels, { raw: { width, height, channels: 3 } }), 60);
}

/** Ridges get a little more light than their surroundings, and valleys a little less. */
function shadeValleys() {
  const ground = heights.map((height) => Math.max(height, 0));
  const [near, far] = [blur(ground, WIDTH / 4096), blur(ground, WIDTH / 1024)];
  return ground.map(
    (height, i) => 1 + 0.3 * Math.tanh((height - near[i]) / 350) + 0.25 * Math.tanh((height - far[i]) / 900),
  );
}

/** Fills the pixels that do not count with the colours around them: from the same picture at half the size, and so on. */
function spread(light, width, height) {
  if (width > 4) {
    const [w, h] = [width / 2, height / 2];
    const half = new Float32Array(w * h * 4);
    for (let i = 0; i < light.length; i += 4) {
      const [x, row] = [(i / 4) % width, Math.floor(i / 4 / width)];
      const to = ((row >> 1) * w + (x >> 1)) * 4;
      for (let part = 0; part < 4; part++) half[to + part] += light[i + part] / 4;
    }
    const wider = spread(half, w, h);
    for (let row = 0; row < height; row++)
      for (let x = 0; x < width; x++) {
        const i = (row * width + x) * 4;
        const missing = 1 - Math.min(light[i + 3] * 50, 1);
        if (missing === 0) continue;
        // Between the middles of the four larger pixels around this one.
        const [left, top] = [(x - 0.5) / 2, (row - 0.5) / 2];
        const [x0, y0] = [Math.floor(left), Math.max(Math.floor(top), 0)];
        const [fx, fy] = [left - x0, Math.max(top - y0, 0)];
        const y1 = Math.min(y0 + 1, h - 1);
        const [a, b, c, d] = [
          y0 * w + ((x0 + w) % w),
          y0 * w + ((x0 + 1) % w),
          y1 * w + ((x0 + w) % w),
          y1 * w + ((x0 + 1) % w),
        ];
        for (let part = 0; part < 4; part++) {
          const upper = wider[a * 4 + part] * (1 - fx) + wider[b * 4 + part] * fx;
          const lower = wider[c * 4 + part] * (1 - fx) + wider[d * 4 + part] * fx;
          light[i + part] += missing * 0.02 * (upper * (1 - fy) + lower * fy);
        }
      }
  }
  // From here on, every pixel counts as much as any other.
  for (let i = 0; i < light.length; i += 4) {
    const weight = light[i + 3] || 1;
    for (let part = 0; part < 4; part++) light[i + part] /= weight;
  }
  return light;
}

async function save(name, width, image, quality) {
  const file = join(target, `${name}-${width}.avif`);
  await image
    .resize(width, width / 2, { fit: "fill", kernel: "linear" })
    .avif({ quality, chromaSubsampling: "4:4:4", effort: 4 })
    .toFile(file);
  console.log(`${file.split("/").pop()}: ${Math.round((await stat(file)).size / 1024)} KB`);
}
