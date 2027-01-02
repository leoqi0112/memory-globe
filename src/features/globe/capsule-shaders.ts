import { LIGHT } from "./kit";

/** A capsule is seen a little from above: this is what remains of its heights, and of what lies further back. */
export const HEIGHTS = 0.85;
export const DEPTHS = 0.53;
/**
 * Its ground is a disc. This far it reaches to both sides, this far down to its lower edge, and this far up what stands on
 * it at most. All of that is seen from its middle, for a capsule with a size of one.
 */
export const HALF = 0.52;
export const DOWN = 0.366;
export const UP = 1.03;

/** What is drawn of a capsule, one after the other. */
export const PASS = { edge: 0, body: 1, shadow: 2 };

/** Its place and its size are in pixels of the page. */
export const VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 corner;
layout(location = 1) in vec3 facing;
layout(location = 2) in float paint;
uniform vec2 window;
uniform vec2 foot;
uniform vec2 shift;
uniform float size;
uniform int pass;
out float lit;
out float high;
flat out vec3 colour;

const vec3 LIGHT = vec3(${LIGHT.map((part) => part.toFixed(4))});
/** Where the shadow of something that is one high ends: to the right and towards us. */
const vec2 FALL = vec2(0.42, 0.36);

void main() {
  vec3 at = corner;
  high = corner.y;
  // Its shadow lies on its own ground.
  if (pass == ${PASS.shadow}) at = vec3(at.x + FALL.x * at.y, 0.013, at.z + FALL.y * at.y);
  vec2 seen = vec2(at.x, ${HEIGHTS} * at.y - ${DEPTHS} * at.z) * size;
  vec2 place = foot + shift + vec2(seen.x, -seen.y);
  float near = clamp(0.5 * (${DEPTHS} * at.y + ${HEIGHTS} * at.z), -1.0, 1.0);
  gl_Position = vec4(2.0 * place.x / window.x - 1.0, 1.0 - 2.0 * place.y / window.y, -0.9 * near, 1);
  lit = dot(facing, LIGHT);

  // Lamps and lit windows have a colour below zero, but it is always day here.
  float code = abs(paint);
  colour = vec3(floor(code / 65536.0), mod(floor(code / 256.0), 256.0), mod(code, 256.0)) / 255.0;
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform int pass;
in float lit;
in float high;
flat in vec3 colour;
out vec4 result;

float above(float limit, float value) {
  return clamp((value - limit) / max(fwidth(value), 1e-5) + 0.5, 0.0, 1.0);
}

void main() {
  if (pass == ${PASS.edge}) {
    result = vec4(vec3(0.05, 0.11, 0.24), 1);
    return;
  }
  if (pass == ${PASS.shadow}) {
    if (high < 0.02) discard;
    result = vec4(vec3(0.02, 0.07, 0.2) * 0.24, 0.24);
    return;
  }
  // Three tones and a gleam. The shade is a little blue, and that of white things is not dark.
  float pale = smoothstep(0.55, 0.95, min(colour.r, min(colour.g, colour.b)));
  vec3 shade = colour * mix(vec3(0.6, 0.66, 0.82), vec3(0.76, 0.83, 0.95), pale);
  vec3 seen = mix(shade, colour, 0.5 * above(-0.02, lit) + 0.5 * above(0.42, lit));
  result = vec4(mix(seen, min(seen * 1.06 + 0.03, 1.0), above(0.9, lit)), 1);
}`;
