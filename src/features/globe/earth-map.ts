/** The map that the globe is drawn from. scripts/pack-earth.mjs makes it and explains what is in it. */
const FILE = new URL("./earth/toy-4096.avif", import.meta.url);

export async function loadEarth(): Promise<Blob> {
  const answer = await fetch(FILE);
  if (!answer.ok) throw new Error(`${FILE.pathname} was answered with ${answer.status}`);
  return answer.blob();
}

/** Only the file is worth keeping. This picture is many times as large. */
export function decodeEarth(file: Blob): Promise<ImageBitmap> {
  // The colours stand for numbers, so the browser must not adjust them to the screen.
  return createImageBitmap(file, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
}
