import type { City } from "@/domain/city";
import type { Shown } from "./growth";
import { type Mesh, PARTS } from "./kit";
import { landmarkPainter } from "./landmark-layer";
import { modelFor } from "./landmarks";
import { DEPTHS, DOWN, HEIGHTS } from "./stands";

/** Where all portraits are drawn, one after the other. A browser does not hand out one of these for each of them. */
type Studio = { gl: WebGL2RenderingContext; paint: ReturnType<typeof landmarkPainter> };
let studio: Studio | null = null;

/** The model that was made last, so that it can be measured before it is drawn. */
let last = { key: "", mesh: [] as Mesh };
function modelOf(city: City) {
  const { key, make } = modelFor(city);
  return {
    key,
    make() {
      if (last.key !== key) last = { key, mesh: make() };
      return last.mesh;
    },
  };
}

function open(): Studio | null {
  if (studio && !studio.gl.isContextLost()) return studio;
  const gl = document.createElement("canvas").getContext("webgl2", { stencil: true });
  studio = gl && { gl, paint: landmarkPainter(gl, modelOf) };
  return studio;
}

/** The largest it gets, for a size of one, and the space around it. In pixels. */
const LARGEST = 104;
const SPACE = 7;
/** How far from the right the middle of it is. In pixels. */
const ASIDE = 94;

const heights = new Map<string, number>();
/** How far a landmark reaches above the middle of its ground, for a size of one. */
function heightOf(city: City): number {
  const { key, make } = modelOf(city);
  let height = heights.get(key);
  if (height === undefined) {
    height = 0;
    const mesh = make();
    for (let i = 0; i < mesh.length; i += PARTS)
      height = Math.max(height, HEIGHTS * (mesh[i + 1] as number) - DEPTHS * (mesh[i + 2] as number));
    heights.set(key, height);
  }
  return height;
}

/** Draws the landmark of a city at the lower right of a canvas, as large as it fits. False without 3D graphics. */
export function portray(city: City, canvas: HTMLCanvasElement): boolean {
  const [width, height] = [canvas.clientWidth, canvas.clientHeight];
  const [there, pen] = [open(), canvas.getContext("2d")];
  if (!there || !pen) return false;
  const { gl, paint } = there;
  const density = Math.min(devicePixelRatio, 3);
  [canvas.width, canvas.height] = [Math.round(width * density), Math.round(height * density)];
  if (!canvas.width || !canvas.height) return true;

  [gl.canvas.width, gl.canvas.height] = [canvas.width, canvas.height];
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  const size = Math.min((height - 2 * SPACE) / (heightOf(city) + DOWN), LARGEST);
  const stand: Shown = {
    ...{ id: city.id, city, size, x: width - ASIDE, y: height - SPACE - DOWN * size },
    ...{ push: 0, tilt: 0, turn: 0, stretch: 1, day: 1 },
  };
  paint([stand], width, height);
  pen.drawImage(gl.canvas, 0, 0);
  return !gl.isContextLost();
}
