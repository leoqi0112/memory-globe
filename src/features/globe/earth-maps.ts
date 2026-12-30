/** The maps that the globe is drawn from. scripts/pack-earth.mjs makes them and explains what is in them. */
const FILES = {
  /** The colours of the land. */
  land: new URL("./earth/land-4096.avif", import.meta.url),
  /** How steep it is towards the east and the north, and how far away the coast is. */
  relief: new URL("./earth/relief-4096.avif", import.meta.url),
  /** How high the land lies and how deep the water is. */
  heights: new URL("./earth/heights-2048.avif", import.meta.url),
};
/** The relief again, twice as fine. Only a large globe on a sharp screen shows the difference. */
const FINER_RELIEF = new URL("./earth/relief-8192.avif", import.meta.url);

type Name = keyof typeof FILES;
export type EarthFiles = Record<Name, Blob>;
export type EarthMaps = Record<Name, ImageBitmap>;

export function loadEarth(): Promise<EarthFiles> {
  return forEach((name) => load(FILES[name]));
}

/** Only the files are worth keeping. These pictures are many times as large. */
export function decodeEarth(files: EarthFiles): Promise<EarthMaps> {
  return forEach((name) => decode(files[name]));
}

export async function loadFinerRelief(): Promise<ImageBitmap> {
  return decode(await load(FINER_RELIEF));
}

async function load(address: URL): Promise<Blob> {
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(`${address.pathname} was answered with ${answer.status}`);
  return answer.blob();
}

function decode(file: Blob): Promise<ImageBitmap> {
  // The colours stand for numbers, so the browser must not adjust them to the screen.
  return createImageBitmap(file, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
}

async function forEach<Item>(work: (name: Name) => Promise<Item>): Promise<Record<Name, Item>> {
  const names = Object.keys(FILES) as Name[];
  const items = await Promise.all(names.map(async (name) => [name, await work(name)] as const));
  return Object.fromEntries(items) as Record<Name, Item>;
}
