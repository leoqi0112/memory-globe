import sharp from "sharp";

/** Longitude and latitude. */
export type Point = readonly [lng: number, lat: number];

/** One of the maps of the Earth that scripts/pack-earth.mjs has made. */
export async function readMap(name: string) {
  const { data, info } = await sharp(`src/features/globe/earth/${name}.avif`)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  return { width, height, shadeAt: (pixel: number, part = 0) => (data[pixel * channels + part] ?? Number.NaN) / 255 };
}

/** Which pixel of a map this wide shows a place. */
export const pixelOf = ([lng, lat]: Point, width: number) =>
  Math.min(Math.floor(((90 - lat) / 180) * (width / 2)), width / 2 - 1) * width +
  (Math.floor(((lng + 180) / 360) * width) % width);

/** How far it is to the coast, as in earth-shaders.ts: above zero on land. `half` is 120 from afar and 40 from close by. */
export function kilometres(shade: number, half: number): number {
  const share = (shade * 2 - 1) / 1.3;
  return (share * half) / (1 - Math.abs(share));
}

const TILE = 2048;

/** The coasts as they are seen from close by. */
export async function readCoast() {
  const width = 4 * TILE;
  const shades = new Float32Array((width * width) / 2);
  const tiles = await Promise.all(Array.from({ length: 8 }, (_, i) => readMap(`coast-${i}`)));
  for (const [i, { shadeAt }] of tiles.entries()) {
    const [left, top] = [(i % 4) * TILE, Math.floor(i / 4) * TILE];
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) shades[(top + y) * width + left + x] = shadeAt(y * TILE + x);
  }
  return { width, inlandOf: (place: Point) => kilometres(shades[pixelOf(place, width)] as number, 40), shades };
}

/**
 * Tells for any two places whether they hang together: both on one island, or both in one sea. For that it joins the pieces
 * of each row with those in the row above.
 */
export function piecesOf(shades: Float32Array, width: number): (place: Point) => number {
  const height = shades.length / width;
  const [starts, owners, rows]: [number[], number[], number[]] = [[], [], []];
  const rootOf = (piece: number) => {
    let root = piece;
    while (owners[root] !== root) root = owners[root] as number;
    for (let at = piece; at !== root; ) {
      const next = owners[at] as number;
      owners[at] = root;
      at = next;
    }
    return root;
  };
  const isLand = (pixel: number) => (shades[pixel] as number) > 0.5;
  for (let row = 0; row < height; row++) {
    rows.push(starts.length);
    const first = row * width;
    for (let x = 0; x < width; x++)
      if (x === 0 || isLand(first + x) !== isLand(first + x - 1)) {
        owners.push(starts.length);
        starts.push(first + x);
      }
    // The first and the last piece of a row meet on the other side of the Earth.
    if (isLand(first) === isLand(first + width - 1)) owners[rootOf(starts.length - 1)] = rootOf(rows[row] as number);
    if (row === 0) continue;
    const [last, end] = [rows[row] as number, starts.length];
    for (let [above, piece] = [rows[row - 1] as number, last]; above < last && piece < end; ) {
      if (isLand(starts[above] as number) === isLand(starts[piece] as number)) {
        const [a, b] = [rootOf(above), rootOf(piece)];
        if (a !== b) owners[b] = a;
      }
      const aboveEnds = above + 1 < last ? (starts[above + 1] as number) - first + width : width;
      const pieceEnds = piece + 1 < end ? (starts[piece + 1] as number) - first : width;
      if (aboveEnds <= pieceEnds) above++;
      if (pieceEnds <= aboveEnds) piece++;
    }
  }
  return (place) => {
    const pixel = pixelOf(place, width);
    let [low, high] = [0, starts.length - 1];
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if ((starts[middle] as number) <= pixel) low = middle;
      else high = middle - 1;
    }
    return rootOf(low);
  };
}
