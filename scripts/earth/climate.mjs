// How green the land is and where it is covered with ice, read from its colours and made smooth.
import { blur, clamp, halve } from "./grid.mjs";

/** Two maps from about 0 to 1. The sea has the values of the coast next to it. */
export function climateOf(colours, land) {
  const inland = halve(halve(land));
  const known = inland.map((share) => (share > 0.98 ? 1 : 0));
  const [green, ice] = [new Float32Array(known.length), new Float32Array(known.length)];
  for (let i = 0; i < known.length; i++) {
    const [r, g, b] = [0, 1, 2].map((part) => colours[3 * i + part] / 255);
    const light = 0.3 * r + 0.59 * g + 0.11 * b;
    const brightest = Math.max(r, g, b);
    const colourful = brightest ? (brightest - Math.min(r, g, b)) / brightest : 0;
    // Ice is bright and has no colour. Forests are dark and green, and deserts bright and red.
    const icy = clamp((light - 0.5) / 0.2) * clamp((0.22 - colourful) / 0.1);
    const leafy = 0.55 * clamp((g - r) * 7 + 0.5) + 0.6 * clamp((0.62 - light) / 0.42) - 0.05;
    green[i] = known[i] * (1 - icy) * leafy;
    ice[i] = known[i] * icy;
  }
  return { green: spread(green, known, 55), ice: spread(ice, known, 45) };
}

/** Blurs a map and carries it on across the pixels that are not known. */
function spread(map, known, km) {
  const [near, far] = [blur(map, km), blur(map, 6 * km)];
  const [nearKnown, farKnown] = [blur(known, km), blur(known, 6 * km)];
  return near.map((value, i) => (value + 0.02 * far[i] + 1e-6) / (nearKnown[i] + 0.02 * farKnown[i] + 2e-6));
}
