// What can be done with a map of the whole Earth. A map is one long list of numbers, row after row. Each row is a
// parallel, from north to south, and starts at 180° west. A map is twice as wide as it is high.

export const rad = Math.PI / 180;
const KM_AROUND = 40_075;

export const widthOf = (map) => Math.round(Math.sqrt(2 * map.length));
/** How many kilometres a pixel is high. At the equator it is as wide. */
export const kmPerPixel = (width) => KM_AROUND / width;
export const latitudeOf = (row, width) => 90 - ((row + 0.5) * 360) / width;
/** How much shorter the parallel of a row is than the equator. */
export const shrinkOf = (row, width) => Math.cos(latitudeOf(row, width) * rad);

export const clamp = (value, least = 0, most = 1) => Math.min(Math.max(value, least), most);
/** 0 up to the first value, 1 from the second, and softly from one to the other. */
export const rise = (from, to, value) => {
  const share = clamp((value - from) / (to - from));
  return share * share * (3 - 2 * share);
};

/** The number of the pixel in which a place lies. */
export function read(map, lng, lat) {
  const width = widthOf(map);
  const row = Math.min(Math.floor(((90 - lat) / 360) * width), width / 2 - 1);
  return map[row * width + (Math.floor(((lng + 180) / 360) * width) % width)];
}

/** What a map says at a pixel of one that is twice as wide: something between the four pixels around it. */
export function readTwiceAsFine(map, x, row, width = widthOf(map)) {
  const [left, top] = [(x - 0.5) / 2, clamp((row - 0.5) / 2, 0, width / 2 - 1.001)];
  const [x0, y0] = [Math.floor(left), Math.floor(top)];
  const [u, v] = [left - x0, top - y0];
  const [a, b] = [y0 * width + ((x0 + width) % width), y0 * width + ((x0 + 1 + width) % width)];
  return (map[a] * (1 - u) + map[b] * u) * (1 - v) + (map[a + width] * (1 - u) + map[b + width] * u) * v;
}

/** The same map at half the width. */
export function halve(map) {
  const width = widthOf(map);
  return Float32Array.from({ length: map.length / 4 }, (_, i) => {
    const at = 2 * Math.floor(i / (width / 2)) * width + 2 * (i % (width / 2));
    return (map[at] + map[at + 1] + map[at + width] + map[at + width + 1]) / 4;
  });
}

/** The same map without small details, equally soft everywhere on the globe. `km` is how far a point is spread. */
export function blur(map, km) {
  const pixel = kmPerPixel(widthOf(map));
  // Three averages in a row look like a soft blur. This is how many pixels each of them has to take in.
  const reach = Math.sqrt(4 * km * km + pixel * pixel) / pixel / 2;
  return [1, 2, 3].reduce((blurred) => average(blurred, reach), map);
}

/** Every pixel becomes the average of those around it, up to so many pixels away. The outermost ones count in part. */
function average(map, reach) {
  const width = widthOf(map);
  const height = width / 2;
  const across = new Float32Array(map.length);
  for (let row = 0; row < height; row++) {
    // Towards the poles, as many kilometres are more and more pixels.
    const wide = Math.min(reach / Math.max(shrinkOf(row, width), 0.004), width / 2 - 2);
    const [whole, part] = inPixels(wide);
    const start = row * width;
    const at = (x) => map[start + ((x + 2 * width) % width)];
    let sum = 0;
    for (let x = -whole; x <= whole; x++) sum += at(x);
    for (let x = 0; x < width; x++) {
      across[start + x] = (sum + part * (at(x - whole - 1) + at(x + whole + 1))) / (2 * (whole + part) + 1);
      sum += at(x + whole + 1) - at(x - whole);
    }
  }
  const [whole, part] = inPixels(reach);
  const both = new Float32Array(map.length);
  const sums = new Float64Array(width);
  const rowAt = (row) => clamp(row, 0, height - 1) * width;
  for (let row = -whole; row <= whole; row++) for (let x = 0; x < width; x++) sums[x] += across[rowAt(row) + x];
  for (let row = 0; row < height; row++) {
    const [above, first, below] = [rowAt(row - whole - 1), rowAt(row - whole), rowAt(row + whole + 1)];
    for (let x = 0; x < width; x++) {
      both[row * width + x] = (sums[x] + part * (across[above + x] + across[below + x])) / (2 * (whole + part) + 1);
      sums[x] += across[below + x] - across[first + x];
    }
  }
  return both;
}

/** How many whole pixels lie on each side of the one in the middle, and how much of the next one. */
function inPixels(reach) {
  const whole = Math.max(Math.floor(reach - 0.5 + 1e-9), 0);
  return [whole, Math.max(reach - 0.5 - whole, 0)];
}

/** How far each pixel is from the nearest one for which this holds, in kilometres, up to `most`. */
export function distancesTo(isThere, width, most = 500) {
  const height = width / 2;
  const km = kmPerPixel(width);
  // First only along each parallel, where the Earth closes a circle, so every row is gone through twice each way.
  const squares = new Float32Array(width * height);
  for (let row = 0; row < height; row++) {
    const step = km * Math.max(shrinkOf(row, width), 1e-3);
    const start = row * width;
    let last = Infinity;
    for (let i = 0; i < 2 * width; i++) {
      last = isThere(start + (i % width)) ? 0 : last + step;
      squares[start + (i % width)] = last;
    }
    last = Infinity;
    for (let i = 2 * width - 1; i >= 0; i--) {
      const at = start + (i % width);
      last = isThere(at) ? 0 : last + step;
      if (i < width) squares[at] = Math.min(squares[at], last) ** 2;
    }
  }
  // Then from north to south. Every pixel of a column is the bottom of a parabola, and the lowest of these counts. This is
  // the method of Felzenszwalb and Huttenlocher.
  const result = new Float32Array(width * height);
  const bottoms = new Int32Array(height);
  const borders = new Float64Array(height + 1);
  const column = new Float64Array(height);
  for (let x = 0; x < width; x++) {
    for (let row = 0; row < height; row++) column[row] = Math.min(squares[row * width + x], most * most);
    let last = 0;
    bottoms[0] = 0;
    [borders[0], borders[1]] = [-Infinity, Infinity];
    for (let row = 1; row < height; row++) {
      let border;
      do {
        const other = bottoms[last];
        border = column[row] - column[other] + km * km * (row * row - other * other);
        border /= 2 * km * km * (row - other);
      } while (border <= borders[last] && --last > -1);
      last++;
      bottoms[last] = row;
      [borders[last], borders[last + 1]] = [border, Infinity];
    }
    last = 0;
    for (let row = 0; row < height; row++) {
      while (borders[last + 1] < row) last++;
      const other = bottoms[last];
      result[row * width + x] = Math.min(Math.sqrt((km * (row - other)) ** 2 + column[other]), most);
    }
  }
  return result;
}

/** How far each pixel is from the line on which the map has this value, in kilometres. Above it that is more than 0. */
export function distancesFromLine(map, value) {
  const width = widthOf(map);
  // On a map that is twice as fine, or the line would follow the edges of the pixels.
  const isAbove = new Uint8Array(4 * map.length);
  for (let i = 0; i < isAbove.length; i++) {
    const row = Math.floor(i / (2 * width));
    isAbove[i] = readTwiceAsFine(map, i - row * 2 * width, row, width) > value ? 1 : 0;
  }
  const outside = distancesTo((i) => isAbove[i], 2 * width);
  const both = distancesTo((i) => !isAbove[i], 2 * width);
  for (let i = 0; i < both.length; i++) both[i] -= outside[i];
  return halve(both);
}

/** All pixels that hang together with this one, as far as `isPart` says so for each. Marks them in `seen`. */
export function pieceAround(start, seen, isPart) {
  const width = Math.round(Math.sqrt(2 * seen.length));
  const pixels = [start];
  seen[start] = 1;
  let km2 = 0;
  for (let n = 0; n < pixels.length; n++) {
    const at = pixels[n];
    const row = Math.floor(at / width);
    const x = at - row * width;
    km2 += kmPerPixel(width) ** 2 * shrinkOf(row, width);
    for (const next of [
      row * width + ((x + 1) % width),
      row * width + ((x + width - 1) % width),
      at - width,
      at + width,
    ])
      if (next >= 0 && next < seen.length && !seen[next] && isPart(next)) {
        seen[next] = 1;
        pixels.push(next);
      }
  }
  return { pixels, km2 };
}
