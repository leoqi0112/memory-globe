import { PAINTS } from "./meshes";

export const VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 corner;
layout(location = 1) in vec3 facing;
layout(location = 2) in float paint;
layout(location = 3) in vec3 place;
layout(location = 4) in vec3 build;
uniform mat4 matrix;
uniform vec3 eye;
uniform vec3 north;
uniform vec3 east;
uniform vec3 lean;
uniform vec3 light;
uniform vec3 sun;
uniform float ground;
uniform bool isShadow;
out float lit;
out float day;
out float beyond;
flat out int colours;

void main() {
  vec3 up = place;
  vec3 right = normalize(cross(north, up) + 1e-4 * east);
  vec3 ahead = cross(up, right);
  float large = build.x;
  float c = cos(build.y);
  float s = sin(build.y);
  vec3 at = vec3(c * corner.x + s * corner.z, corner.y, c * corner.z - s * corner.x) * large;
  vec3 way = vec3(c * facing.x + s * facing.z, facing.y, c * facing.z - s * facing.x);
  float high = at.y + build.z;

  // As in the shaders of the Earth, whatever rises leans towards the top of the picture, but not at the edge of the globe.
  vec3 leaning = lean * smoothstep(0.0, 0.75, dot(up, normalize(eye - up)));
  vec3 along = isShadow ? 0.62 * normalize(up * dot(light, up) - light) : up + leaning;
  vec3 seen = up * (1.0 + ground) + leaning * ground + right * at.x - ahead * at.z + along * high;
  gl_Position = matrix * vec4(seen, 1);
  beyond = dot(seen, seen) - dot(eye, seen);
  lit = dot(normalize(right * way.x + (up + leaning) * way.y - ahead * way.z), light);
  day = dot(up, sun);
  colours = 2 * int(paint);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 middle;
uniform float outline;
uniform bool isShadow;
uniform vec3 paints[${2 * PAINTS.length}];
in float lit;
in float day;
in float beyond;
flat in int colours;
out vec4 colour;

float above(float limit, float value) {
  return clamp((value - limit) / max(fwidth(value), 1e-5) + 0.5, 0.0, 1.0);
}

void main() {
  // Behind the horizon, the globe hides everything that does not look over it.
  if (beyond > 0.0 && (isShadow || distance(gl_FragCoord.xy, middle) < outline)) discard;
  if (isShadow) {
    colour = vec4(vec3(0.02, 0.07, 0.2) * 0.22, 0.22);
    return;
  }
  // Two colours and nothing in between. Clouds let more light through.
  vec3 seen = mix(paints[colours + 1], paints[colours], above(colours == ${2 * PAINTS.indexOf("cloud")} ? -0.1 : 0.22, lit));
  colour = vec4(seen * mix(vec3(0.66, 0.7, 0.95), vec3(1), above(-0.3, day)), 1);
}`;
