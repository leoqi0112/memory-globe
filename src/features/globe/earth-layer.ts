import { FRAGMENT, VERTEX } from "./earth-shaders";
import { CUBE, noiseCube } from "./noise";
import { type Layer, shaderLayer } from "./shader-layer";
import { closeness, inPicture, LEAN, SUN, slabOf, type Viewpoint } from "./view";

type Options = {
  /** What scripts/pack-earth.mjs has made. */
  coast: ImageBitmap;
  ground: ImageBitmap;
  viewpoint: () => Viewpoint;
  /** How long the sea has been moving. */
  seconds: () => number;
};

/** The coasts from close by are this many squares wide and high. */
const TILES = { across: 4, down: 2, size: 2048 };
/** How long it takes until all of them can be seen, in milliseconds. */
const APPEARING = 600;

export type EarthLayer = Layer & {
  /** Hands over the next square of the coasts from close by. Until all of them are there, the others have to do. */
  add: (tile: ImageBitmap) => void;
  /** How much of them the next picture shows, from 0 to 1. */
  share: () => number;
  /** Whether it has something to do, even if nothing else has changed. */
  isBusy: () => boolean;
};

/** The Earth as a toy: slabs of land on a sea in bands of blue. */
export function earthLayer({ coast, ground, viewpoint, seconds }: Options): EarthLayer {
  let textures: { coast: WebGLTexture; ground: WebGLTexture; noise: WebGLTexture } | null = null;
  let tiles: WebGLTexture | null = null;
  const waiting: ImageBitmap[] = [];
  let count = 0;
  /** When the last of them was there. */
  let complete = Number.POSITIVE_INFINITY;
  let share = 0;

  const layer = shaderLayer("earth", VERTEX, FRAGMENT, ({ gl, sheet, density, set }) => {
    const { x, y, size, camera, height } = viewpoint();
    textures ??= {
      coast: textureOf(gl, coast, gl.R8, gl.RED),
      ground: textureOf(gl, ground, gl.RGB8, gl.RGB),
      noise: noiseOf(gl),
    };
    for (const [unit, texture] of [textures.coast, textures.ground, tiles ?? textures.coast].entries()) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    }
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_3D, textures.noise);
    set("coast", { unit: 0 });
    set("ground", { unit: 1 });
    set("tiles", { unit: 2 });
    set("noise", { unit: 3 });
    set("middle", [x * density, sheet.height - y * density]);
    set("density", density);
    set("size", size);
    set("height", height);
    set("slab", slabOf(size));
    set("detail", closeness(size) * share);
    set("seconds", seconds());
    set("camera", camera);
    set("east", inPicture(camera, [1, 0, 0]));
    set("north", inPicture(camera, [0, 1, 0]));
    set("lean", inPicture(camera, [0, LEAN, 0]));
    set("sun", inPicture(camera, SUN));
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_3D, null);
    gl.activeTexture(gl.TEXTURE0);
  });
  return {
    ...layer,
    /** Hands the next square over to the graphics card, also when the Earth does not have to be drawn again. */
    prerender(gl) {
      const tile = waiting.shift();
      if (tile) {
        tiles ??= spaceForTiles(gl);
        gl.bindTexture(gl.TEXTURE_2D, tiles);
        const [left, top] = [(count % TILES.across) * TILES.size, Math.floor(count / TILES.across) * TILES.size];
        readAsNumbers(gl);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, left, top, gl.RED, gl.UNSIGNED_BYTE, tile);
        tile.close();
        count++;
        if (count === TILES.across * TILES.down) {
          gl.generateMipmap(gl.TEXTURE_2D);
          complete = performance.now();
        }
      }
      share = Math.min(Math.max((performance.now() - complete) / APPEARING, 0), 1);
    },
    add: (tile) => waiting.push(tile),
    share: () => share,
    // Not by the clock, because a slow computer can need more time for a picture than is left.
    isBusy: () => waiting.length > 0 || (Number.isFinite(complete) && share < 1),
  };
}

/** Hands a map over to the graphics card. */
function textureOf(gl: WebGL2RenderingContext, picture: ImageBitmap, kept: number, given: number): WebGLTexture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  readAsNumbers(gl);
  gl.texImage2D(gl.TEXTURE_2D, 0, kept, given, gl.UNSIGNED_BYTE, picture);
  gl.generateMipmap(gl.TEXTURE_2D);
  sharpen(gl);
  return texture;
}

/** Room for all squares, which arrive one by one. */
function spaceForTiles(gl: WebGL2RenderingContext): WebGLTexture {
  const texture = gl.createTexture();
  const [width, height] = [TILES.across * TILES.size, TILES.down * TILES.size];
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, Math.log2(width) + 1, gl.R8, width, height);
  sharpen(gl);
  return texture;
}

function readAsNumbers(gl: WebGL2RenderingContext) {
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
}

function sharpen(gl: WebGL2RenderingContext) {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  // Towards the edge of the globe the map is seen from the side, and would look blurred.
  const extension = gl.getExtension("EXT_texture_filter_anisotropic");
  if (extension) gl.texParameterf(gl.TEXTURE_2D, extension.TEXTURE_MAX_ANISOTROPY_EXT, 8);
}

function noiseOf(gl: WebGL2RenderingContext): WebGLTexture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, texture);
  readAsNumbers(gl);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, CUBE, CUBE, CUBE, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseCube());
  gl.generateMipmap(gl.TEXTURE_3D);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  return texture;
}
