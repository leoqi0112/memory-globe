import type { CustomLayerInterface } from "maplibre-gl";
import { FRAGMENT, VERTEX } from "./earth-shaders";
import { shaderLayer } from "./shader-layer";
import { inPicture, LEAN, SUN, slabOf, type Viewpoint } from "./view";

type Options = {
  /** What scripts/pack-earth.mjs has made. */
  map: ImageBitmap;
  viewpoint: () => Viewpoint;
  /** How long the sea has been moving. */
  seconds: () => number;
};

/** The Earth as a toy: slabs of land on a sea in bands of blue. */
export function earthLayer({ map, viewpoint, seconds }: Options): CustomLayerInterface {
  let texture: WebGLTexture | null = null;

  return shaderLayer("earth", VERTEX, FRAGMENT, ({ gl, density, set }) => {
    const { x, y, size, camera, height } = viewpoint();
    texture ??= textureOf(gl, map);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    set("map", { unit: 0 });
    set("middle", [x * density, gl.drawingBufferHeight - y * density]);
    set("density", density);
    set("size", size);
    set("height", height);
    set("slab", slabOf(size));
    set("seconds", seconds());
    set("camera", camera);
    set("east", inPicture(camera, [1, 0, 0]));
    set("north", inPicture(camera, [0, 1, 0]));
    set("lean", inPicture(camera, [0, LEAN, 0]));
    set("sun", inPicture(camera, SUN));
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
}

/** Hands the map over to the graphics card. */
function textureOf(gl: WebGL2RenderingContext, picture: ImageBitmap): WebGLTexture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, picture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  // Towards the edge of the globe the map is seen from the side, and would look blurred.
  const sharpen = gl.getExtension("EXT_texture_filter_anisotropic");
  if (sharpen) gl.texParameterf(gl.TEXTURE_2D, sharpen.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return texture;
}
