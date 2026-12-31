// The coasts of a toy, once for a small globe and once for a large one: round, but true. Islands stay islands, and what is
// too small to be seen is left out or drawn a little larger.
import {
  blur,
  clamp,
  distancesFromEdge,
  distancesTo,
  kmPerPixel,
  latitudeOf,
  nearestOf,
  pieceAround,
  read,
  shrinkOf,
  widthOf,
} from "./grid.mjs";
import { fill } from "./outlines.mjs";

/** Water that has to stay open, although rounding would close it: how wide in kilometres, and along which line. */
const STRAITS = [
  {
    name: "Dover",
    wide: 30,
    line: [
      [0.6, 50.35],
      [1.6, 51.05],
      [2.6, 51.9],
    ],
  },
  {
    name: "Gibraltar",
    wide: 26,
    line: [
      [-7.2, 35.9],
      [-5.6, 35.95],
      [-4.6, 36],
    ],
  },
  {
    ...{ name: "Dardanelles and Bosporus", wide: 20 },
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
    wide: 22,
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
    wide: 26,
    line: [
      [42.6, 13.8],
      [43.35, 12.6],
      [44.2, 12],
    ],
  },
  {
    name: "Cook",
    wide: 26,
    line: [
      [173.4, -40.4],
      [174.6, -41.1],
      [174.9, -41.9],
    ],
  },
  {
    name: "Messina",
    wide: 20,
    line: [
      [15.95, 38.6],
      [15.6, 38.1],
      [15.4, 37.6],
    ],
  },
  {
    name: "Corinth",
    wide: 16,
    line: [
      [20.9, 38.25],
      [21.8, 38.32],
      [22.7, 38.15],
    ],
  },
  {
    name: "Tsugaru",
    wide: 20,
    line: [
      [139.9, 41.1],
      [140.6, 41.35],
      [141.7, 41.5],
    ],
  },
  {
    name: "Sunda",
    wide: 22,
    line: [
      [104.8, -6.6],
      [105.8, -5.9],
      [106.3, -5.4],
    ],
  },
  {
    name: "Belle Isle",
    wide: 18,
    line: [
      [-57.6, 51],
      [-56.4, 51.7],
      [-55.2, 52.3],
    ],
  },
  {
    name: "Nares",
    wide: 24,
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
    wide: 24,
    line: [
      [78.9, 8.6],
      [79.6, 9.5],
      [80.3, 10.3],
    ],
  },
  {
    name: "Hainan",
    wide: 20,
    line: [
      [109.3, 20.2],
      [110.3, 20.15],
      [111.2, 20.2],
    ],
  },
  {
    name: "Ireland and Scotland",
    wide: 22,
    line: [
      [-6.9, 55.7],
      [-5.7, 55.1],
      [-5.2, 54.3],
    ],
  },
  {
    name: "Corsica and Sardinia",
    wide: 16,
    line: [
      [8.2, 41.3],
      [9.2, 41.3],
      [10, 41.3],
    ],
  },
  {
    ...{ name: "Japan's inland sea", wide: 18 },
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
    wide: 24,
    line: [
      [32.55, 29.9],
      [32.9, 29.2],
      [33.9, 27.7],
    ],
  },
  {
    name: "Aqaba",
    wide: 16,
    line: [
      [34.95, 29.4],
      [34.65, 28.5],
      [34.45, 27.8],
    ],
  },
  {
    name: "Malacca",
    wide: 62,
    line: [
      [99.6, 3.6],
      [101.2, 2.4],
      [102.5, 1.55],
    ],
  },
  {
    name: "Singapore",
    wide: 44,
    line: [
      [102.3, 1.7],
      [103.3, 1],
      [104.5, 1.1],
      [105, 1.8],
    ],
  },
  {
    name: "Hormuz",
    wide: 22,
    line: [
      [55.6, 26],
      [56.5, 26.6],
      [57, 25.8],
    ],
  },
  {
    name: "Kuwait Bay",
    wide: 20,
    line: [
      [47.75, 29.5],
      [48.8, 29.6],
    ],
  },
  {
    name: "Florida",
    wide: 18,
    line: [
      [-81.8, 24.2],
      [-80.1, 24.9],
    ],
  },
  {
    ...{ name: "Long Island Sound and the East River", wide: 20 },
    line: [
      [-71.6, 41.2],
      [-72.8, 41.07],
      [-73.4, 40.96],
      [-73.75, 40.83],
      [-73.88, 40.7],
      [-73.95, 40.4],
    ],
  },
  {
    name: "The Gulf of Finland",
    wide: 26,
    line: [
      [22.8, 59.6],
      [25, 59.85],
      [28.4, 59.95],
    ],
  },
  {
    name: "Orkney",
    wide: 22,
    line: [
      [-5, 58.9],
      [-3, 58.75],
    ],
  },
  {
    name: "Tatar",
    wide: 30,
    line: [
      [141.1, 48.5],
      [141.4, 51],
      [141.65, 52.2],
      [141.4, 53.2],
    ],
  },
  {
    name: "The Gulf of California",
    wide: 74,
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
    wide: 24,
    line: [
      [-125.3, 48.5],
      [-123.6, 48.25],
      [-123.2, 48.7],
    ],
  },
  {
    name: "Irbe",
    wide: 26,
    line: [
      [20.8, 57.9],
      [22.2, 57.75],
      [23.4, 57.7],
    ],
  },
  {
    name: "The Sibuyan Sea",
    wide: 34,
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
    wide: 34,
    line: [
      [121.8, 8.8],
      [123.8, 9.1],
      [125.1, 9.7],
      [125.7, 10.4],
      [126.6, 10.9],
    ],
  },
];

/** Land that everyone knows, but that is too thin for these maps: how wide it is at least, in kilometres. */
const THIN = [
  {
    name: "Cape Cod",
    wide: 10,
    line: [
      [-70.6, 41.72],
      [-70.02, 41.7],
      [-69.98, 41.88],
      [-70.17, 42.05],
    ],
  },
  {
    name: "Euboea",
    wide: 18,
    line: [
      [23.3, 38.85],
      [23.95, 38.5],
      [24.3, 38.15],
      [24.5, 38.02],
    ],
  },
  {
    name: "Okinawa",
    wide: 18,
    line: [
      [127.72, 26.15],
      [127.85, 26.45],
      [128.2, 26.78],
    ],
  },
  {
    name: "New Ireland",
    wide: 18,
    line: [
      [150.8, -2.6],
      [151.6, -3.1],
      [152.6, -3.85],
      [152.95, -4.6],
    ],
  },
  {
    name: "Iturup",
    wide: 18,
    line: [
      [146.95, 44.5],
      [147.7, 45],
      [148.8, 45.45],
    ],
  },
  {
    name: "Great Abaco",
    wide: 18,
    line: [
      [-77.2, 26.05],
      [-77.1, 26.5],
      [-77.8, 26.85],
    ],
  },
  {
    name: "The south of Haida Gwaii",
    wide: 18,
    line: [
      [-132, 53],
      [-131.7, 52.65],
      [-131.2, 52.2],
    ],
  },
  {
    name: "Valdés",
    wide: 18,
    line: [
      [-64.95, -42.5],
      [-64.5, -42.43],
      [-64.05, -42.45],
    ],
  },
  {
    name: "Paraguaná",
    wide: 18,
    line: [
      [-69.7, 11.35],
      [-69.82, 11.6],
      [-69.95, 11.85],
    ],
  },
  {
    name: "Gallipoli",
    wide: 18,
    line: [
      [26.2, 40.24],
      [26.45, 40.43],
      [26.9, 40.7],
    ],
  },
  {
    name: "Peron",
    wide: 18,
    line: [
      [113.8, -26.5],
      [113.62, -26.15],
      [113.5, -25.7],
    ],
  },
  {
    name: "Wilsons Promontory",
    wide: 18,
    line: [
      [146.1, -38.7],
      [146.35, -39],
    ],
  },
  {
    name: "Aupouri",
    wide: 18,
    line: [
      [173.3, -35.1],
      [173, -34.75],
      [172.8, -34.52],
    ],
  },
  {
    name: "Kintyre",
    wide: 10,
    line: [
      [-5.35, 55.95],
      [-5.65, 55.36],
    ],
  },
];

/**
 * The same for islands that form a chain, with this many of them. Between them there is as much water as `open` says, seen
 * from the middle of one to the middle of the next.
 */
export const CHAINS = [
  {
    name: "Florida Keys",
    ...{ beads: 5, wide: 27, open: 0.92 },
    /** The road that joins them leaves the mainland here. */
    from: [-80.5, 25.55],
    line: [
      [-80.36, 25.22],
      [-80.6, 24.95],
      [-81, 24.74],
      [-81.4, 24.64],
      [-81.85, 24.56],
    ],
  },
];

/**
 * How far every point is from the nearest coast, in kilometres: more than 0 on land, less than 0 in the water.
 *
 * `style` says how exact it is, all in kilometres: how wide the water between two islands is at least (`gap`), how round
 * the coast is (`round`), from which size on every island is there (`whole`, in square kilometres), how close to a larger
 * one a smaller one becomes a part of it (`merge`), how far apart the smallest are at least (`apart`), how much larger
 * they are drawn (`larger`) and which radius they have at least (`least`).
 */
export function makeCoast({ islands, lakes, heights, cities, towns, width, style }) {
  const kept = chooseIslands(islands, width, style);
  const size = (width * width) / 2;
  const [large, small, owner] = [new Float32Array(size), new Float32Array(size), new Int32Array(size).fill(-1)];
  for (const { rings, km2, id } of kept) {
    const map = km2 < style.whole ? small : large;
    fill(rings, width, (at, share) => {
      map[at] += share;
      if (share > 0.3 || owner[at] < 0) owner[at] = id;
    });
  }
  for (const { rings } of lakes) fill(rings, width, (at, share) => (large[at] = Math.max(large[at] - share, 0)));
  // The outlines leave out the ice that floats on the sea around Antarctica.
  const antarctica = kept.find(({ lat }) => lat < -70).id;
  const times = width / widthOf(heights);
  for (let at = Math.round(width / 2 / 1.2) * width; at < size; at++)
    if (heights[Math.floor(at / width / times) * widthOf(heights) + Math.floor((at % width) / times)] > 5)
      [large[at], owner[at]] = [1, antarctica];

  const shore = distancesFromEdge(blur(large, style.round), 0.5);
  const islets = distancesFromEdge(blur(small, style.round / 3), 0.35, 200);
  for (let i = 0; i < size; i++) shore[i] = -least(-shore[i], -islets[i] - style.larger, style.round);
  for (const { lng, lat, km2, id } of kept) {
    // The smallest are all drawn too large, but the larger ones among them are still larger than the others.
    const least = style.least * (0.55 + 0.45 * Math.min(Math.sqrt(km2 / style.whole), 1));
    if (km2 < Math.PI * least ** 2)
      change(
        shore,
        [[lng, lat]],
        (value, far) => Math.max(value, least - far),
        least * 3,
        (at, far) => {
          if (far < least && owner[at] < 0) owner[at] = id;
        },
      );
  }

  // Between any two islands lies the line from which it is as far to both. There the water has to be this wide.
  const { nearest } = nearestOf((at) => owner[at] >= 0, width, style.gap * 2);
  const nameOf = (at) => (nearest[at] < 0 ? -1 : owner[nearest[at]]);
  const isBorder = (at) => {
    const row = Math.floor(at / width);
    const own = nameOf(at);
    if (own < 0) return false;
    const [right, below] = [nameOf(row * width + ((at + 1) % width)), at + width < size ? nameOf(at + width) : own];
    return (right >= 0 && right !== own) || (below >= 0 && below !== own);
  };
  const between = distancesTo(isBorder, width, style.gap * 3);
  for (let i = 0; i < size; i++)
    if (between[i] < style.gap * 3) shore[i] = least(shore[i], between[i] - style.gap / 2, style.gap / 2);

  const open = () => {
    for (const { wide = style.gap, line } of STRAITS)
      change(shore, line, (value, far) =>
        least(value, far - Math.max(wide * style.straits, style.gap) / 2, style.gap / 2),
      );
  };
  open();
  for (const { line, wide } of THIN) addLand(shore, line, Math.max(wide, style.least) / 2, style);
  for (const { line, beads, wide, open } of CHAINS) {
    const radius = Math.max(wide / 2, style.gap > 20 ? style.least * 0.62 : 0);
    // On a small globe the water between them is too narrow to be seen.
    if (style.gap > 20) addLand(shore, line, radius, style);
    else {
      const points = alongLine(line, 100);
      const long = 100 / (beads - open);
      for (let i = 0; i < beads; i++)
        addLand(shore, points.slice(Math.round(i * long), Math.round((i + 1 - open) * long)), radius, style);
    }
  }
  addNorthernIce(shore);
  for (const city of cities) giveGround(shore, city, 0.45 * style.least, 1.5 * style.least);
  for (const town of towns) giveGround(shore, town, -1.4 * style.least, style.least);
  // That may have made some straits too narrow again.
  open();
  for (const { name, lng, lat } of cities)
    if (read(shore, lng, lat) < -0.4 * style.least) throw new Error(`${name} has ended up in the water.`);
  fillPuddles(shore, style.puddle);

  // Once more true distances, because all of these changes have bent them.
  const round = blur(distancesFromEdge(shore, 0), style.round / 2.5);
  fillPuddles(round, style.puddle);
  // And again, because whatever this has washed away would leave shallow water behind.
  return distancesFromEdge(round, 0);
}

/** Those islands that can be seen on a globe of this style. A small one close to the coast becomes a part of it. */
function chooseIslands(islands, width, style) {
  const named = islands.map((island, id) => ({ ...island, id }));
  const large = named.filter(({ km2 }) => km2 >= style.whole);
  const owner = new Int32Array((width * width) / 2).fill(-1);
  for (const { rings, id } of large) fill(rings, width, (at) => (owner[at] = id));
  const { nearest, far } = nearestOf((at) => owner[at] >= 0, width, 60);

  const kept = [...large];
  const placed = new Map();
  const cellOf = (part) => Math.floor(part * 24);
  for (const island of named) {
    if (island.km2 >= style.whole) continue;
    const ring = island.rings[0];
    let [gap, next] = [Infinity, -1];
    for (let i = 0; i < ring.length; i += Math.ceil(ring.length / 40)) {
      const [x, y] = [((ring[i][0] + 180) / 360) * width, ((90 - ring[i][1]) / 360) * width];
      const at = Math.min(Math.floor(y), width / 2 - 1) * width + (Math.floor(x) % width);
      if (far[at] < gap) [gap, next] = [far[at], nearest[at]];
    }
    if (gap < style.merge) {
      // Only what is large enough to change the coast.
      if (island.km2 > style.whole / 12) kept.push({ ...island, id: owner[next], km2: Infinity });
      continue;
    }
    if (island.km2 < style.tiny && gap < 60) continue;
    if (island.km2 < style.tiny / 12) continue;
    // Chains are drawn on their own.
    if (CHAINS.some(({ line }) => line.some(([x, y]) => 111 * Math.hypot((x - island.lng) * 0.9, y - island.lat) < 45)))
      continue;
    const [lng, lat] = [(island.lng * Math.PI) / 180, (island.lat * Math.PI) / 180];
    const point = [Math.sin(lng) * Math.cos(lat), Math.sin(lat), Math.cos(lng) * Math.cos(lat)];
    const [x, y, z] = point.map(cellOf);
    const around = [-1, 0, 1].flatMap((i) =>
      [-1, 0, 1].flatMap((j) => [-1, 0, 1].flatMap((k) => placed.get([x + i, y + j, z + k].join()) ?? [])),
    );
    const own = Math.sqrt(island.km2 / Math.PI);
    if (
      around.some(
        ({ at, size }) => 6371 * Math.hypot(...at.map((part, i) => part - point[i])) < style.apart + own + size,
      )
    )
      continue;
    const cell = [x, y, z].join();
    placed.set(cell, [...(placed.get(cell) ?? []), { at: point, size: own }]);
    kept.push(island);
  }
  return kept;
}

/** The smaller of two numbers, but softly where they are close to each other, so that every corner is round. */
function least(a, b, softness) {
  const share = Math.max(softness - Math.abs(a - b), 0) / softness;
  return Math.min(a, b) - (share * share * softness) / 4;
}

/** Changes all numbers near a line, or near a single point. The change is told how far each one is from it, in kilometres. */
function change(map, line, to, reach = 140, also) {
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
      if (far > reach) continue;
      map[at] = to(map[at], far);
      also?.(at, far);
    }
  }
}

/** Land along a line, at least this far to both of its sides. */
const addLand = (shore, line, radius, { round }) =>
  change(shore, line, (value, far) => -least(-value, far - radius, round / 2), radius + 60);

/** So many points on a line, equally far apart. */
export function alongLine(line, count) {
  const lengths = line
    .slice(1)
    .map(([x, y], i) => Math.hypot((x - line[i][0]) * Math.cos((y * Math.PI) / 180), y - line[i][1]));
  const whole = lengths.reduce((sum, length) => sum + length, 0);
  return Array.from({ length: count }, (_, n) => {
    let left = (whole * n) / (count - 1);
    let i = 0;
    while (i < lengths.length - 1 && left > lengths[i]) left -= lengths[i++];
    const share = Math.min(left / lengths[i], 1);
    return line[i].map((part, axis) => part + (line[i + 1][axis] - part) * share);
  });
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

/** Gives a place some ground if it does not lie this far inland, in kilometres. */
function giveGround(shore, { lng, lat }, inland, radius) {
  if (read(shore, lng, lat) >= inland) return;
  change(shore, [[lng, lat]], (value, far) => -least(-value, far - radius, radius / 2), radius * 4);
}

function fillPuddles(shore, smallest) {
  const seen = new Uint8Array(shore.length);
  for (let start = 0; start < shore.length; start++) {
    if (shore[start] > 0 || seen[start]) continue;
    const { pixels, km2 } = pieceAround(start, seen, (at) => shore[at] <= 0);
    if (km2 < smallest) for (const at of pixels) shore[at] = 3;
  }
}
