import { LIGHT } from "./kit";

export const VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 corner;
layout(location = 1) in vec3 facing;
layout(location = 2) in float paint;
layout(location = 3) in vec4 stand;
layout(location = 4) in vec4 build;
uniform mat4 matrix;
uniform vec3 eye;
uniform vec3 north;
uniform vec3 east;
uniform vec3 lean;
uniform vec3 light;
uniform vec3 sun;
uniform bool isShadow;
out float lit;
out float day;
out float beyond;
flat out vec3 colour;

const vec3 LIGHT = vec3(${LIGHT.map((part) => part.toFixed(4))});

void main() {
  vec3 up = stand.xyz;
  vec3 right = normalize(cross(north, up) + 1e-4 * east);
  vec3 ahead = cross(up, right);
  float large = build.x;
  float c = cos(build.y);
  float s = sin(build.y);
  vec3 at = vec3(c * corner.x + s * corner.z, corner.y, c * corner.z - s * corner.x) * large;
  vec3 way = vec3(c * facing.x + s * facing.z, facing.y, c * facing.z - s * facing.x);
  float high = at.y + build.z;
  float ground = build.w;

  // As in the shaders of the Earth, whatever rises leans towards the top of the picture, but not at the edge of the globe.
  vec3 leaning = lean * smoothstep(0.0, 0.75, dot(up, normalize(eye - up)));
  vec3 along = isShadow ? 0.62 * normalize(up * dot(light, up) - light) : up + leaning;
  vec3 seen = up * (1.0 + ground) + leaning * ground + right * at.x - ahead * at.z + along * high;
  gl_Position = matrix * vec4(seen, 1);
  beyond = dot(seen, seen) - dot(eye, seen);
  lit = dot(way, LIGHT);
  day = dot(up, sun);

  colour = vec3(floor(paint / 65536.0), mod(floor(paint / 256.0), 256.0), mod(paint, 256.0)) / 255.0;
  // No two of a kind have quite the same colour, but snow is always white.
  float pale = smoothstep(0.7, 0.95, min(colour.r, min(colour.g, colour.b)));
  colour *= mix(mix(vec3(0.91, 0.95, 1.0), vec3(1.08, 1.04, 0.93), stand.w), vec3(1), pale);
  // Close to the ground there is less light, except on what lies flat on it, flies, or always is in full light.
  bool isLit = facing.y > 0.99 || build.z > 0.03 || dot(facing, LIGHT) > 0.999;
  colour *= isLit ? 1.0 : mix(0.86, 1.0, smoothstep(0.0, 0.4, corner.y));
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 middle;
uniform float outline;
uniform bool isShadow;
in float lit;
in float day;
in float beyond;
flat in vec3 colour;
out vec4 result;

float above(float limit, float value) {
  return clamp((value - limit) / max(fwidth(value), 1e-5) + 0.5, 0.0, 1.0);
}

void main() {
  // Behind the horizon, the globe hides everything that does not look over it.
  if (beyond > 0.0 && (isShadow || distance(gl_FragCoord.xy, middle) < outline)) discard;
  if (isShadow) {
    result = vec4(vec3(0.02, 0.07, 0.2) * 0.22, 0.22);
    return;
  }
  // Three tones and nothing in between. The shade is a little blue, but red on sand and warm rock, and that of white
  // things is not dark.
  float pale = smoothstep(0.55, 0.95, min(colour.r, min(colour.g, colour.b)));
  float warm = smoothstep(0.02, 0.18, colour.r - 0.5 * (colour.g + colour.b));
  vec3 shade = colour * mix(mix(vec3(0.6, 0.7, 0.82), vec3(0.76, 0.64, 0.66), warm), vec3(0.78, 0.86, 0.96), pale);
  vec3 seen = mix(shade, colour, 0.5 * above(-0.05, lit) + 0.5 * above(0.4, lit));
  result = vec4(seen * mix(vec3(0.66, 0.7, 0.95), vec3(1), 0.45 * above(-0.42, day) + 0.55 * above(-0.24, day)), 1);
}`;
