/** The maps that the globe is drawn from. scripts/pack-earth.mjs makes them and explains what is in them. */
const COAST = new URL("./earth/coast.avif", import.meta.url);
const GROUND = new URL("./earth/ground.avif", import.meta.url);
/** The coasts once more, for a globe seen from close by: four squares side by side, and four below them. */
const TILES = [
  new URL("./earth/coast-0.avif", import.meta.url),
  new URL("./earth/coast-1.avif", import.meta.url),
  new URL("./earth/coast-2.avif", import.meta.url),
  new URL("./earth/coast-3.avif", import.meta.url),
  new URL("./earth/coast-4.avif", import.meta.url),
  new URL("./earth/coast-5.avif", import.meta.url),
  new URL("./earth/coast-6.avif", import.meta.url),
  new URL("./earth/coast-7.avif", import.meta.url),
];

/** Without these there is no globe. */
export type EarthFiles = { coast: Blob; ground: Blob };

export async function loadEarth(): Promise<EarthFiles> {
  const [coast, ground] = await Promise.all([load(COAST), load(GROUND)]);
  return { coast, ground };
}

export const loadTiles = (): Promise<Blob[]> => Promise.all(TILES.map(load));

async function load(file: URL): Promise<Blob> {
  const answer = await fetch(file);
  if (!answer.ok) throw new Error(`${file.pathname} was answered with ${answer.status}`);
  return answer.blob();
}

/** Only the files are worth keeping. These pictures are many times as large. */
export function decode(file: Blob): Promise<ImageBitmap> {
  // The colours stand for numbers, so the browser must not adjust them to the screen.
  return createImageBitmap(file, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
}
