import type { CustomLayerInterface } from "maplibre-gl";
import type { EarthMaps } from "./earth-maps";
import { EARTH_RADIUS, FRAGMENT, RINGS, SECTORS, VERTEX } from "./earth-shaders";
import { shaderLayer } from "./shader-layer";
import type { Viewpoint } from "./view";
import { cubeOfWaves, SIDE } from "./waves";

type Options = {
  maps: EarthMaps;
  /** Asks for a relief that is twice as fine, or null if there should be none. */
  refine: (() => Promise<ImageBitmap>) | null;
  viewpoint: () => Viewpoint;
  /** How long the sea has been moving. */
  seconds: () => number;
  /** Whether nothing may change slowly. */
  isCalm: () => boolean;
  repaint: () => void;
};

const EVEREST = 8849;
/** The finer relief is worth loading when each dot of the coarse one covers more dots of the screen than this. */
const COARSE = 1.6;
/** How long it takes to appear, in milliseconds. */
const APPEARING = 400;

/** How much higher mountains are than on the real Earth, where they would be thinner than a line. */
export function exaggerationFor(size: number): number {
  // From close by, the slopes themselves can be seen, and need less help.
  return 21 * Math.min(1, 700 / size) ** 0.42;
}

/**
 * The Earth itself: its land rises from the sea as it does in reality, only much higher, and the water is as deep as it
 * looks. The light always comes from the upper left of the picture.
 */
export function earthLayer({ maps, refine, viewpoint, seconds, isCalm, repaint }: Options): CustomLayerInterface {
  const coarseWidth = maps.relief.width;
  let textures: Record<keyof EarthMaps | "finerRelief" | "waves", WebGLTexture> | null = null;
  let finer: "possible" | "on its way" | "there" | ImageBitmap = "possible";
  let refined = 0;
  let before = "";

  return shaderLayer("earth", VERTEX, FRAGMENT, ({ gl, density, matrix, set }) => {
    const now = performance.now();
    const view = viewpoint();
    const { x, y, radius, size, camera, height } = view;

    if (!textures) {
      const relief = textureOf(gl, maps.relief, gl.RGB8, gl.RGB);
      textures = {
        land: textureOf(gl, maps.land, gl.SRGB8_ALPHA8, gl.RGBA),
        relief,
        finerRelief: relief,
        heights: textureOf(gl, maps.heights, gl.RG8, gl.RG),
        waves: textureOfWaves(gl),
      };
    }
    const isCoarse = (2 * Math.PI * size * density) / coarseWidth > COARSE;
    if (finer === "possible" && refine && isCoarse && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 2 * coarseWidth) {
      finer = "on its way";
      refine().then(
        (picture) => {
          finer = picture;
          repaint();
        },
        (error: unknown) => console.warn("The finer relief could not be loaded:", error),
      );
    }
    if (finer instanceof ImageBitmap) {
      // It is so large that handing it over takes a moment, so that has to wait until the globe stands still.
      if (JSON.stringify(view) === before) {
        textures.finerRelief = textureOf(gl, finer, gl.RGB8, gl.RGB);
        finer = "there";
        refined = now;
      }
      repaint();
    }
    before = JSON.stringify(view);
    const sharpness = finer !== "there" ? 0 : isCalm() ? 1 : Math.min((now - refined) / APPEARING, 1);
    if (sharpness > 0 && sharpness < 1) repaint();

    const [cx = 0, cy = 0, cz = 0] = camera;
    const across = Math.hypot(cx, cz);
    const east = [cz / across, 0, -cx / across];
    const north = [(-cy * cx) / across, across, (-cy * cz) / across];
    const towards = (right: number, up: number, near: number) => {
      const way = camera.map((part, i) => part * near + (east[i] as number) * right + (north[i] as number) * up);
      return way.map((part) => part / Math.hypot(...way));
    };
    const exaggeration = exaggerationFor(size);

    set("matrix", matrix);
    set("camera", camera);
    set("east", east);
    set("north", north);
    // Up to the horizon, and on to where the highest mountain would just disappear behind it.
    set("edge", Math.acos(1 / (1 + height)) + Math.acos(1 / (1 + (EVEREST * exaggeration) / EARTH_RADIUS)));
    set("exaggeration", exaggeration);
    set(
      "eye",
      camera.map((part) => part * (1 + height)),
    );
    set("sun", towards(-0.55, 0.55, 0.63));
    set("aside", towards(-0.7, 0.72, 0));
    set("middle", [x * density, gl.drawingBufferHeight - y * density]);
    set("radius", radius * density);
    set("size", size * density);
    set("density", density);
    set("seconds", seconds());
    set("sharpness", sharpness);
    for (const [unit, [name, texture]] of Object.entries(textures).entries()) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(name === "waves" ? gl.TEXTURE_3D : gl.TEXTURE_2D, texture);
      set(name, { unit });
    }

    gl.blendFunc(gl.ONE, gl.ONE);
    set("glowing", true);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
    set("glowing", false);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * (SECTORS + 1), RINGS);
  });
}

/** Hands a map over to the graphics card, after which the picture itself is of no more use. */
function textureOf(gl: WebGL2RenderingContext, picture: ImageBitmap, kept: GLenum, format: GLenum): WebGLTexture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, kept, format, gl.UNSIGNED_BYTE, picture);
  picture.close();
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  // Towards the edge of the globe the maps are seen from the side, and would look blurred.
  const sharpen = gl.getExtension("EXT_texture_filter_anisotropic");
  if (sharpen) gl.texParameterf(gl.TEXTURE_2D, sharpen.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return texture;
}

function textureOfWaves(gl: WebGL2RenderingContext): WebGLTexture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, texture);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, SIDE, SIDE, SIDE, 0, gl.RGBA, gl.UNSIGNED_BYTE, cubeOfWaves());
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  return texture;
}
