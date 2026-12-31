// How high the land lies, how deep the sea is, and where the light from the north-west falls on the mountains.
import { blur, clamp, kmPerPixel, latitudeOf, shrinkOf, widthOf } from "./grid.mjs";

/** In metres, smooth, and with no step at the coast: the land and the sea each count on their own. */
export function levelsOf(heights) {
  const land = blur(
    heights.map((height) => Math.max(height, 0)),
    16,
  );
  const sea = blur(
    heights.map((height) => Math.max(-height, 0)),
    22,
  );
  return land.map((height, i) => height - sea[i]);
}

/**
 * More than 0 on every slope that faces the light, and less than 0 on those that face away from it, up to 1 and down to -1.
 * Large mountains show as a whole and with some of their ridges. Low ones count more than they should, or else only the
 * highest could be seen.
 */
export function lightOn(heights) {
  const ground = heights.map((height) => Math.max(height, 0));
  const [fine, broad] = [slopesOf(blur(ground, 7)), slopesOf(blur(ground, 24))];
  return fine.map((slope, i) => {
    const both = 0.6 * slope + 1.5 * broad[i];
    return Math.sign(both) * clamp((Math.abs(both) / 34) ** 0.72);
  });
}

/** How much a map rises towards the north-west, in metres for each kilometre. */
function slopesOf(map) {
  const width = widthOf(map);
  const height = width / 2;
  const km = kmPerPixel(width);
  return map.map((_, i) => {
    const row = Math.floor(i / width);
    const x = i - row * width;
    // Close to the poles, the next pixel is almost at the same place.
    const step = Math.max(Math.round(1 / Math.max(shrinkOf(row, width), 0.02)), 1);
    const at = (across, down) => map[clamp(row + down, 0, height - 1) * width + ((x + across + 2 * width) % width)];
    const east = (at(step, 0) - at(-step, 0)) / (2 * step * km * Math.max(shrinkOf(row, width), 0.02));
    const south = (at(0, 1) - at(0, -1)) / (2 * km);
    // Seen from the light, whatever falls towards it is bright.
    const calm = clamp((88 - Math.abs(latitudeOf(row, width))) / 6);
    return (calm * (east + south)) / Math.SQRT2;
  });
}
