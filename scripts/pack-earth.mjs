// Makes src/features/globe/earth, from which the globe is drawn: a map of a toy Earth with round coasts, and a list of the
// mountains, trees and everything else that stands on it. Everyone may use what it is made of, and public/licences.txt says
// whose work that is. Put these files in one folder:
//   ETOPO_2022_v1_60s_N90W180_surface.tif, heights and depths, from https://www.ncei.noaa.gov/products/etopo-global-relief-model
//   world.200408.3x21600x10800.jpg, the land seen from space, from https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/
//   ne_10m_land.geojson, ne_10m_minor_islands.geojson and ne_10m_lakes.geojson, from https://github.com/nvkelso/natural-earth-vector
// and run:
//   node scripts/pack-earth.mjs <the folder>
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { CURATED_CITIES } from "../src/data/cities.ts";
import { climateOf } from "./earth/climate.mjs";
import { roundCoast } from "./earth/coast.mjs";
import { blur, clamp, latitudeOf, readTwiceAsFine, rise, widthOf } from "./earth/grid.mjs";
import { readColours, readHeights, readLand } from "./earth/land.mjs";
import { placeScenery } from "./earth/scenery.mjs";

const [folder] = process.argv.slice(2);
if (!folder) throw new Error("Name the folder that holds the downloaded files.");
const target = fileURLToPath(new URL("../src/features/globe/earth/", import.meta.url));
await mkdir(target, { recursive: true });

const [heights, colours, places] = await Promise.all([readHeights(folder), readColours(folder), readPlaces()]);
const land = readLand(folder, heights);
const shore = roundCoast({ land, cities: CURATED_CITIES, towns: places });
const { green, ice } = climateOf(colours, land);

// How high the land lies around each point, and how much it goes up and down there, both in metres.
const ground = heights.map((height) => Math.max(height, 0));
const high = blur(ground, 38);
const squares = blur(
  ground.map((height) => height * height),
  38,
);
const rough = high.map((mean, i) => Math.sqrt(Math.max(squares[i] - mean * mean, 0)));

await Promise.all([packMap(), packScenery()]);

async function readPlaces() {
  const { places } = JSON.parse(await readFile(new URL("../src/data/places.json", import.meta.url), "utf8"));
  return places.map(([, , , lat, lng]) => ({ lat, lng }));
}

/**
 * The map has three layers, and src/features/globe/earth-shaders.ts turns their shades back into what they mean. Red is
 * how rocky the ground is. Green, which such files store most exactly, is how far it is to the coast, with more shades for
 * the points close to it. Blue is how green the land is, down to nothing where there is ice.
 */
async function packMap() {
  const width = widthOf(shore);
  const rocky = blur(
    rough.map((steep, i) => {
      const isFarNorth = Math.abs(latitudeOf(Math.floor(i / width), width)) > 57;
      return clamp(Math.min(steep / 420, high[i] / (isFarNorth ? 1400 : 1900)));
    }),
    60,
  );
  const pixels = new Uint8Array(shore.length * 3);
  for (let i = 0; i < shore.length; i++) {
    const row = Math.floor(i / width);
    const x = i - row * width;
    const far = clamp(shore[i], -400, 400);
    const wet = clamp(readTwiceAsFine(green, x, row) / 1.05);
    const cold = readTwiceAsFine(ice, x, row) + 0.6 * clamp((Math.abs(latitudeOf(row, width)) - 55) / 25) - 0.15 * wet;
    pixels[3 * i] = Math.round(255 * rocky[i]);
    pixels[3 * i + 1] = Math.round(127.5 + (127.5 * 1.3 * far) / (Math.abs(far) + 120));
    pixels[3 * i + 2] = Math.round(255 * (0.2 + 0.8 * wet) * (1 - rise(0.42, 0.82, cold)));
  }
  const file = `${target}toy-${width}.avif`;
  await sharp(pixels, { raw: { width, height: width / 2, channels: 3 } })
    .avif({ quality: 90, chromaSubsampling: "4:4:4", effort: 4 })
    .toFile(file);
  await report(file);
}

async function packScenery() {
  const list = placeScenery({ shore, green, ice, rough, high });
  const file = `${target}scenery.json`;
  await writeFile(file, JSON.stringify(list));
  for (const [kind, numbers] of Object.entries(list)) console.log(`${kind}: ${numbers.length / 4}`);
  await report(file);
}

async function report(file) {
  console.log(`${file.split("/").pop()}: ${Math.round((await stat(file)).size / 1024)} KB`);
}
