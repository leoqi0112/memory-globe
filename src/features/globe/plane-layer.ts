import type { CustomLayerInterface } from "maplibre-gl";
import { PARTS, shared } from "./kit";
import { AIRLINER } from "./plane-model";
import { type Plane, sightOf } from "./planes";
import { type Leg, pointOn } from "./routes";
import { type Pen, penFor } from "./shader-layer";
import { cross, dot, type Vector } from "./sphere";
import { inPicture, LEAN, matrixOf, type Viewpoint } from "./view";

/** Where the light on it comes from: right, up and towards us, as seen in the picture. */
const LIGHT: Vector = [-0.5, 0.62, 0.6];
/** How far it leans into the bow of its route, in radians. */
const BANK = 0.16;
/** How dark its shadow is, and of how many others that one is made, each shifted a little. Together they have a soft edge. */
const SHADE = 0.3;
const SOFT = 16;

const VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 corner;
layout(location = 1) in vec3 facing;
layout(location = 2) in float paint;
uniform mat4 matrix;
uniform vec3 eye;
uniform vec3 middle;
uniform vec3 right;
uniform vec3 up;
uniform vec3 back;
uniform vec3 lean;
uniform vec2 shift;
uniform float size;
out vec3 way;
out float beyond;
flat out vec3 colour;

void main() {
  // As with everything on the globe, whatever is high leans towards the top of the picture, so that one sees its side.
  vec3 seen = middle + (right * corner.x + (up + lean) * corner.y + back * corner.z) * size;
  gl_Position = matrix * vec4(seen, 1);
  gl_Position.xy += shift * gl_Position.w;
  beyond = dot(seen, seen) - dot(eye, seen);
  way = right * facing.x + up * facing.y + back * facing.z;
  colour = vec3(floor(paint / 65536.0), mod(floor(paint / 256.0), 256.0), mod(paint, 256.0)) / 255.0;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 centre;
uniform float outline;
uniform float shade;
uniform vec3 light;
uniform vec3 view;
uniform vec3 above;
in vec3 way;
in float beyond;
flat in vec3 colour;
out vec4 result;

void main() {
  // The globe hides what is behind it.
  if (beyond > 0.0 && distance(gl_FragCoord.xy, centre) < outline) discard;
  if (shade > 0.0) {
    result = vec4(vec3(0.01, 0.05, 0.12) * shade, shade);
    return;
  }
  // Polished all over: soft light from the sky and the sea, a gleam where the sun is mirrored, and a bright rim.
  vec3 n = normalize(way);
  float sun = max(dot(n, light), 0.0);
  vec3 around = mix(vec3(0.56, 0.7, 0.82), vec3(0.92, 0.96, 1.0), 0.5 + 0.5 * dot(n, above));
  float gleam = pow(max(dot(n, normalize(light + view)), 0.0), 48.0);
  float rim = pow(1.0 - max(dot(n, view), 0.0), 3.0);
  vec3 seen = colour * (0.72 * around + 0.34 * sun) + 0.25 * gleam + 0.14 * rim * vec3(0.7, 0.95, 1.0);
  result = vec4(min(seen, 1.0), 1);
}`;

const clamp = (value: number, least: number, most: number) => Math.min(Math.max(value, least), most);
const unit = (a: Vector) => a.map((part) => part / (Math.hypot(...a) || 1)) as Vector;
const sum = (a: Vector, b: Vector, share = 1) => a.map((part, i) => part + share * (b[i] as number)) as Vector;

/** How long a plane is on a globe of this size, in pixels. */
const lengthOn = (size: number) => clamp(28 + size * 0.026, 36, 62);

/** The way a plane lies there: where its middle is, and which way is right, up and back, seen from its seats. */
function poseOn(leg: Leg, along: number, flatness: number) {
  const at = (share: number) => pointOn(leg, share, flatness);
  const middle = at(along);
  const back = unit(sum(at(along - 0.004), at(along + 0.004), -1));
  const away = unit(middle);
  const level = unit(cross(away, back));
  // Its route bows to the left, so it flies in a long curve to the right.
  const right = unit(sum(level, cross(back, level), -Math.tan(BANK)));
  return { middle, right, up: cross(back, right), back };
}

/** The planes on their routes, and their shadows on the ground. */
export function planeLayer(viewpoint: () => Viewpoint, planes: () => Plane[]): CustomLayerInterface {
  let take: (() => Pen) | null = null;
  let model: { array: WebGLVertexArrayObject; length: number } | null = null;

  return {
    id: "planes",
    type: "custom",
    onAdd(_, gl) {
      take = penFor(gl, VERTEX, FRAGMENT);
      model = handOver(gl);
    },
    render(gl) {
      const now = performance.now();
      const flying = planes().flatMap((plane) => {
        const sight = sightOf(plane, now);
        const leg = sight && plane.route.legs[sight.leg];
        return leg ? [{ ...sight, angle: leg.angle, leg }] : [];
      });
      if (!take || !model || !flying.length) return;
      const { set } = take();
      const view = viewpoint();
      const { x, y, radius, size, camera, height } = view;
      const { clientWidth, clientHeight } = gl.canvas as HTMLCanvasElement;
      const window = { width: clientWidth, height: clientHeight };
      const density = gl.drawingBufferWidth / clientWidth;
      const north = inPicture(camera, [0, 1, 0]);

      gl.bindVertexArray(model.array);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      set("matrix", matrixOf(view, window));
      set("eye", sum([0, 0, 0], camera, 1 + height));
      set("centre", [x * density, gl.drawingBufferHeight - y * density]);
      set("outline", radius * density);
      set("light", unit(inPicture(camera, LIGHT)));
      set("view", unit(inPicture(camera, [0, -LEAN, 1])));
      set("above", camera);

      // What MapLibre has in these goes back to where it was at the end.
      gl.depthRange(0, 1);
      gl.depthMask(true);
      gl.depthFunc(gl.LEQUAL);
      gl.clearDepth(1);
      gl.clearStencil(0);
      gl.stencilMask(255);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      const draw = () => gl.drawElements(gl.TRIANGLES, model?.length ?? 0, gl.UNSIGNED_SHORT, 0);

      let number = 0;
      const poses = flying.map(({ leg, along, size: share, angle }) => {
        const pose = poseOn(leg, along, Math.min(1, height));
        // Close to a stop it is smaller, so that it does not hide the city.
        const room = (Math.min(along, 1 - along) * angle * size) / 52;
        const long = lengthOn(size) * share * clamp(room, 0, 1);
        // Whatever is closer to the camera looks larger.
        const scale = (long * (1 + height - dot(pose.middle, camera))) / (size * height);
        return { ...pose, long, scale };
      });

      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.STENCIL_TEST);
      set("shade", 1 - (1 - SHADE) ** (1 / SOFT));
      for (const { middle, back, scale, long } of poses) {
        const ground = unit(middle);
        const high = (Math.hypot(...middle) - 1) * size;
        const level = unit(cross(ground, back));
        set("middle", ground);
        set("right", level);
        set("up", [0, 0, 0]);
        set("lean", [0, 0, 0]);
        set("back", cross(level, ground));
        set("size", scale);
        for (let i = 0; i < SOFT; i++) {
          const angle = (i / SOFT) * 2 * Math.PI;
          const wide = (0.02 * long + 0.05 * high) * (i % 2 ? 1 : 0.5);
          // The light comes from the upper left.
          const aside = [0.05 * long + 0.3 * high, -0.08 * long - 0.3 * high] as const;
          set("shift", [
            (2 * (aside[0] + wide * Math.cos(angle))) / clientWidth,
            (2 * (aside[1] + wide * Math.sin(angle))) / clientHeight,
          ]);
          number = (number % 255) + 1;
          gl.stencilFunc(gl.NOTEQUAL, number, 255);
          draw();
        }
      }
      gl.disable(gl.STENCIL_TEST);
      gl.enable(gl.DEPTH_TEST);
      set("shade", 0);
      set("shift", [0, 0]);
      for (const { middle, right, up, back, scale } of poses) {
        set("middle", middle);
        set("right", right);
        set("up", up);
        set("back", back);
        set("lean", sum([0, 0, 0], north, LEAN * clamp(1.6 * dot(unit(middle), camera), 0, 1)));
        set("size", scale);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        draw();
      }
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
      gl.bindVertexArray(null);
    },
  };
}

function handOver(gl: WebGL2RenderingContext) {
  const array = gl.createVertexArray();
  const { corners, order } = shared(AIRLINER);
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
  for (const [at, count, start] of [
    [0, 3, 0],
    [1, 3, 3],
    [2, 1, 6],
  ] as const) {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, count, gl.FLOAT, false, 4 * PARTS, 4 * start);
  }
  gl.bindVertexArray(null);
  return { array, length: order.length };
}
