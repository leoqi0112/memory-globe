import type { CustomLayerInterface } from "maplibre-gl";
import { MESHES, type Mesh, PAINTS, PARTS, type Paint, type Thing } from "./meshes";
import { floorOf, isSky, PLACED, placed, SCENERY } from "./scenery";
import { FRAGMENT, VERTEX } from "./scenery-shaders";
import { shaderLayer } from "./shader-layer";
import type { Vector } from "./sphere";
import { inPicture, LEAN, matrixOf, SUN, type Viewpoint } from "./view";

/** Each colour in the light and in the shade. */
const COLOURS: Record<Paint, [lit: number, shaded: number]> = {
  leaf: [0x57b548, 0x338a42],
  pine: [0x3f9d63, 0x26744f],
  jungle: [0x36a04a, 0x1f7a42],
  palm: [0x4fbb53, 0x2f8f47],
  olive: [0x9bb347, 0x6f8a37],
  cactus: [0x52b062, 0x33844c],
  trunk: [0xa8713f, 0x7a4d2c],
  rock: [0xa99bb5, 0x766a8c],
  snow: [0xffffff, 0xc9d8f0],
  hill: [0x86c94a, 0x5da544],
  clay: [0xe39a55, 0xb86f3c],
  cloud: [0xffffff, 0xc4dcf5],
  sail: [0xffffff, 0xd5dff0],
  hull: [0xf2604d, 0xb93c3a],
  whale: [0x6d8fd0, 0x4668ad],
  foam: [0xffffff, 0xffffff],
};
const LIGHT: Vector = [-0.62, 0.65, 0.44];

type Options = { viewpoint: () => Viewpoint; seconds: () => number };

/** Mountains, trees and clouds, and what swims on the sea. */
export function sceneryLayer({ viewpoint, seconds }: Options): CustomLayerInterface {
  let models: Map<Thing, Model> | null = null;
  const paints = PAINTS.flatMap((paint) => COLOURS[paint]).flatMap((code) =>
    [code >> 16, (code >> 8) & 255, code & 255].map((part) => part / 255),
  );

  return shaderLayer("scenery", VERTEX, FRAGMENT, ({ gl, density, set, program }) => {
    const view = viewpoint();
    const { x, y, radius, size, camera, height } = view;
    const { clientWidth, clientHeight } = gl.canvas as HTMLCanvasElement;
    const window = { width: clientWidth, height: clientHeight };
    const now = seconds();
    models ??= new Map(SCENERY.map(({ thing }) => [thing, modelOf(gl, MESHES[thing])]));

    set("matrix", matrixOf(view, window));
    set(
      "eye",
      camera.map((part) => part * (1 + height)),
    );
    set("east", inPicture(camera, [1, 0, 0]));
    set("north", inPicture(camera, [0, 1, 0]));
    set("lean", inPicture(camera, [0, LEAN, 0]));
    set("light", inPicture(camera, LIGHT));
    set("sun", inPicture(camera, SUN));
    set("middle", [x * density, gl.drawingBufferHeight - y * density]);
    set("outline", radius * density);
    gl.uniform3fv(gl.getUniformLocation(program, "paints"), paints);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const drawn = SCENERY.map(({ thing, stands }) => {
      const model = models?.get(thing) as Model;
      const list = placed(thing, stands, view, window, now);
      gl.bindBuffer(gl.ARRAY_BUFFER, model.places);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW);
      return { thing, model, count: list.length / PLACED };
    }).filter(({ count }) => count > 0);
    const draw = (things: typeof drawn) => {
      for (const { thing, model, count } of things) {
        set("ground", floorOf(thing, size));
        gl.bindVertexArray(model.array);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, model.corners, count);
      }
    };

    // What MapLibre has in these goes back to where it was at the end: it draws its marks one over the other.
    gl.depthRange(0, 1);
    gl.depthMask(true);
    gl.depthFunc(gl.LEQUAL);
    gl.clearDepth(1);
    gl.clearStencil(0);
    gl.stencilMask(255);
    gl.stencilFunc(gl.EQUAL, 0, 255);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    for (const things of [drawn.filter(({ thing }) => !isSky(thing)), drawn.filter(({ thing }) => isSky(thing))]) {
      // First their shadows, which are flat. Where two of them meet it is no darker.
      gl.clear(gl.STENCIL_BUFFER_BIT);
      gl.enable(gl.STENCIL_TEST);
      gl.disable(gl.DEPTH_TEST);
      set("isShadow", true);
      draw(things.filter(({ thing }) => thing !== "wave"));
      gl.disable(gl.STENCIL_TEST);
      gl.enable(gl.DEPTH_TEST);
      set("isShadow", false);
      draw(things);
    }
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
  });
}

type Model = { corners: number; array: WebGLVertexArrayObject; places: WebGLBuffer };

/** Hands a shape over to the graphics card, with room for the places where it stands. */
function modelOf(gl: WebGL2RenderingContext, mesh: Mesh): Model {
  const [array, shape, places] = [gl.createVertexArray(), gl.createBuffer(), gl.createBuffer()];
  gl.bindVertexArray(array);
  const read = (
    buffer: WebGLBuffer,
    parts: number,
    fields: [at: number, count: number, start: number][],
    every: number,
  ) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [at, count, start] of fields) {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, count, gl.FLOAT, false, 4 * parts, 4 * start);
      gl.vertexAttribDivisor(at, every);
    }
  };
  read(
    shape,
    PARTS,
    [
      [0, 3, 0],
      [1, 3, 3],
      [2, 1, 6],
    ],
    0,
  );
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh), gl.STATIC_DRAW);
  read(
    places,
    PLACED,
    [
      [3, 3, 0],
      [4, 3, 3],
    ],
    1,
  );
  return { corners: mesh.length / PARTS, array, places };
}
