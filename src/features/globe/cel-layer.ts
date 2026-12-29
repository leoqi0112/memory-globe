import type { CustomLayerInterface } from "maplibre-gl";
import { readColour, shaderLayer } from "./shader-layer";

/** Where the globe appears in the window, and the radius of its outline, in pixels. */
export type Disc = { x: number; y: number; radius: number };

const VERTEX = `#version 300 es
void main() {
  // One triangle, large enough to cover the whole picture.
  gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 middle;
uniform float radius;
uniform float pixel;
uniform bool shading;
uniform vec3 shade;
uniform vec3 ink;
uniform vec3 air;
out vec4 colour;

const vec2 LIGHT = vec2(-0.6, 0.8);

/** 1 inside and 0 outside, with an edge that is one pixel soft. */
float within(float limit, float distance) {
  return clamp(limit - distance + 0.5, 0.0, 1.0);
}

/** A stroke along the outline, a little inside it, from one angle to another. Both ends are round. */
float gleam(vec2 at, float from, float to, float width) {
  float along = radius * 0.94;
  float angle = clamp(atan(at.y, at.x), from, to);
  return within(width * 0.5, distance(at, along * vec2(cos(angle), sin(angle))));
}

void main() {
  vec2 at = gl_FragCoord.xy - middle;
  float far = length(at);

  if (shading) {
    float lit = within(radius * 1.01, distance(at, LIGHT * radius * 0.27));
    colour = vec4(mix(vec3(1), shade, within(radius, far) * (1.0 - lit)), 1);
    return;
  }

  // As if drawn with a pen: heavier on the side away from the light.
  float away = 0.5 - 0.5 * dot(at / max(far, 1.0), LIGHT);
  float line = pixel * mix(2.25, 4.25, away);
  float outline = within(radius + line, far) - within(radius, far);

  float inner = radius + line + clamp(radius * 0.025, 5.0 * pixel, 16.0 * pixel);
  float outer = radius + line + clamp(radius * 0.065, 13.0 * pixel, 42.0 * pixel);
  float glow = (1.0 - within(radius + line, far)) * (0.2 * within(outer, far) + 0.3 * within(inner, far));

  float width = clamp(radius * 0.024, 3.0 * pixel, 18.0 * pixel);
  float shine = 0.7 * max(gleam(at, 2.2, 2.62, width), gleam(at, 2.75, 2.77, width));

  float white = max(glow, shine);
  colour = vec4(ink * outline + air * white * (1.0 - outline), outline + white * (1.0 - outline));
}`;

/**
 * Turns the globe into a painted animation cel: a shadow with a hard edge, an outline in ink, two bands of bright air
 * around it and a gleam. It is part of the picture, so that the cities and their names can lie on top.
 */
export function celLayer(whereabouts: () => Disc, colour: (name: string) => string): CustomLayerInterface {
  const read = (name: string) => readColour(colour(name));
  const [shade, ink, air] = [read("shade"), read("ink"), read("paper")];

  return shaderLayer("cel", VERTEX, FRAGMENT, ({ gl, density, set }) => {
    const { x, y, radius } = whereabouts();
    set("middle", [x * density, gl.drawingBufferHeight - y * density]);
    set("radius", radius * density);
    set("pixel", density);
    set("shade", shade);
    set("ink", ink);
    set("air", air);

    // The shadow multiplies what lies under it, which keeps its colours full. The rest goes on top.
    set("shading", true);
    gl.blendFuncSeparate(gl.DST_COLOR, gl.ZERO, gl.ZERO, gl.ONE);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    set("shading", false);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
}
