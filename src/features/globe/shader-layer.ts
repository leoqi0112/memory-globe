import type { CustomLayerInterface } from "maplibre-gl";

export type Brush = {
  gl: WebGL2RenderingContext;
  program: WebGLProgram;
  /** How many dots of the screen make up one pixel of the page. */
  density: number;
  /** Takes a globe with a radius of one, in MapLibre's axes, to the picture. */
  matrix: number[];
  /** Sets a uniform of the shaders. A texture is named by the unit it is bound to. */
  set: (name: string, value: number | boolean | number[] | { unit: number }) => void;
};

/** A layer with its own shaders. It has no data for them: they work out every corner from its number. */
export function shaderLayer(
  id: string,
  vertex: string,
  fragment: string,
  paint: (brush: Brush) => void,
): CustomLayerInterface {
  let program: WebGLProgram | null = null;
  let corners: WebGLVertexArrayObject | null = null;
  const places = new Map<string, WebGLUniformLocation | null>();

  return {
    id,
    type: "custom",
    onAdd(_, gl) {
      program = gl.createProgram();
      for (const [type, source] of [
        [gl.VERTEX_SHADER, vertex],
        [gl.FRAGMENT_SHADER, fragment],
      ] as const) {
        const shader = gl.createShader(type);
        if (!shader) return;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
        // It stays for as long as the program needs it.
        gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      corners = gl.createVertexArray();
    },
    render(gl, { modelViewProjectionMatrix }) {
      if (!program) return;
      const placeOf = (name: string) => {
        if (!places.has(name)) places.set(name, gl.getUniformLocation(program as WebGLProgram, name));
        return places.get(name) ?? null;
      };
      // biome-ignore lint/correctness/useHookAtTopLevel: this belongs to WebGL, not to React
      gl.useProgram(program);
      gl.bindVertexArray(corners);
      gl.enable(gl.BLEND);
      paint({
        gl,
        program,
        density: gl.drawingBufferWidth / (gl.canvas as HTMLCanvasElement).clientWidth,
        matrix: Array.from(modelViewProjectionMatrix),
        set(name, value) {
          const place = placeOf(name);
          if (typeof value === "number") gl.uniform1f(place, value);
          else if (typeof value === "boolean") gl.uniform1i(place, Number(value));
          else if (!Array.isArray(value)) gl.uniform1i(place, value.unit);
          else if (value.length === 2) gl.uniform2fv(place, value);
          else if (value.length === 3) gl.uniform3fv(place, value);
          else gl.uniformMatrix4fv(place, false, value);
        },
      });
      gl.bindVertexArray(null);
    },
  };
}

export type Rgb = [red: number, green: number, blue: number];

/** A colour in any of the ways that CSS can write it, with each part from 0 to 1. */
export function readColour(css: string): Rgb {
  const pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d");
  if (!pen) return [0, 0, 0];
  pen.fillStyle = css;
  pen.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = pen.getImageData(0, 0, 1, 1).data;
  return [red / 255, green / 255, blue / 255];
}
