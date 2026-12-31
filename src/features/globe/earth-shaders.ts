/** One triangle that covers the whole picture. */
export const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1);
}`;

/**
 * Follows the ray through each dot to the top of the land, and from there down to the sea. That is how the land gets sides,
 * although the globe has no corners of its own.
 */
export const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 middle;
uniform float density;
uniform float size;
uniform float height;
uniform float slab;
uniform float seconds;
uniform vec3 camera;
uniform vec3 east;
uniform vec3 north;
uniform vec3 lean;
uniform vec3 sun;
uniform sampler2D map;
out vec4 colour;

const float PI = 3.141592653589793;

vec3 rgb(int code) {
  return vec3(code >> 16 & 255, code >> 8 & 255, code & 255) / 255.0;
}

/** 0 below the limit and 1 above it, with an edge that is one dot wide. */
float above(float limit, float value) {
  return clamp((value - limit) / max(fwidth(value), 1e-5) + 0.5, 0.0, 1.0);
}

/** Where a ray from the camera first comes this close to the middle of the globe, or the nearest it gets to that. */
vec3 meet(vec3 eye, vec3 ray, float radius) {
  float along = dot(ray, ray);
  float across = dot(eye, ray);
  float rest = across * across - along * (dot(eye, eye) - radius * radius);
  return normalize(eye - ray * (across + sqrt(max(rest, 0.0))) / along);
}

/** How large the outline of a globe with this radius looks, in pixels. */
float outlineOf(float radius) {
  float far = 1.0 + height;
  return size * height * radius / sqrt(far * far - radius * radius);
}

/** Where a place lies on the map. */
vec2 onMap(vec3 place) {
  return vec2(atan(place.x, place.z) / (2.0 * PI) + 0.5, 0.5 - asin(clamp(place.y, -1.0, 1.0)) / PI);
}

/**
 * How far it is to the coast, in kilometres. It is above zero on land. scripts/pack-earth.mjs tells what the colours of the
 * map stand for.
 */
float shoreOf(vec3 found) {
  float share = (found.g * 2.0 - 1.0) * 400.0 / 520.0;
  return share * 120.0 / max(1.0 - abs(share), 1e-3);
}

/** What grows there, in flat colours. */
vec3 groundAt(vec3 place, vec3 found, float shore) {
  float climate = found.b;
  vec3 dry = mix(rgb(0xf4c55f), rgb(0xd0d65a), above(0.41, climate));
  vec3 green = mix(rgb(0x92d650), rgb(0x5dbb4b), above(0.905, climate));
  vec3 warm = mix(dry, green, above(0.6, climate));
  vec3 cold = mix(rgb(0xb4cfa6), rgb(0x79c06a), above(0.66, climate));
  // The north begins along a wavy line.
  float around = atan(place.x, place.z);
  float polar = above(0.9, abs(place.y) + 0.014 * sin(9.0 * around) + 0.009 * sin(23.0 * around + 1.0));
  vec3 land = mix(warm, cold, polar);
  land = mix(land, rgb(0xb7a17f), above(0.52, found.r));
  land = mix(rgb(0xffe8a8), land, above(9.0 + 5000.0 / size, shore));
  return mix(rgb(0xf6fbff), land, above(0.13, climate));
}

void main() {
  vec2 from = (gl_FragCoord.xy - middle) / density;
  float far = length(from);
  vec3 eye = camera * (1.0 + height);
  vec3 ray = -camera + (from.x * east + from.y * north) / (size * height);

  // The sea lies a little further down in the picture, as if the globe was seen at an angle. At its edge everything is upright.
  vec3 top = meet(eye, ray, 1.0);
  vec3 down = lean * smoothstep(0.0, 0.75, dot(top, normalize(eye - top))) * slab;
  vec3 bottom = meet(eye + down, ray, 1.0 - slab);

  vec2 stepX = dFdx(onMap(top));
  vec2 stepY = dFdy(onMap(top));
  // From one edge of the map to the other it is only a small step on the globe.
  stepX.x -= round(stepX.x);
  stepY.x -= round(stepY.x);
  vec3 high = textureGrad(map, onMap(top), stepX, stepY).rgb;
  float shore = shoreOf(high);
  float away = -shoreOf(textureGrad(map, onMap(bottom), stepX, stepY).rgb);

  // ---- The sea, in bands around every coast. Their width grows more slowly than the globe.
  float wide = size / 6371.0 * pow(400.0 / size, 0.55);
  float band = away * wide;
  vec3 seen = mix(rgb(0x5bd4f2), rgb(0x2fb0ea), above(5.5, band));
  // Far out the map is almost flat, so its small mistakes would show as spots, unless it is read a little blurred.
  seen = mix(seen, rgb(0x1e97dc), above(15.0, -shoreOf(textureLod(map, onMap(bottom), 3.0).rgb) * wide));
  // Broken lines of foam run towards the beach.
  float broken = sin(bottom.x * 71.0 + 3.0) + sin(bottom.y * 83.0) + sin(bottom.z * 67.0 + 1.0);
  for (float i = 0.0; i < 2.0; i++) {
    float way = fract(seconds * 0.09 + i * 0.5);
    float line = abs(band - mix(8.5, 1.5, way));
    float strength = smoothstep(0.0, 0.3, way);
    seen = mix(seen, vec3(1), 0.85 * strength * above(-0.75 * strength, -line) * above(0.35, broken * (i * 2.0 - 1.0)));
  }
  seen = mix(vec3(1), seen, above(1.4, band));

  // ---- The land, with its side below
  float isIce = 1.0 - above(0.13, high.b);
  seen = mix(seen, mix(rgb(0xc48a52), rgb(0xa9cdef), isIce), above(0.0, -away));
  float isLand = above(0.0, shore) * above(0.0, outlineOf(1.0) - far);
  seen = mix(seen, groundAt(top, high, shore), isLand);

  // ---- The far side from the sun lies in the shade
  seen *= mix(vec3(0.66, 0.7, 0.95), vec3(1), above(-0.3, dot(top, sun)));

  // ---- Around the globe there are two rings of light
  float edge = outlineOf(1.0 - slab);
  float ring = 0.3 * above(0.0, edge * 1.03 - far) + 0.22 * above(0.0, edge * 1.065 - far);
  colour = mix(vec4(rgb(0x4fb2ff), 1) * ring, vec4(seen, 1), max(isLand, above(0.0, edge - far)));
}`;
