import { LIGHT } from "./kit";
import { DEPTHS, HEIGHTS } from "./stands";

/** What is drawn of a landmark, one after the other. */
export const PASS = { edge: 0, groundShadow: 1, body: 2, shadow: 3 };

/**
 * A landmark is seen a little from above, and stands upright wherever it is on the globe. Its place and its size are in
 * pixels of the page.
 */
export const VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 corner;
layout(location = 1) in vec3 facing;
layout(location = 2) in float paint;
uniform vec2 window;
uniform vec2 foot;
uniform vec2 shift;
uniform vec2 size;
uniform vec2 turn;
uniform vec2 tilt;
uniform vec2 slice;
uniform int pass;
out float lit;
out float high;
flat out float glow;
flat out vec3 colour;

const vec3 LIGHT = vec3(${LIGHT.map((part) => part.toFixed(4))});
/** Where the shadow of something that is one high ends: to the right and towards us. */
const vec2 FALL = vec2(0.42, 0.36);

vec3 turned(vec3 a) {
  return vec3(turn.x * a.x + turn.y * a.z, a.y, turn.x * a.z - turn.y * a.x);
}

void main() {
  vec3 at = turned(corner);
  high = corner.y;
  // Its shadow lies on its own ground, and the one of its ground on the globe.
  if (pass == ${PASS.shadow}) at = vec3(at.x + FALL.x * at.y, 0.013, at.z + FALL.y * at.y);
  if (pass == ${PASS.groundShadow}) at = vec3(at.x + 1.3 * FALL.x * (at.y + 0.105), -0.105, at.z + 2.0 * FALL.y * (at.y + 0.105));
  vec2 seen = vec2(at.x * size.x, ${HEIGHTS} * at.y * size.y - ${DEPTHS} * at.z * size.x);
  vec2 place = foot + shift + vec2(tilt.x * seen.x + tilt.y * seen.y, tilt.y * seen.x - tilt.x * seen.y);
  // Each of them has a slice of the depth for itself, so that none stands inside another one.
  float near = clamp(0.5 * (${DEPTHS} * at.y + ${HEIGHTS} * at.z), -1.0, 1.0);
  gl_Position = vec4(2.0 * place.x / window.x - 1.0, 1.0 - 2.0 * place.y / window.y, slice.x - slice.y * near, 1);
  lit = dot(turned(facing), LIGHT);

  // Whatever shines at night has a colour below zero.
  glow = paint < 0.0 ? 1.0 : 0.0;
  float code = abs(paint);
  colour = vec3(floor(code / 65536.0), mod(floor(code / 256.0), 256.0), mod(code, 256.0)) / 255.0;
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform int pass;
uniform float day;
in float lit;
in float high;
flat in float glow;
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
  if (pass == ${PASS.shadow} || pass == ${PASS.groundShadow}) {
    if (pass == ${PASS.shadow} && high < 0.02) discard;
    result = vec4(vec3(0.02, 0.07, 0.2) * 0.24, 0.24);
    return;
  }
  // Three tones and a gleam. The shade is a little blue, and that of white things is not dark.
  float pale = smoothstep(0.55, 0.95, min(colour.r, min(colour.g, colour.b)));
  vec3 shade = colour * mix(vec3(0.6, 0.66, 0.82), vec3(0.76, 0.83, 0.95), pale);
  vec3 seen = mix(shade, colour, 0.5 * above(-0.02, lit) + 0.5 * above(0.42, lit));
  seen = mix(seen, min(seen * 1.06 + 0.03, 1.0), above(0.9, lit));
  vec3 night = glow > 0.5 ? min(colour * 1.1, 1.0) : seen * vec3(0.66, 0.7, 0.95);
  result = vec4(mix(night, seen, day), 1);
}`;
