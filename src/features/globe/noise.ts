/** How many steps the cube has along each edge. */
export const CUBE = 48;
/** How many cells of the broadest pattern fit into it. */
const CELLS = 4;

/** Any three whole numbers and a seed to a number from 0 to 1, always the same one. */
function chance(x: number, y: number, z: number, seed: number): number {
  let mixed =
    Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) + Math.imul(seed, 1103515245);
  mixed = Math.imul(mixed ^ (mixed >>> 13), 1274126177);
  mixed = Math.imul(mixed ^ (mixed >>> 16), 2246822519);
  return ((mixed ^ (mixed >>> 13)) >>> 0) / 4294967296;
}

const smooth = (share: number) => share * share * (3 - 2 * share);

/** Soft hills and hollows, this many along each edge. */
function hills(count: number, seed: number): Float32Array {
  const corners = new Float32Array(count ** 3);
  for (let i = 0; i < corners.length; i++)
    corners[i] = chance(i % count, Math.floor(i / count) % count, Math.floor(i / count ** 2), seed);
  // Where each step lies between two corners is the same along all three edges.
  const steps = Array.from({ length: CUBE }, (_, i) => {
    const at = (i * count) / CUBE;
    return { from: Math.floor(at), to: (Math.floor(at) + 1) % count, share: smooth(at % 1) };
  });
  const values = new Float32Array(CUBE ** 3);
  let i = 0;
  for (const z of steps)
    for (const y of steps) {
      const [a, b] = [(z.from * count + y.from) * count, (z.from * count + y.to) * count];
      const [c, d] = [(z.to * count + y.from) * count, (z.to * count + y.to) * count];
      const weights = [
        (1 - z.share) * (1 - y.share),
        (1 - z.share) * y.share,
        z.share * (1 - y.share),
        z.share * y.share,
      ];
      const rows = [a, b, c, d];
      for (const x of steps) {
        let sum = 0;
        for (let row = 0; row < 4; row++) {
          const start = rows[row] as number;
          const [left, right] = [corners[start + x.from] as number, corners[start + x.to] as number];
          sum += (weights[row] as number) * (left + (right - left) * x.share);
        }
        values[i++] = sum;
      }
    }
  return values;
}

/** For every step how far it is to the nearest of some scattered points, and how much further to the one after that. */
function cells(seed: number): [nearest: Float32Array, border: Float32Array] {
  const [nearest, border] = [new Float32Array(CUBE ** 3), new Float32Array(CUBE ** 3)];
  const steps = CUBE / CELLS;
  // The points of a cell and of the 26 around it. All steps within the cell share them.
  const points = new Float32Array(3 * 27);
  for (let cell = 0; cell < CELLS ** 3; cell++) {
    const start = [cell % CELLS, Math.floor(cell / CELLS) % CELLS, Math.floor(cell / CELLS ** 2)] as const;
    for (let i = 0; i < 27; i++) {
      const at = [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)].map(
        (step, axis) => (start[axis] as number) + step - 1,
      );
      const [x, y, z] = at.map((part) => (part + CELLS) % CELLS) as [number, number, number];
      for (let axis = 0; axis < 3; axis++)
        points[3 * i + axis] = (at[axis] as number) + 0.1 + 0.8 * chance(x, y, z, seed + axis);
    }
    for (let step = 0; step < steps ** 3; step++) {
      const x = start[0] * steps + (step % steps);
      const y = start[1] * steps + (Math.floor(step / steps) % steps);
      const z = start[2] * steps + Math.floor(step / steps ** 2);
      let [first, second] = [9, 9];
      for (let i = 0; i < 81; i += 3) {
        const [across, up] = [(points[i] as number) - x / steps, (points[i + 1] as number) - y / steps];
        const ahead = (points[i + 2] as number) - z / steps;
        const square = across * across + up * up + ahead * ahead;
        if (square < first) [first, second] = [square, first];
        else if (square < second) second = square;
      }
      const at = (z * CUBE + y) * CUBE + x;
      nearest[at] = Math.sqrt(first);
      border[at] = Math.sqrt(second) - Math.sqrt(first);
    }
  }
  return [nearest, border];
}

/**
 * A cube that can be put beside itself in every direction without a seam. The shaders cut the globe out of it, so nothing
 * on the globe repeats in a way that anyone could see. It has four layers: two of clouds, and two of cells: how far it is
 * to the middle of the nearest one, and to the border between two of them.
 */
export function noiseCube(): Uint8Array {
  const clouds = [1, 2].map(
    (seed) => [hills(CELLS, seed), hills(2 * CELLS, seed + 4), hills(4 * CELLS, seed + 8)] as const,
  );
  const [nearest, border] = cells(21);
  const cube = new Uint8Array(4 * CUBE ** 3);
  for (let i = 0; i < CUBE ** 3; i++) {
    for (const [layer, [broad, medium, fine]] of clouds.entries())
      cube[4 * i + layer] =
        255 * (0.56 * (broad[i] as number) + 0.29 * (medium[i] as number) + 0.15 * (fine[i] as number));
    cube[4 * i + 2] = 255 * Math.min(nearest[i] as number, 1);
    cube[4 * i + 3] = 255 * Math.min(border[i] as number, 1);
  }
  return cube;
}
