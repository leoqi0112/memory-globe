import type { CustomLayerInterface } from "maplibre-gl";
import { VERTEX } from "./earth-shaders";
import { type Layer, type Sheet, shaderLayer } from "./shader-layer";

/** What the next picture of the world is to be like. */
export type Plan = {
  /**
   * All that it depends on, in one text. It is only drawn again once that has changed. Without it, the world is drawn for
   * every picture, straight onto the canvas.
   */
  look: string | null;
  /** How many of its dots it gets along each side, from 0 to 1. */
  sharpness: number;
};

export type WorldLayer = CustomLayerInterface & {
  /** Which share of its dots the world was drawn with in the last picture, from 0 to 1. It is 0 if it was not drawn again. */
  drawn: () => number;
};

/** Takes the part of the sheet that is in use, and makes it as large as the canvas. */
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D sheet;
uniform vec2 scale;
uniform vec2 end;
out vec4 colour;

void main() {
  colour = textureLod(sheet, min(gl_FragCoord.xy * scale, end), 0.0);
}`;

/**
 * The Earth with everything that stands on it, the lowest of its `parts` first. If it takes a device long to draw it, it
 * keeps a picture of it on a sheet of its own. What lies above, such as the names and the planes, is always sharp.
 */
export function worldLayer(parts: Layer[], planNext: () => Plan): WorldLayer {
  let sheet: Paper | null = null;
  /** What is on the sheet, and which part of it that takes up. */
  let kept: (Plan & Sheet) | null = null;
  let plan: Plan = { look: null, sharpness: 1 };
  let drawn = 0;
  const isKept = () => kept !== null && kept.look === plan.look && kept.sharpness >= plan.sharpness;

  const copy = shaderLayer("sheet", VERTEX, FRAGMENT, ({ gl, set }) => {
    if (!sheet || !kept) return;
    gl.bindTexture(gl.TEXTURE_2D, sheet.texture);
    set("sheet", { unit: 0 });
    set("scale", [kept.width / sheet.width ** 2, kept.height / sheet.height ** 2]);
    // What lies next to that part must not show at its edge.
    set("end", [(kept.width - 0.5) / sheet.width, (kept.height - 0.5) / sheet.height]);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });

  return {
    id: "world",
    type: "custom",
    drawn: () => drawn,
    onAdd(map, gl) {
      for (const layer of [...parts, copy]) layer.onAdd?.(map, gl);
    },
    /** Before the canvas gets anything. Going back and forth between it and the sheet would take some chips a long time. */
    prerender(gl, input) {
      for (const part of parts) part.prerender?.(gl, input);
      plan = planNext();
      drawn = 0;
      const { drawingBufferWidth: width, drawingBufferHeight: height } = gl;
      if (sheet && (plan.look === null || sheet.width !== width || sheet.height !== height)) {
        throwAway(gl, sheet);
        [sheet, kept] = [null, null];
      }
      if (plan.look === null) return;
      sheet ??= newPaper(gl, width, height);
      if (plan.sharpness === 1 || isKept()) return;
      const part = { width: Math.round(plan.sharpness * width), height: Math.round(plan.sharpness * height) };
      gl.bindFramebuffer(gl.FRAMEBUFFER, sheet.frame);
      gl.viewport(0, 0, part.width, part.height);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.STENCIL_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const layer of parts) layer.render(gl, input, part);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      kept = { ...plan, ...part };
      drawn = plan.sharpness ** 2;
    },
    render(gl, input) {
      if (isKept()) return copy.render(gl, input);
      for (const layer of parts) layer.render(gl, input);
      drawn = 1;
      if (!sheet) return;
      // With all of its dots, it is drawn on the canvas, whose edges can be smoother, and the sheet gets a copy.
      const { width, height, texture } = sheet;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, width, height);
      kept = { ...plan, width, height };
    },
  };
}

/** A sheet that is as large as the canvas, and what it takes to draw on it. */
type Paper = Sheet & { texture: WebGLTexture; depths: WebGLRenderbuffer; frame: WebGLFramebuffer };

function newPaper(gl: WebGL2RenderingContext, width: number, height: number): Paper {
  const [texture, depths, frame] = [gl.createTexture(), gl.createRenderbuffer(), gl.createFramebuffer()];
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindRenderbuffer(gl.RENDERBUFFER, depths);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, width, height);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, depths);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { width, height, texture, depths, frame };
}

function throwAway(gl: WebGL2RenderingContext, { texture, depths, frame }: Paper) {
  gl.deleteFramebuffer(frame);
  gl.deleteRenderbuffer(depths);
  gl.deleteTexture(texture);
}
