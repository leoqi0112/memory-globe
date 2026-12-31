import type { CustomLayerInterface } from "maplibre-gl";
import { drawPicture } from "./marks";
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
uniform bool flying;
uniform bool shadow;
uniform float reach;
uniform float drawn;
out float along;
out vec2 off;
out float beyond;

vec3 arc(float t) {
  float hump = 4.0 * t * (1.0 - t);
  vec3 ground = normalize(cos(angle * t) * start + sin(angle * t) * ahead + bow * hump * left);
  return shadow ? ground : ground * (1.0 + rise * hump);
}

/** In dots from the middle of the window. */
vec2 seen(vec3 place) {
  vec4 at = matrix * vec4(place, 1);
  return at.xy / at.w * window * 0.5;
}

void main() {
  along = flying ? drawn : float(gl_VertexID / 2) / ${PIECES}.0;
  vec3 place = arc(along);
  vec2 way = normalize(seen(arc(along + 0.005)) - seen(arc(along - 0.005)));
  vec2 right = vec2(way.y, -way.x);
  // Two corners for each step along the line, or the four corners of the plane's picture.
  float side = gl_VertexID % 2 == 0 ? -1.0 : 1.0;
  float front = flying ? (gl_VertexID / 2 == 0 ? 1.0 : -1.0) : 0.0;
  off = flying ? vec2(side, -front) * 0.5 + 0.5 : vec2(side * reach, 0);
  // Above zero when it is further away than the edge of the globe.
  beyond = dot(place, place) - dot(camera, place);
  // The light comes from the upper left.
  vec2 aside = shadow ? vec2(0.4, -0.5) * reach : vec2(0);
  gl_Position = vec4((seen(place) + aside + (right * side + way * front) * reach) / window * 2.0, 0, 1);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 middle;
uniform float radius;
uniform bool flying;
uniform bool shadow;
uniform sampler2D picture;
uniform vec3 edge;
uniform vec3 line;
uniform float width;
uniform float border;
uniform float drawn;
uniform float dashes;
uniform float opening;
uniform float gap;
in float along;
in vec2 off;
in float beyond;
out vec4 colour;

/** 1 inside and 0 outside, with an edge that is one dot soft. */
float within(float limit, float distance) {
  return clamp(limit - distance + 0.5, 0.0, 1.0);
}

void main() {
  float visible = beyond > 0.0 ? 1.0 - within(radius, distance(gl_FragCoord.xy, middle)) : 1.0;
  if (flying) {
    colour = texture(picture, off) * visible;
    if (shadow) colour = vec4(0, 0, 0, colour.a * 0.32);
    return;
  }

  // How far it is to the end of the dash. Counted from the middle of the leg, so that dashes are as long on all of them.
  float past = 0.0;
  if (dashes > 0.0) {
    float at = (along - 0.5) * dashes;
    float dots = 1.0 / length(vec2(dFdx(at), dFdy(at)));
    float room = min(gap, 0.4 * dots);
    float whole = abs(fract(at + 0.5) - 0.5) * dots;
    float half_way = abs(fract(at) - 0.5) * dots;
    past = max(0.0, max(room - whole, room * opening - half_way));
  }
  float far = length(vec2(off.x, past));
  float painted = within(width * 0.5 + border, far) * step(along, drawn);
  colour = vec4(mix(edge, line, within(width * 0.5, far)), 1) * painted * visible;
}`;

/** The routes: arcs with a white edge, whole for trips that were made and dashed for those to come. */
export function routeLayer(
  viewpoint: () => Viewpoint,
  planesAt: (now: number) => Plane[],
  colour: (name: string) => string,
): CustomLayerInterface {
  const read = (name: string) => readColour(colour(name));
  const [edge, planned, travelled] = [read("paper"), read("planned"), read("visited")];
  let picture: WebGLTexture | null = null;

  return shaderLayer("routes", VERTEX, FRAGMENT, ({ gl, density, matrix, set }) => {
    const now = performance.now();
    const { x, y, radius, size, camera, height } = viewpoint();
    const clamp = (value: number, least: number, most: number) => Math.min(Math.max(value, least), most);
    const width = clamp(2 + size * 0.0014, 2.4, 3.8);
    const border = clamp(size * 0.0028, 1, 1.75);
    picture ??= pictureOfPlane(gl, colour);
    gl.bindTexture(gl.TEXTURE_2D, picture);

    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    set("matrix", matrix);
    set("window", [gl.drawingBufferWidth, gl.drawingBufferHeight]);
    set(
      "camera",
      camera.map((value) => value * (1 + height)),
    );
    set("middle", [x * density, gl.drawingBufferHeight - y * density]);
    set("radius", (radius + 3) * density);
    set("edge", edge);
    set("width", width * density);
    set("border", border * density);
    set("gap", (width / 2 + border + 2) * density);

    const halvings = Math.max(0, Math.log2((size * DASH) / SHORTEST_DASH));
    // Just before the dashes are halved, a gap opens in the middle of each, so that nothing jumps.
    set("opening", clamp((halvings % 1) * 10 - 9, 0, 1));

    const planes = planesAt(now);
    for (const part of ["line", "shadow", "plane"]) {
      const flying = part !== "line";
      set("flying", flying);
      set("shadow", part === "shadow");
      for (const plane of planes) {
        const sight = sightOf(plane, now);
        set("line", plane.route.isPlanned ? planned : travelled);
        for (const [i, leg] of plane.route.legs.entries()) {
          if (flying && sight?.leg !== i) continue;
          set("start", leg.start);
          set("ahead", leg.ahead);
          set("left", leg.left);
          set("angle", leg.angle);
          set("rise", leg.rise * Math.min(1, height));
          set("bow", leg.bow);
          if (flying && sight) {
            const room = (Math.min(sight.along, 1 - sight.along) * leg.angle * size) / 40;
            set("drawn", sight.along);
            set("reach", clamp(size * 0.028, 11, 17) * sight.size * Math.min(1, room) * density);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          } else {
            set("drawn", drawnOf(plane, i, now));
            set("dashes", plane.route.isPlanned ? (leg.angle / DASH) * 2 ** Math.floor(halvings) : 0);
            set("reach", (width / 2 + border + 1) * density);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 2 * PIECES + 2);
          }
        }
      }
    }
  });
}

function pictureOfPlane(gl: WebGL2RenderingContext, colour: (name: string) => string): WebGLTexture | null {
  const picture = drawPicture("plane", colour);
  if (!picture) return null;
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  return texture;
}
