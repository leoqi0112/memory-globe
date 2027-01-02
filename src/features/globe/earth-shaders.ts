import { CUBE } from "./noise";

/** One triangle that covers the whole picture. */
export const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1);
}`;

/**
 * How much lower small islands lie than other land, as a share of its height. If they were as high, they would look like
 * pegs, and small lakes like holes. `around` is how far it is to the coast on average around there, in kilometres.
 */
export const LOWERED = `
float lowered(float around) {
  return 0.7 - 0.7 * smoothstep(-17.0, -1.0, around);
}`;

/**
 * Follows the ray through each dot to the top of the land, and from there down to the sea. That is how the land gets sides,
 * although the globe has no corners of its own.
 */
export const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler3D;
uniform vec2 middle;
uniform float density;
uniform float size;
uniform float height;
uniform float slab;
uniform float detail;
uniform float seconds;
uniform vec3 camera;
uniform vec3 east;
uniform vec3 north;
uniform vec3 lean;
uniform vec3 sun;
uniform sampler2D coast;
uniform sampler2D ground;
uniform sampler2D tiles;
uniform sampler3D noise;
out vec4 colour;

const float PI = 3.141592653589793;
${LOWERED}

vec3 rgb(int code) {
  return vec3(code >> 16 & 255, code >> 8 & 255, code & 255) / 255.0;
}

/**
 * 0 below the limit and 1 above it, with an edge that is one dot wide. Where the value hardly changes from one dot to the
 * next, the edge is softer and covers this much of it, or it would be frayed.
 */
float above(float limit, float value, float least) {
  return clamp((value - limit) / max(fwidth(value), least) + 0.5, 0.0, 1.0);
}
float above(float limit, float value) {
  return above(limit, value, 1e-5);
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

/** scripts/pack-earth.mjs tells how the shades of its maps stand for kilometres. */
float kilometres(float shade, float middling) {
  float share = (shade * 2.0 - 1.0) / 1.3;
  return share * middling / max(1.0 - abs(share), 1e-3);
}

/** How far it is to the coast, in kilometres. It is above zero on land. */
float shoreAt(vec2 at, vec2 stepX, vec2 stepY) {
  float far = kilometres(textureGrad(coast, at, stepX, stepY).r, 120.0);
  if (detail == 0.0) return far;
  float close = kilometres(textureGrad(tiles, at, stepX, stepY).r, 40.0);
  // Of what is further away, only the other map knows the distance.
  return mix(far, mix(close, far, smoothstep(70.0, 120.0, abs(close))), detail);
}

/** How far it is to the coast on average around there. In a small lake it is still far, and on a small island there is none. */
float aroundAt(vec3 place, float level) {
  return kilometres(textureLod(coast, onMap(place), level).r, 120.0);
}

/** Four pixels of the ground in a row, each with its share. The map goes on from its right edge to its left one. */
vec3 rowOf(ivec2 from, vec4 share, int level) {
  ivec2 many = textureSize(ground, level);
  ivec4 x = (from.x + ivec4(0, 1, 2, 3)) & (many.x - 1);
  int y = clamp(from.y, 0, many.y - 1);
  return share.x * texelFetch(ground, ivec2(x.x, y), level).rgb + share.y * texelFetch(ground, ivec2(x.y, y), level).rgb +
    share.z * texelFetch(ground, ivec2(x.z, y), level).rgb + share.w * texelFetch(ground, ivec2(x.w, y), level).rgb;
}

/** How much each of four pixels counts for a place that lies this far between the middle two, on a smooth curve. */
vec4 sharesOf(float b) {
  float a = 1.0 - b;
  return vec4(a * a * a, 4.0 - 3.0 * b * b * (2.0 - b), 4.0 - 3.0 * a * a * (2.0 - a), b * b * b) / 6.0;
}

/**
 * The ground without its steps: from close by, its 256 shades and its pixels can be seen wherever it changes slowly. So this
 * is a smooth curve through sixteen pixels of a smaller version of the map. Level 1 is half its size, and level 2 a quarter.
 * Graphics chips round what they blend on their own, and that can be seen as well.
 */
vec3 smoothly(vec2 at, int level) {
  vec2 spot = at * vec2(textureSize(ground, level)) - 0.5;
  ivec2 from = ivec2(floor(spot)) - 1;
  vec4 x = sharesOf(fract(spot.x));
  vec4 y = sharesOf(fract(spot.y));
  return y.x * rowOf(from, x, level) + y.y * rowOf(from + ivec2(0, 1), x, level) +
    y.z * rowOf(from + ivec2(0, 2), x, level) + y.w * rowOf(from + ivec2(0, 3), x, level);
}

/** Four layers of irregular patterns, all from 0 to 1. The higher the number, the smaller they are. */
vec4 patterns(vec3 place, float often) {
  return textureLod(noise, place * often, max(log2(${CUBE}.0 * often / (size * density)), 0.0));
}

/** What grows there and how high it lies, in flat colours with ragged borders. */
vec3 landAt(vec3 place, vec3 found, float shore) {
  vec4 broad = patterns(place, 2.3);
  vec4 fine = patterns(place, 8.7);
  float ragged = (broad.r - 0.5) + 0.55 * (fine.g - 0.5);
  // Most of the patches are only a little lighter or darker than what is around them.
  float light = above(0.56, 0.6 * broad.g + 0.4 * fine.r);
  float dark = above(0.6, 1.0 - 0.55 * broad.g - 0.45 * fine.g);

  float climate = found.b + 0.13 * ragged;
  vec3 desert = mix(mix(rgb(0xf4c661), rgb(0xfad883), light), rgb(0xecb552), dark);
  vec3 steppe = mix(mix(rgb(0xd3d160), rgb(0xe2dc78), light), rgb(0xbfc653), dark);
  vec3 meadow = mix(mix(rgb(0x97d654), rgb(0xabe066), light), rgb(0x82c94c), dark);
  vec3 woods = mix(mix(rgb(0x66c04e), rgb(0x79cb58), light), rgb(0x52b047), dark);
  vec3 warm = mix(mix(mix(desert, steppe, above(0.4, climate)), meadow, above(0.58, climate)), woods, above(0.88, climate));
  vec3 moss = mix(mix(rgb(0xb5cf9f), rgb(0xc8dcb3), light), rgb(0xa3c18e), dark);
  vec3 taiga = mix(mix(rgb(0x7cc06c), rgb(0x8dcb79), light), rgb(0x69b161), dark);
  vec3 cold = mix(moss, taiga, above(0.66, climate));
  vec3 land = mix(warm, cold, above(0.895, abs(place.y) + 0.07 * ragged));

  // High up there are first bare slopes, then rocks, and on the highest there is snow. In the north all of that begins lower.
  float high = found.r * 2.0 - 1.0;
  high = max(high, 0.0) * high * 6500.0 + 900.0 * ragged;
  float polar = place.y * place.y;
  land = mix(land, mix(land, rgb(0xc9b07a), 0.62), above(1250.0 - 700.0 * polar, high));
  land = mix(land, mix(rgb(0xb9a58c), rgb(0xc8b69c), light), above(2700.0 - 1900.0 * polar, high));

  // Every slope that faces the light is a little lighter, and those behind it are darker, in steps.
  float slope = found.g * 2.0 - 1.0 + 0.1 * ragged;
  land = mix(land, land * 1.05 + vec3(0.06, 0.055, 0.02), 0.75 * above(0.13, slope) + 0.25 * above(0.42, slope));
  land *= mix(vec3(1), vec3(0.87, 0.88, 0.93), above(0.13, -slope));
  land *= mix(vec3(1), vec3(0.84, 0.86, 0.95), above(0.42, -slope));

  // Ice and snow
  vec3 ice = mix(rgb(0xf7fbff), rgb(0xe6f1fc), max(above(0.12, -slope), 0.6 * dark));
  ice = mix(ice, rgb(0xcfe2f7), above(0.4, -slope));
  land = mix(land, ice, above(6300.0 - 5300.0 * polar * polar, high));
  land = mix(ice, land, above(0.13, climate));

  // Where it meets the water there is a beach, wide in the tropics and narrow in the north, and none below the ice.
  float inland = shore * size / 6371.0;
  float wide = mix(2.6, 1.2, smoothstep(0.35, 0.8, abs(place.y))) + 2.4 * (broad.g - 0.5);
  vec3 sand = mix(rgb(0xffe9ab), rgb(0xe3d9b8), smoothstep(0.6, 0.85, abs(place.y)));
  float beach = (1.0 - above(wide * (0.7 + 0.5 * detail), inland)) * above(0.13, climate);
  return mix(land, sand, beach);
}

/** The side of the land. It is seen from its top, which is 0, down to the water, which is 1. */
vec3 sideAt(vec3 place, vec3 found, float down) {
  vec4 fine = patterns(place, 11.0);
  float ragged = fine.r - 0.5;
  float dry = 1.0 - above(0.5, found.b);
  vec3 earth = mix(rgb(0xb77d4c), rgb(0xd29c58), dry);
  earth = mix(earth, earth * vec3(0.84, 0.82, 0.86), above(0.52 + 0.3 * ragged, down));
  // The grass hangs over its edge.
  earth = mix(mix(rgb(0x57a83f), rgb(0xe2b45a), dry), earth, above(0.2 + 0.34 * (fine.b - 0.4), down));
  vec3 ice = mix(rgb(0xc3dcf6), rgb(0x9cc3ec), above(0.45 + 0.4 * ragged, down));
  return mix(ice, earth, above(0.13, found.b));
}

/** The sea is a stack of blues: the deeper it is, the darker. The first layer of the ground tells how deep. */
vec3 seaAt(vec3 place, float shade, float away) {
  // Its bands are measured in pixels, but they grow more slowly than the globe.
  float band = away * size / 6371.0 * pow(400.0 / size, 0.55);
  vec4 broad = patterns(place + vec3(0.0, 0.0012 * seconds, 0.0), 2.1);
  vec4 drift = patterns(place + vec3(0.0011 * seconds, 0.0, 0.0008 * seconds), 6.3);
  float ragged = (broad.r - 0.5) + 0.5 * (drift.g - 0.5);
  float warm = 1.0 - smoothstep(0.35, 0.62, abs(place.y) + 0.12 * ragged);

  // The map keeps the square root of the depth, so that shallow water has more shades.
  float deep = max(1.0 - 2.0 * shade, 0.0) + 0.1 * ragged;
  vec3 seen = mix(rgb(0x45c4ee), rgb(0x2fb0ea), above(0.23, deep, 2.5e-4));
  seen = mix(seen, rgb(0x249fe0), above(0.6, deep, 2.5e-4));
  seen = mix(seen, rgb(0x1b90d5), above(0.79, deep, 2.5e-4));
  seen = mix(seen, rgb(0x1682c8), above(0.9, deep, 2.5e-4));
  // Close to every coast the ground shines through.
  vec3 shallow = mix(rgb(0x74d3f2), rgb(0x5fe0dd), warm);
  seen = mix(shallow, seen, above(6.4 + 5.0 * ragged, band));
  vec3 shoal = mix(rgb(0xa5e5f5), rgb(0x9df0e2), warm);
  seen = mix(shoal, seen, above(2.9 + 3.0 * ragged, band));

  // Further out there are patches of lighter water, as if the wind had touched it.
  float wind = 0.6 * broad.g + 0.4 * drift.r;
  seen = mix(seen, seen * 1.06 + 0.02, above(0.57, wind, 1e-3) * smoothstep(8.0, 14.0, band));
  if (band > 14.0) return seen;

  // Light plays on the ground, in a net that never looks the same for long.
  vec4 net = patterns(place + vec3(0.0, 0.004 * seconds, 0.003 * seconds), 5.0 + 6.0 * detail);
  float lines = 1.0 - above(0.05, net.a - 0.12 * (drift.r - 0.5));
  seen = mix(seen, vec3(1), 0.3 * lines * (1.0 - smoothstep(3.0, 9.0, band)) * smoothstep(0.42, 0.6, broad.g));
  // Broken lines of foam run towards the beach.
  for (float i = 0.0; i < 2.0; i++) {
    float way = fract(seconds * 0.07 + i * 0.5);
    float line = abs(band + 4.0 * (drift.g - 0.5) - mix(8.0, 1.5, way));
    float strength = smoothstep(0.0, 0.3, way) * smoothstep(0.35, 0.55, i < 1.0 ? drift.b : 1.0 - drift.b);
    seen = mix(seen, vec3(1), 0.85 * smoothstep(0.1, 0.5, strength) * above(-0.55 * strength, -line));
  }
  return mix(vec3(1), seen, above(0.8 + 1.5 * (drift.r - 0.4), band));
}

void main() {
  vec2 from = (gl_FragCoord.xy - middle) / density;
  float far = length(from);
  float edge = outlineOf(1.0 - slab);
  // The outlines come first. Once some dots have nothing more to do, their neighbours can no longer tell how wide a dot is.
  float isGlobe = above(0.0, edge - far);
  float isHighEnough = above(0.0, outlineOf(1.0) - far);
  // Around the globe there are two rings of light, and then there is nothing.
  float ring = 0.3 * above(0.0, edge * 1.03 - far) + 0.22 * above(0.0, edge * 1.065 - far);
  if (ring == 0.0) {
    colour = vec4(0);
    return;
  }
  vec3 eye = camera * (1.0 + height);
  vec3 ray = -camera + (from.x * east + from.y * north) / (size * height);

  // The sea lies a little further down in the picture, as if the globe was seen at an angle. At its edge everything is upright.
  vec3 top = meet(eye, ray, 1.0);
  vec3 down = lean * smoothstep(0.0, 0.75, dot(top, normalize(eye - top))) * slab;
  vec3 bottom = meet(eye + down, ray, 1.0 - slab);

  vec2 topAt = onMap(top);
  vec2 stepX = dFdx(topAt);
  vec2 stepY = dFdy(topAt);
  // From one edge of the map to the other it is only a small step on the globe.
  stepX.x -= round(stepX.x);
  stepY.x -= round(stepY.x);
  float shore = shoreAt(topAt, stepX, stepY);
  float away = -shoreAt(onMap(bottom), stepX, stepY);
  float deep = slab * 6371.0;
  float start = 0.0;
  float end = 1.0;
  float lake = 0.0;
  if (min(abs(shore), abs(away)) < 4.0 * deep) {
    float around = max(aroundAt(top, 3.0), aroundAt(bottom, 3.0));
    start = lowered(around);
    top = meet(eye + start * down, ray, 1.0 - start * slab);
    shore = shoreAt(onMap(top), stepX, stepY);
    lake = smoothstep(24.0, 50.0, around);
    if (lake > 0.0) {
      // The end of a narrow bay is no lake: the open sea is not far from there.
      lake *= smoothstep(40.0, 75.0, aroundAt(bottom, 5.0));
      end = 1.0 - 0.65 * lake;
      bottom = meet(eye + end * down, ray, 1.0 - end * slab);
      away = -shoreAt(onMap(bottom), stepX, stepY);
    }
  }

  // On its way from there down to the water, the ray may meet the side of the land. It always goes on by as much as it is
  // away from the coast, so that it does not even miss a small island.
  float way = 6371.0 * distance(top, bottom);
  float side = -away;
  float depth = 1.0;
  if (shore < 0.0 && away - shore < 1.4 * way) {
    float at = 0.0;
    float before = shore;
    for (int i = 0; i < 9 && at < 1.0; i++) {
      float last = at;
      at = min(at + max(abs(before) / way, 0.12), 1.0);
      float share = mix(start, end, at);
      float here = at < 1.0 ? shoreAt(onMap(meet(eye + share * down, ray, 1.0 - share * slab)), stepX, stepY) : -away;
      if (depth == 1.0 && here > 0.0) depth = mix(last, at, before / (before - here));
      side = max(side, here);
      before = here;
    }
  }

  float isLand = above(0.0, shore) * isHighEnough;
  // From one cliff to another one behind it, this distance jumps. So it is the one at the water that tells how wide a dot is.
  float isSide = clamp(side / max(fwidth(away), 1e-5) + 0.5, 0.0, 1.0);
  // What is hidden is not worked out, except for a few dots next to it: their neighbours need to know about them.
  float beside = 3.0 * 6371.0 / size;
  float reach = beside + 2.0 * fwidth(shore);
  float below = beside + 2.0 * fwidth(away);
  vec3 seen = vec3(0);
  if (shore < reach || far > outlineOf(1.0) - 3.0) {
    vec2 at = onMap(bottom);
    float shade = detail < 1.0 ? textureGrad(ground, at, stepX, stepY).r : 0.0;
    if (detail > 0.0) shade = mix(shade, smoothly(at, 2).r, detail);
    seen = seaAt(bottom, shade, away);
    // A small lake looks like the rivers that flow through it.
    seen = mix(seen, rgb(0x6bd4f7), lake);
  }
  if (max(shore, side) > -max(reach, below)) {
    vec2 at = onMap(top);
    vec3 high = textureGrad(ground, at, stepX, stepY).rgb;
    // The light on the mountains stays as it is.
    if (detail > 0.0) high.rb = mix(high.rb, smoothly(at, 1).rb, detail);
    if (shore < reach) seen = mix(seen, sideAt(top, high, mix(start, 1.0, depth)), isSide);
    if (shore > -reach) seen = mix(seen, landAt(top, high, shore), isLand);
  }

  // ---- The far side from the sun lies in the shade
  float light = dot(top, sun);
  seen *= mix(vec3(0.66, 0.7, 0.95), vec3(1), 0.45 * above(-0.42, light) + 0.55 * above(-0.24, light));

  colour = mix(vec4(rgb(0x4fb2ff), 1) * ring, vec4(seen, 1), max(isLand, isGlobe));
}`;
