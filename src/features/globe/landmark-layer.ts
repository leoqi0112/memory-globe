import type { CustomLayerInterface } from "maplibre-gl";
import type { City } from "@/domain/city";
import type { Shown } from "./growth";
import { type Mesh, PARTS, shared } from "./kit";
import { FRAGMENT, PASS, VERTEX } from "./landmark-shaders";
import { penFor } from "./shader-layer";

type Shape = { length: number; array: WebGLVertexArrayObject };

/** How many pictures of a landmark, each shifted a little, make up the dark edge around it. */
const EDGES = 8;

/** The model for a city. All that have the same key look the same. */
type ModelFor = (city: City) => { key: string; make: () => Mesh };

/**
 * Draws landmarks, each on its own piece of land, into a picture that is this many pixels of the page wide and high. It
 * says whether one is missing that will be there the next time.
 */
export function landmarkPainter(gl: WebGL2RenderingContext, modelFor: ModelFor) {
  const take = penFor(gl, VERTEX, FRAGMENT);
  const shapes = new Map<string, Shape>();

  return (shown: Shown[], width: number, height: number): boolean => {
    let isMissing = false;
    let hasBuilt = false;
    const stands = shown
      .flatMap((stand) => {
        const { key, make } = modelFor(stand.city);
        let shape = shapes.get(key);
        if (!shape) {
          // One model for each picture is enough. Otherwise the globe would stop for a moment.
          if (hasBuilt) {
            isMissing = true;
            return [];
          }
          shape = handOver(gl, make());
          shapes.set(key, shape);
          hasBuilt = true;
        }
        return [{ ...stand, ...shape }];
      })
      // Those further down in the window stand in front of the others.
      .toSorted((a, b) => a.y - b.y);
    if (!stands.length) return isMissing;

    const { set, choose } = take();
    set("window", [width, height]);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthRange(0, 1);
    gl.depthMask(true);
    gl.depthFunc(gl.LEQUAL);
    gl.clearDepth(1);
    gl.clearStencil(0);
    gl.stencilMask(255);
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    gl.frontFace(gl.CCW);
    gl.cullFace(gl.BACK);

    for (const [i, { x, y, size, push, tilt, day, turn, stretch, array, length }] of stands.entries()) {
      const slice = 0.9 / stands.length;
      gl.bindVertexArray(array);
      set("foot", [x + push, y]);
      // Whatever grows taller grows thinner at the same time.
      set("size", [size / Math.sqrt(stretch), size * stretch]);
      set("turn", [Math.cos(turn), Math.sin(turn)]);
      set("tilt", [Math.cos(tilt), Math.sin(tilt)]);
      set("day", day);
      set("slice", [0.9 - (2 * i + 1) * slice, 0.9 * slice]);
      const draw = (pass: number, [across, down] = [0, 0]) => {
        choose("pass", pass);
        set("shift", [across, down]);
        gl.drawElements(gl.TRIANGLES, length, gl.UNSIGNED_SHORT, 0);
      };
      // Where two parts of a shadow meet it is no darker. Every landmark has a number of its own for that.
      const drawShadow = (pass: number, number: number) => {
        gl.enable(gl.STENCIL_TEST);
        gl.stencilFunc(gl.NOTEQUAL, number, 255);
        draw(pass);
        gl.disable(gl.STENCIL_TEST);
      };

      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      drawShadow(PASS.groundShadow, ((2 * i) % 254) + 1);
      gl.enable(gl.CULL_FACE);
      const wide = size > 80 ? 1.6 : 1.1;
      const count = size > 80 ? EDGES : EDGES / 2;
      for (let n = 0; n < count; n++) {
        const angle = ((n + 0.5) / count) * 2 * Math.PI;
        draw(PASS.edge, [wide * Math.cos(angle), wide * Math.sin(angle)]);
      }
      gl.enable(gl.DEPTH_TEST);
      draw(PASS.body);
      gl.depthMask(false);
      drawShadow(PASS.shadow, ((2 * i + 1) % 254) + 1);
      gl.depthMask(true);
    }
    // MapLibre expects these to be as they were.
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.DEPTH_TEST);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
    gl.bindVertexArray(null);
    return isMissing;
  };
}

type Options = {
  /** All that can be seen now. */
  shown: () => Shown[];
  modelFor: ModelFor;
  /** Asks for another picture. */
  repaint: () => void;
};

/** The landmarks of the cities on the globe. */
export function landmarkLayer({ shown, modelFor, repaint }: Options): CustomLayerInterface {
  let paint: ReturnType<typeof landmarkPainter> | null = null;
  return {
    id: "landmarks",
    type: "custom",
    onAdd(_, gl) {
      paint = landmarkPainter(gl, modelFor);
    },
    render(gl) {
      const { clientWidth, clientHeight } = gl.canvas as HTMLCanvasElement;
      if (paint?.(shown(), clientWidth, clientHeight)) repaint();
    },
  };
}

function handOver(gl: WebGL2RenderingContext, mesh: Mesh): Shape {
  const array = gl.createVertexArray();
  const { corners, order } = shared(mesh);
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
  for (const [at, count, start] of [
    [0, 3, 0],
    [1, 3, 3],
    [2, 1, 6],
  ] as const) {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, count, gl.FLOAT, false, 4 * PARTS, 4 * start);
  }
  return { array, length: order.length };
}
