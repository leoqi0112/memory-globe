import type { CustomLayerInterface } from "maplibre-gl";
import { type Mesh, PARTS, shared } from "./kit";
import { type Model, NATURE } from "./nature";
import { isFlat, isSky, PLACED, placed } from "./scenery";
import { FRAGMENT, VERTEX } from "./scenery-shaders";
import { shaderLayer } from "./shader-layer";
import type { Vector } from "./sphere";
import type { Clearing } from "./stands";
import { inPicture, LEAN, matrixOf, SUN, type Viewpoint } from "./view";

const LIGHT: Vector = [-0.62, 0.65, 0.44];

type Options = {
  viewpoint: () => Viewpoint;
  seconds: () => number;
  /** Where the landmarks need the ground for themselves. */
  clearings: (view: Viewpoint) => Clearing[];
};

/** Mountains, trees and clouds, and what swims on the sea. */
export function sceneryLayer({ viewpoint, seconds, clearings }: Options): CustomLayerInterface {
  /** Those that have been needed so far. */
  const models = new Map<Model, Shape>();

  return shaderLayer("scenery", VERTEX, FRAGMENT, ({ gl, density, set }) => {
    const view = viewpoint();
    const { x, y, radius, camera, height } = view;
    const { clientWidth, clientHeight } = gl.canvas as HTMLCanvasElement;
    const window = { width: clientWidth, height: clientHeight };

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
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const drawn = [...placed(view, window, seconds(), clearings(view))].map(([model, list]) => {
      const shape = models.get(model) ?? shapeOf(gl, NATURE[model]);
      models.set(model, shape);
      gl.bindBuffer(gl.ARRAY_BUFFER, shape.places);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW);
      return { model, shape, count: list.length / PLACED };
    });
    const draw = (things: typeof drawn) => {
      for (const { shape, count } of things) {
        gl.bindVertexArray(shape.array);
        gl.drawElementsInstanced(gl.TRIANGLES, shape.length, gl.UNSIGNED_SHORT, 0, count);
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
    for (const things of [drawn.filter(({ model }) => !isSky(model)), drawn.filter(({ model }) => isSky(model))]) {
      // First their shadows, which are flat. Where two of them meet it is no darker.
      gl.clear(gl.STENCIL_BUFFER_BIT);
      gl.enable(gl.STENCIL_TEST);
      gl.disable(gl.DEPTH_TEST);
      set("isShadow", true);
      draw(things.filter(({ model }) => !isFlat(model)));
      gl.disable(gl.STENCIL_TEST);
      gl.enable(gl.DEPTH_TEST);
      set("isShadow", false);
      draw(things);
    }
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
  });
}

type Shape = { length: number; array: WebGLVertexArrayObject; places: WebGLBuffer };

/** Hands a shape over to the graphics card, with room for the places where it stands. */
function shapeOf(gl: WebGL2RenderingContext, mesh: Mesh): Shape {
  const [array, shape, places] = [gl.createVertexArray(), gl.createBuffer(), gl.createBuffer()];
  const { corners, order } = shared(mesh);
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
  gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
  read(
    places,
    PLACED,
    [
      [3, 4, 0],
      [4, 4, 4],
    ],
    1,
  );
  return { length: order.length, array, places };
}
