import type { CustomLayerInterface } from "maplibre-gl";
import { drawnOf, type Plane, sightOf } from "./planes";
import { readColour, shaderLayer } from "./shader-layer";
import type { Viewpoint } from "./view";

/** How many straight pieces an arc is made of. */
const PIECES = 64;

/**
 * How much of a planned route one dash and one gap take up, in radians. As the globe grows, this is halved again and
 * again, so that they are never shorter than this many pixels, and never twice as long.
 */
const DASH = 0.14;
const SHORTEST_DASH = 20;

/** How far the glow reaches to both sides, compared with how thick the light itself is. */
const REACH = 5.5;

const VERTEX = `#version 300 es
uniform mat4 matrix;
uniform vec2 window;
uniform vec3 camera;
uniform vec3 start;
uniform vec3 ahead;
uniform vec3 left;
uniform float angle;
uniform float rise;
uniform float bow;
uniform float reach;
uniform float size;
out float along;
out float off;
out float beyond;
out float steady;

vec3 arc(float t) {
  float hump = 4.0 * t * (1.0 - t);
  return normalize(cos(angle * t) * start + sin(angle * t) * ahead + bow * hump * left) * (1.0 + rise * hump);
}

/** In dots from the middle of the window. */
vec2 seen(vec3 place) {
  vec4 at = matrix * vec4(place, 1);
  return at.xy / at.w * window * 0.5;
}

void main() {
  along = float(gl_VertexID / 2) / ${PIECES}.0;
  vec3 place = arc(along);
  vec2 here = seen(place);
  vec2 way = normalize(seen(arc(along + 0.005)) - seen(arc(along - 0.005)));
  // Beyond the edge of the globe it can come straight towards us and turn back. It would fan out there, so it fades away.
  vec2 before = here - seen(arc(along - 0.03));
  vec2 after = seen(arc(along + 0.03)) - here;
  float moved = length(before + after) / (0.06 * angle * size);
  steady = smoothstep(0.1, 0.8, dot(normalize(before), normalize(after))) * smoothstep(0.1, 0.45, moved);
  // Two corners for each step along the line.
  off = gl_VertexID % 2 == 0 ? -reach : reach;
  // Above zero when it is further away than the edge of the globe.
  beyond = dot(place, place) - dot(camera, place);
  gl_Position = vec4((here + vec2(way.y, -way.x) * off) / window * 2.0, 0, 1);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 middle;
uniform float radius;
uniform vec3 glow;
uniform float width;
uniform float reach;
uniform float drawn;
uniform float span;
uniform float dashes;
uniform float opening;
uniform float gap;
uniform float plane;
in float along;
in float off;
in float beyond;
in float steady;
out vec4 colour;

/** 1 inside and 0 outside, with an edge that is one dot soft. */
float within(float limit, float distance) {
  return clamp(limit - distance + 0.5, 0.0, 1.0);
}

/** The thin light and the glow around it, this far beyond the end of a dash. */
vec2 lit(float past) {
  float far = length(vec2(off, past)) / width;
  return vec2(0.9 * exp(-2.4 * far * far), 0.72 * exp(-0.42 * far * far) + 0.3 * exp(-0.1 * far * far));
}

void main() {
  vec2 shine = lit(0.0);
  if (dashes > 0.0) {
    // Counted from the middle of the leg, so that dashes are as long on all of them.
    float at = (along - 0.5) * dashes;
    float dots = 1.0 / length(vec2(dFdx(at), dFdy(at)));
    float room = min(gap, 0.4 * dots);
    float past = max(0.0, room - abs(fract(at + 0.5) - 0.5) * dots);
    float past_middle = max(0.0, room - abs(fract(at) - 0.5) * dots);
    shine = mix(lit(past), lit(max(past, past_middle)), opening);
  }

  // It is brightest right behind the plane, like the tail of a comet, and fainter ahead of it. At both ends it fades away,
  // but most of it can be seen even between two cities that are close together.
  float behind = plane - along;
  float tail = plane < 0.0 ? 0.0 : behind > 0.0 ? exp(-3.2 * behind) : exp(40.0 * behind);
  float ends = mix(0.35, 1.0, smoothstep(0.0, 1.0, min(along, 1.0 - along) * span / min(34.0, 0.3 * span)));
  shine *= ends * steady * mix(0.62, 1.0, tail);

  // A thin bright light in an aqua glow. Both let the Earth shine through.
  float light = shine.x;
  float halo = shine.y * smoothstep(reach, 0.6 * reach, abs(off));
  float visible = beyond > 0.0 ? 1.0 - within(radius, distance(gl_FragCoord.xy, middle)) : 1.0;
  visible *= step(along, drawn);
  vec4 aqua = vec4(glow, 1) * halo;
  vec4 white = vec4(mix(glow, vec3(1), 0.62 + 0.3 * tail), 1) * light;
  colour = (white + aqua * (1.0 - light)) * visible;
}`;

const clamp = (value: number, least: number, most: number) => Math.min(Math.max(value, least), most);

/** The routes: streaks of light, whole for trips that were made and in dashes for those to come. */
export function routeLayer(
  viewpoint: () => Viewpoint,
  planesAt: (now: number) => Plane[],
  colour: (name: string) => string,
): CustomLayerInterface {
  const glow = readColour(colour("route"));

  return shaderLayer("routes", VERTEX, FRAGMENT, ({ gl, density, matrix, set }) => {
    const now = performance.now();
    const { x, y, radius, size, camera, height } = viewpoint();
    const width = clamp(1.7 + size * 0.0013, 2.1, 3.5) * density;

    // Safari shows nothing of a light without an opacity, so each of them has as much of it as its brightest colour.
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    set("matrix", matrix);
    set("window", [gl.drawingBufferWidth, gl.drawingBufferHeight]);
    set(
      "camera",
      camera.map((value) => value * (1 + height)),
    );
    set("middle", [x * density, gl.drawingBufferHeight - y * density]);
    set("radius", (radius + 3) * density);
    set("glow", glow);
    set("size", size * density);
    set("width", width);
    set("reach", width * REACH);
    set("gap", 1.6 * width + 2 * density);

    const halvings = Math.max(0, Math.log2((size * DASH) / SHORTEST_DASH));
    // Before the dashes are halved, each of them grows dark in the middle, so that nothing jumps.
    set("opening", clamp((halvings % 1) * 5 - 4, 0, 1));

    for (const plane of planesAt(now)) {
      const sight = sightOf(plane, now);
      for (const [i, leg] of plane.route.legs.entries()) {
        set("start", leg.start);
        set("ahead", leg.ahead);
        set("left", leg.left);
        set("angle", leg.angle);
        set("rise", leg.rise * Math.min(1, height));
        set("bow", leg.bow);
        set("span", leg.angle * size);
        set("drawn", drawnOf(plane, i, now));
        set("plane", sight?.leg === i ? sight.along : -1);
        set("dashes", plane.route.isPlanned ? (leg.angle / DASH) * 2 ** Math.floor(halvings) : 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 2 * PIECES + 2);
      }
    }
  });
}
