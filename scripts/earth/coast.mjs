// The coasts of a toy: round, without whatever is too small, and with land near every place that the search can find.
import {
  blur,
  clamp,
  distancesFromLine,
  distancesTo,
  halve,
  kmPerPixel,
  latitudeOf,
  pieceAround,
  read,
  rise,
  shrinkOf,
  widthOf,
} from "./grid.mjs";

/** Smaller islands than this are left out, and others up to that size are made larger, in square kilometres. */
const SMALLEST = 700;
const SMALL = 30_000;
/** By so many kilometres, so that they are still there once everything has been rounded. */
const LARGER_BY = 24;
/** A smaller sea or lake than this is only a puddle. */
const PUDDLE = 3500;

/** Water that has to stay open, although rounding would close it: how wide in kilometres, and along which line. */
const STRAITS = [
  {
    name: "Dover",
    width: 30,
    line: [
      [0.6, 50.35],
      [1.6, 51.05],
      [2.6, 51.9],
    ],
  },
  {
    name: "Gibraltar",
    width: 26,
    line: [
      [-7.2, 35.9],
      [-5.6, 35.95],
      [-4.6, 36],
    ],
  },
  {
    ...{ name: "Dardanelles and Bosporus", width: 20 },
    line: [
      [25.4, 39.7],
      [26.6, 40.3],
      [27.6, 40.7],
      [28.75, 40.85],
      [29.2, 41.3],
      [29.4, 41.7],
    ],
  },
  {
    name: "Øresund",
    width: 22,
    line: [
      [11, 57.6],
      [12.3, 56.4],
      [12.75, 55.8],
      [12.6, 55.2],
      [13.2, 54.8],
    ],
  },
  {
    name: "Bab-el-Mandeb",
    width: 26,
    line: [
      [42.6, 13.8],
      [43.35, 12.6],
      [44.2, 12],
    ],
  },
  {
    name: "Cook",
    width: 26,
    line: [
      [173.4, -40.4],
      [174.6, -41.1],
      [174.9, -41.9],
    ],
  },
  {
    name: "Messina",
    width: 20,
    line: [
      [15.95, 38.6],
      [15.6, 38.1],
      [15.4, 37.6],
    ],
  },
  {
    name: "Tsugaru",
    width: 20,
    line: [
      [139.9, 41.1],
      [140.6, 41.35],
      [141.7, 41.5],
    ],
  },
  {
    name: "Sunda",
    width: 22,
    line: [
      [104.8, -6.6],
      [105.8, -5.9],
      [106.3, -5.4],
    ],
  },
  {
    name: "Belle Isle",
    width: 18,
    line: [
      [-57.6, 51],
      [-56.4, 51.7],
      [-55.2, 52.3],
    ],
  },
  {
    name: "Nares",
    width: 24,
    line: [
      [-75, 78.2],
      [-70.5, 79.7],
      [-66, 80.9],
      [-60.5, 82.2],
      [-56, 82.9],
    ],
  },
  {
    name: "Palk",
    width: 24,
    line: [
      [78.9, 8.6],
      [79.6, 9.5],
      [80.3, 10.3],
    ],
  },
  {
    name: "Hainan",
    width: 20,
    line: [
      [109.3, 20.2],
      [110.3, 20.15],
      [111.2, 20.2],
    ],
  },
  {
    name: "Ireland and Scotland",
    width: 22,
    line: [
      [-6.9, 55.7],
      [-5.7, 55.1],
      [-5.2, 54.3],
    ],
  },
  {
    name: "Corsica and Sardinia",
    width: 16,
    line: [
      [8.2, 41.3],
      [9.2, 41.3],
      [10, 41.3],
    ],
  },
  {
    ...{ name: "Japan's inland sea", width: 18 },
    line: [
      [130.2, 34.3],
      [130.9, 34],
      [131.4, 33.85],
      [132.2, 33.75],
      [133.2, 34.1],
      [134.4, 34.35],
      [135, 34.2],
    ],
  },
  {
    name: "Suez",
    width: 24,
    line: [
      [32.55, 29.9],
      [32.9, 29.2],
      [33.9, 27.7],
    ],
  },
  {
    name: "Aqaba",
    width: 16,
    line: [
      [34.95, 29.4],
      [34.65, 28.5],
      [34.45, 27.8],
    ],
  },
  {
    name: "Malacca",
    width: 62,
    line: [
      [99.6, 3.6],
      [101.2, 2.4],
      [102.5, 1.55],
    ],
  },
  {
    name: "Singapore",
    width: 44,
    line: [
      [102.3, 1.7],
      [103.3, 1],
      [104.5, 1.1],
      [105, 1.8],
    ],
  },
  {
    name: "Hormuz",
    width: 22,
    line: [
      [55.6, 26],
      [56.5, 26.6],
      [57, 25.8],
    ],
  },
  {
    name: "The head of the Persian Gulf",
    width: 20,
    line: [
      [47, 30],
      [48.8, 29.6],
    ],
  },
  {
    name: "Florida",
    width: 18,
    line: [
      [-81.8, 24.2],
      [-80.1, 24.9],
    ],
  },
  {
    name: "The Gulf of Finland",
    width: 26,
    line: [
      [22.8, 59.6],
      [25, 59.85],
      [28.4, 59.95],
    ],
  },
  {
    name: "Orkney",
    width: 22,
    line: [
      [-5, 58.9],
      [-3, 58.75],
    ],
  },
  {
    name: "Sakhalin",
    width: 30,
    line: [
      [143.2, 48],
      [141.6, 51.8],
      [141.4, 53.2],
    ],
  },
  {
    name: "The Gulf of California",
    width: 74,
    line: [
      [-114.3, 31],
      [-113.3, 29.7],
      [-111.7, 27.8],
      [-110, 25.8],
      [-108.3, 23.7],
      [-107, 22],
    ],
  },
  {
    name: "Juan de Fuca",
    width: 24,
    line: [
      [-125.3, 48.5],
      [-123.6, 48.25],
      [-123.2, 48.7],
    ],
  },
  {
    name: "Irbe",
    width: 26,
    line: [
      [20.8, 57.9],
      [22.2, 57.75],
      [23.4, 57.7],
    ],
  },
  {
    name: "The Sibuyan Sea",
    width: 34,
    line: [
      [119.4, 13.9],
      [120.9, 13.65],
      [122.1, 13],
      [123.2, 12.4],
      [124.3, 12.6],
      [125.5, 13],
    ],
  },
  {
    name: "Surigao",
    width: 34,
    line: [
      [121.8, 8.8],
      [123.8, 9.1],
      [125.1, 9.7],
      [125.7, 10.4],
      [126.6, 10.9],
    ],
  },
];

/**
 * How far every point is from the nearest coast, in kilometres: more than 0 on land, less than 0 in the water. `towns` are
 * the places that may lie a little off the coast, and `cities` those that need solid ground.
 */
export function roundCoast({ land, cities, towns }) {
  const shore = distancesFromLine(blur(halve(withoutSpecks(land)), 27), 0.5);
  for (const { width, line } of STRAITS) change(shore, line, (value, far) => least(value, far - width / 2 - 6, 24));
  addNorthernIce(shore);
  for (const city of cities) giveGround(shore, city, 6);
  for (const town of towns) giveGround(shore, town, -38);
  // That may have made some straits too narrow again.
  for (const { width, line } of STRAITS) change(shore, line, (value, far) => least(value, far - width / 2, 12));
  for (const { name, lng, lat } of cities)
    if (read(shore, lng, lat) < -8) throw new Error(`${name} has ended up in the water.`);
  fillPuddles(shore);

  // Once more true distances, because all of these changes have bent them.
  const round = blur(distancesFromLine(shore, 0), 9);
  fillPuddles(round);
  // And again, because whatever this has washed away would leave shallow water behind.
  const exact = distancesFromLine(round, 0);
  // Far from the coast, there are only wide curves.
  const calm = blur(exact, 55);
  return exact.map((value, i) => value + (calm[i] - value) * rise(70, 180, Math.abs(value)));
}

function withoutSpecks(land) {
  const width = widthOf(land);
  const kept = new Float32Array(land.length);
  const islands = new Uint8Array(land.length);
  const seen = new Uint8Array(land.length);
  for (let start = 0; start < land.length; start++) {
    if (!land[start] || seen[start]) continue;
    const { pixels, km2 } = pieceAround(start, seen, (at) => land[at]);
    if (km2 < SMALLEST) continue;
    for (const at of pixels) kept[at] = 1;
    if (km2 < SMALL) for (const at of pixels) islands[at] = 1;
  }
  const away = distancesTo((at) => islands[at], width, 60);
  return kept.map((value, at) => (away[at] < LARGER_BY ? 1 : value));
}

/** The smaller of two numbers, but softly where they are close to each other, so that every corner is round. */
function least(a, b, softness) {
  const share = Math.max(softness - Math.abs(a - b), 0) / softness;
  return Math.min(a, b) - (share * share * softness) / 4;
}

/** Changes all numbers near a line, or near a single point. The change is told how far each one is from it, in kilometres. */
function change(map, line, to) {
  const reach = 140;
  const width = widthOf(map);
  const km = kmPerPixel(width);
  const points = line.map(([lng, lat]) => ({ x: ((lng + 180) / 360) * width, y: ((90 - lat) / 360) * width }));
  const [xs, ys] = [points.map(({ x }) => x), points.map(({ y }) => y)];
  const first = Math.max(Math.floor(Math.min(...ys) - reach / km - 2), 0);
  const last = Math.min(Math.max(...ys) + reach / km + 2, width / 2 - 1);
  for (let row = first; row <= last; row++) {
    const shrink = Math.max(shrinkOf(row, width), 0.03);
    const side = reach / km / shrink + 2;
    for (let x = Math.floor(Math.min(...xs) - side); x <= Math.ceil(Math.max(...xs) + side); x++) {
      let far = Infinity;
      for (let i = 0; i < Math.max(points.length - 1, 1); i++) {
        const [a, b] = [points[i], points[i + 1] ?? points[i]];
        const [dx, dy] = [(b.x - a.x) * shrink, b.y - a.y];
        const [px, py] = [(x + 0.5 - a.x) * shrink, row + 0.5 - a.y];
        const length = dx * dx + dy * dy;
        const along = length ? clamp((px * dx + py * dy) / length) : 0;
        far = Math.min(far, Math.hypot(px - along * dx, py - along * dy) * km);
      }
      const at = row * width + ((x + 2 * width) % width);
      if (far <= reach) map[at] = to(map[at], far);
    }
  }
}

/** The ice around the North Pole. It keeps away from every coast. */
function addNorthernIce(shore) {
  const width = widthOf(shore);
  for (let row = 0; row < 0.03 * width; row++)
    for (let x = 0; x < width; x++) {
      const at = row * width + x;
      const angle = ((x + 0.5) / width) * 2 * Math.PI;
      const waves = 0.9 * Math.sin(3 * angle) + 0.7 * Math.sin(7 * angle + 1) + 0.4 * Math.sin(13 * angle);
      const inside = (latitudeOf(row, width) - 82.2 - waves) * 111;
      shore[at] = Math.max(shore[at], Math.min(inside, -shore[at] - 70));
    }
}

/** Gives a place some ground if it does not lie this far inland. */
function giveGround(shore, { lng, lat }, inland) {
  const now = read(shore, lng, lat);
  if (now >= inland) return;
  // An island out at sea is as large as there is room for, with some water between it and the coast.
  const [size, softness] = inland > 0 ? [26, 24] : [Math.min(-now - 14, 40), now < -60 ? 24 : 10];
  change(shore, [[lng, lat]], (value, far) => -least(-value, far - size, softness));
}

function fillPuddles(shore) {
  const seen = new Uint8Array(shore.length);
  for (let start = 0; start < shore.length; start++) {
    if (shore[start] > 0 || seen[start]) continue;
    const { pixels, km2 } = pieceAround(start, seen, (at) => shore[at] <= 0);
    if (km2 < PUDDLE) for (const at of pixels) shore[at] = 12;
  }
}
