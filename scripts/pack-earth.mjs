// Makes src/features/globe/earth, from which the globe is drawn: maps of a toy Earth, its rivers, and a list of the
// mountains, trees and everything else that stands on it. Everyone may use what it is made of, and public/licences.txt says
// whose work that is. Put these files in one folder:
//   ETOPO_2022_v1_60s_N90W180_surface.tif, heights and depths, from https://www.ncei.noaa.gov/products/etopo-global-relief-model
//   world.200408.3x21600x10800.jpg, the land seen from space, from https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/
//   ne_10m_land.geojson, ne_10m_minor_islands.geojson, ne_10m_lakes.geojson and ne_10m_rivers_lake_centerlines.geojson, from
//   https://github.com/nvkelso/natural-earth-vector
// and run:
//   node scripts/pack-earth.mjs <the folder>
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import sharp from "sharp";
import { CURATED_CITIES } from "../src/data/cities.ts";
import { checkCoast } from "./earth/check.mjs";
import { climateOf } from "./earth/climate.mjs";
import { CHAINS, makeCoast } from "./earth/coast.mjs";
import { clamp, halve, latitudeOf, rise, widthOf } from "./earth/grid.mjs";
import { harboursAmong } from "./earth/harbours.mjs";
import { readColours, readHeights, readLand } from "./earth/land.mjs";
import { readIslands, readLakes } from "./earth/outlines.mjs";
import { levelsOf, lightOn } from "./earth/relief.mjs";
import { readRivers } from "./earth/rivers.mjs";
import { placeScenery } from "./earth/scenery.mjs";

/**
 * There are two maps of the coasts. While the globe is small, its coasts are round and even narrow straits can be seen.
 * From close by they are true. See makeCoast for what these numbers mean.
 */
const COASTS = {
  far: {
    width: 4096,
    lakes: 6000,
    style: {
      gap: 25,
      round: 24,
      whole: 3000,
      merge: 22,
      tiny: 500,
      apart: 120,
      larger: 12,
      least: 30,
      straits: 1,
      puddle: 3500,
    },
  },
  close: {
    width: 8192,
    lakes: 5000,
    style: {
      gap: 18,
      round: 6,
      whole: 450,
      merge: 8,
      tiny: 220,
      apart: 135,
      larger: 8,
      least: 19,
      straits: 0.55,
      puddle: 900,
    },
  },
};
/** The larger one comes in squares of this many pixels, because some phones cannot open larger pictures. */
const TILE = 2048;

const folder = isMainThread ? process.argv[2] : workerData.folder;
if (!folder) throw new Error("Name the folder that holds the downloaded files.");
const { places } = JSON.parse(await readFile(new URL("../src/data/places.json", import.meta.url), "utf8"));

if (isMainThread) await pack();
else {
  const { width, lakes, style } = COASTS[workerData.coast];
  const outlines = { islands: readIslands(folder), lakes: readLakes(folder, lakes) };
  const shore = makeCoast({
    ...{ ...outlines, heights: await readHeights(folder), width, style },
    ...{ cities: CURATED_CITIES, towns: places.map(([, , , lat, lng]) => ({ lat, lng })) },
  });
  // The other one is too coarse for it.
  if (workerData.coast === "close") checkCoast(shore, outlines, 1000);
  parentPort.postMessage(shore, [shore.buffer]);
}

async function pack() {
  const target = fileURLToPath(new URL("../src/features/globe/earth/", import.meta.url));
  await mkdir(target, { recursive: true });
  // These two take the longest, so they are made at the same time.
  const coastOf = (coast) =>
    new Promise((resolve, reject) =>
      new Worker(new URL(import.meta.url), { workerData: { folder, coast } })
        .once("message", resolve)
        .once("error", reject),
    );
  const [far, close, heights, colours] = await Promise.all([
    ...[coastOf("far"), coastOf("close")],
    ...[readHeights(folder), readColours(folder)],
  ]);
  const climate = climateOf(colours, readLand(folder, heights));

  const save = async (name, pixels, { width, height = width / 2, channels = 1, quality }) => {
    const picture = sharp(pixels, { raw: { width, height, channels } });
    await picture.avif({ quality, chromaSubsampling: "4:4:4", effort: 5 }).toFile(`${target}${name}.avif`);
    return report(`${name}.avif`);
  };
  const report = async (name) => console.log(`${name}: ${Math.round((await stat(`${target}${name}`)).size / 1024)} KB`);

  const tiles = [];
  for (let top = 0; top < COASTS.close.width / 2; top += TILE)
    for (let left = 0; left < COASTS.close.width; left += TILE) tiles.push({ left, top });
  await Promise.all([
    save("coast", shadesOf(far, 120), { width: widthOf(far), quality: 80 }),
    save("ground", groundOf(heights, climate), { width: 2048, channels: 3, quality: 82 }),
    ...tiles.map(({ left, top }, i) => {
      const [width] = [widthOf(close)];
      const tile = new Float32Array(TILE * TILE);
      for (let y = 0; y < TILE; y++)
        tile.set(close.subarray((top + y) * width + left, (top + y) * width + left + TILE), y * TILE);
      return save(`coast-${i}`, shadesOf(tile, 40), { width: TILE, height: TILE, quality: 72 });
    }),
    // Every number says how much larger it is than the one before.
    writeFile(
      `${target}harbours.json`,
      JSON.stringify(harboursAmong(places, folder).map((id, i, all) => id - (all[i - 1] ?? 0))),
    ).then(() => report("harbours.json")),
    writeFile(`${target}rivers.json`, JSON.stringify(riversOn({ far, close }, heights))).then(() =>
      report("rivers.json"),
    ),
    writeFile(`${target}scenery.json`, JSON.stringify(placeScenery({ shore: far, heights, ...climate }))).then(() =>
      report("scenery.json"),
    ),
  ]);
}

/**
 * How far it is to the coast, as shades of grey: the middle one is the coast itself, and brighter ones are land. The shades
 * tell the most about the points close to it, and half of them are used up after about this many kilometres.
 */
function shadesOf(shore, half) {
  return Uint8Array.from(shore, (km) => {
    const far = clamp(km, -half / 0.3, half / 0.3);
    return Math.round(127.5 + (127.5 * 1.3 * far) / (Math.abs(far) + half));
  });
}

/**
 * The map of the ground has three layers, and src/features/globe/earth-shaders.ts turns their shades back into what they
 * mean. Red is how high the land lies, or how deep the sea is. Green, which such files store most exactly, is how much light
 * falls on the mountains. Blue is how green the land is, down to nothing where there is ice.
 */
function groundOf(heights, { green, ice }) {
  const [levels, light] = [halve(levelsOf(heights)), halve(lightOn(heights))];
  const width = widthOf(levels);
  const pixels = new Uint8Array(levels.length * 3);
  for (let i = 0; i < levels.length; i++) {
    const wet = clamp(green[i] / 1.05);
    const cold = ice[i] + 0.6 * clamp((Math.abs(latitudeOf(Math.floor(i / width), width)) - 55) / 25) - 0.15 * wet;
    pixels[3 * i] = Math.round(127.5 + 127.5 * Math.sign(levels[i]) * Math.sqrt(clamp(Math.abs(levels[i]) / 6500)));
    pixels[3 * i + 1] = Math.round(127.5 + 127.5 * light[i]);
    pixels[3 * i + 2] = Math.round(255 * (0.2 + 0.8 * wet) * (1 - rise(0.42, 0.82, cold)));
  }
  return pixels;
}

/**
 * For each point its longitude, its latitude and how wide the river is there, all in hundredths. Roads over the sea are as
 * wide everywhere, but have to follow the ground from the mainland down to the small islands.
 */
function riversOn({ far, close }, heights) {
  const inHundredths = (line) => line.flat().map((part) => Math.round(part * 100));
  const around = averagesOn(far);
  return {
    rivers: readRivers(folder, close, heights, { ranks: 5, shortest: 150 }).map(({ rank, line }) => [
      rank,
      ...inHundredths(line),
    ]),
    roads: CHAINS.map(({ from, line }) => [
      4,
      ...inHundredths([from, ...line].map((point) => [...point, 1.42, around(point)])),
    ]),
  };
}

/**
 * How far it is to the coast on average around a place, the way the globe finds it out from the map: see `aroundAt` there. It
 * also looks at the place that lies behind it in the picture, a little further north.
 */
function averagesOn(shore) {
  const shades = [1, 2, 3].reduce(halve, Float32Array.from(shadesOf(shore, 120)));
  const width = widthOf(shades);
  return ([lng, lat]) => {
    const [x, y] = [((lng + 180) / 360) * width - 0.5, ((89.93 - lat) / 360) * width - 0.5];
    const [right, below] = [x % 1, y % 1];
    const rowOf = (row) => {
      const at = row * width + Math.floor(x);
      return shades[at] * (1 - right) + shades[at + 1] * right;
    };
    const shade = rowOf(Math.floor(y)) * (1 - below) + rowOf(Math.floor(y) + 1) * below;
    const share = (shade / 127.5 - 1) / 1.3;
    return (share * 120) / (1 - Math.abs(share));
  };
}
