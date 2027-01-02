import type { CustomLayerInterface, CustomRenderMethodInput } from "maplibre-gl";

/** What it takes to draw with shaders of our own. */
export type Pen = {
  gl: WebGL2RenderingContext;
  program: WebGLProgram;
  /** Sets a uniform of the shaders. A texture is named by the unit it is bound to. */
  set: (name: string, value: number | boolean | number[] | { unit: number }) => void;
  /** Sets a uniform that is a whole number. */
  choose: (name: string, value: number) => void;
};

/** What is drawn on, in dots. */
export type Sheet = { width: number; height: number };

/** The same on a sheet. */
export type Brush = Pen & {
  sheet: Sheet;
  /** How many of its dots make up one pixel of the page. */
  density: number;
  /** Takes a globe with a radius of one, in MapLibre's axes, to the picture. */
  matrix: number[];
};

/** Has these shaders translated and hands out what it takes to draw with them, ready to be used, as often as it is asked. */
export function penFor(gl: WebGL2RenderingContext, vertex: string, fragment: string): () => Pen {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    // The graphics are gone, and nothing will be drawn.
    if (!shader) break;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    // It stays for as long as the program needs it.
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);

  const places = new Map<string, WebGLUniformLocation | null>();
  const placeOf = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    return places.get(name) ?? null;
  };
  const pen: Pen = {
    ...{ gl, program },
    set(name, value) {
      const place = placeOf(name);
      if (typeof value === "number") gl.uniform1f(place, value);
      else if (typeof value === "boolean") gl.uniform1i(place, Number(value));
      else if (!Array.isArray(value)) gl.uniform1i(place, value.unit);
      else if (value.length === 2) gl.uniform2fv(place, value);
      else if (value.length === 3) gl.uniform3fv(place, value);
      else gl.uniformMatrix4fv(place, false, value);
    },
    choose: (name, value) => gl.uniform1i(placeOf(name), value),
  };
  return () => {
    gl.useProgram(program);
    return pen;
  };
}

/** A layer of the map that can also be drawn on something else than the canvas. */
export type Layer = Omit<CustomLayerInterface, "render"> & {
  render: (gl: WebGL2RenderingContext, input: CustomRenderMethodInput, sheet?: Sheet) => void;
};

/** A layer with its own shaders. It has no data for them: they work out every corner from its number. */
export function shaderLayer(id: string, vertex: string, fragment: string, paint: (brush: Brush) => void): Layer {
  let take: (() => Pen) | null = null;
  let corners: WebGLVertexArrayObject | null = null;

  return {
    id,
    type: "custom",
    onAdd(_, gl) {
      take = penFor(gl, vertex, fragment);
      corners = gl.createVertexArray();
    },
    render(
      gl,
      { modelViewProjectionMatrix },
      sheet = { width: gl.drawingBufferWidth, height: gl.drawingBufferHeight },
    ) {
      if (!take) return;
      const pen = take();
      gl.bindVertexArray(corners);
      gl.enable(gl.BLEND);
      const density = sheet.width / (gl.canvas as HTMLCanvasElement).clientWidth;
      paint({ ...pen, sheet, density, matrix: Array.from(modelViewProjectionMatrix) });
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
