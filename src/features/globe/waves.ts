/** How many points there are along each side of the cube of waves. */
export const SIDE = 32;

/**
 * Waves that run in all directions through a cube, and continue at its opposite side. For each point it holds how steep
 * they are along each of the three axes, as shades from 0 to 255 with level water in the middle, and an unused fourth.
 */
export function cubeOfWaves(): Uint8ClampedArray<ArrayBuffer> {
  // Always the same ones, so that every visit shows the same sea.
  let seed = 7;
  const random = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  // How many of one kind fit into the cube along each axis: only whole ones, so that they continue.
  const some = () => Math.round(random() * 12 - 6);
  const waves = Array.from({ length: 48 }, () => ({ x: some(), y: some(), z: some(), start: random() }))
    .map((wave) => ({ ...wave, count: Math.hypot(wave.x, wave.y, wave.z) }))
    // Neither long swells, nor waves that are too short for so few points.
    .filter(({ count }) => count >= 3 && count <= 6.5);

  const shades = new Uint8ClampedArray(SIDE ** 3 * 4);
  for (let i = 0; i < SIDE ** 3; i++) {
    const [x, y, z] = [i % SIDE, Math.floor(i / SIDE) % SIDE, Math.floor(i / SIDE ** 2)];
    let [alongX, alongY, alongZ] = [0, 0, 0];
    for (const wave of waves) {
      const at = (x * wave.x + y * wave.y + z * wave.z) / SIDE + wave.start;
      const steepness = Math.cos(at * 2 * Math.PI) / wave.count;
      alongX += steepness * wave.x;
      alongY += steepness * wave.y;
      alongZ += steepness * wave.z;
    }
    const shade = (steepness: number) => 127.5 + (127.5 * steepness) / Math.sqrt(2 * waves.length);
    shades.set([shade(alongX), shade(alongY), shade(alongZ)], i * 4);
  }
  return shades;
}
