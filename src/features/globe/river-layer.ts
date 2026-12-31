import type { CustomLayerInterface } from "maplibre-gl";
import lines from "./earth/rivers.json";
import { LOWERED } from "./earth-shaders";
import { shaderLayer } from "./shader-layer";
import { type Vector, vectorOf } from "./sphere";
import { inPicture, LEAN, matrixOf, slabOf, type Viewpoint } from "./view";

/** How large the globe is when the greatest rivers appear, in pixels, and how much closer it is for the next rank. */
const [NEAREST, STEP] = [240, 0.42];
const float = (value: number) => value.toFixed(3);

const VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 place;
layout(location = 1) in vec3 along;
layout(location = 2) in vec4 build;
uniform mat4 matrix;
uniform vec3 eye;
uniform vec3 shift;
uniform vec3 lean;
uniform float slab;
uniform float size;
uniform bool isBank;
out float side;
out float there;
out float beyond;
${LOWERED}

void main() {
  float rank = build.y;
  // The smaller a river is, the closer one has to be to see it.
  float close = ${float(NEAREST)} * exp2(${float(STEP)} * rank);
  there = smoothstep(close, 1.5 * close, size);
  // Its width is measured in pixels, and grows more slowly than the globe.
  float wide = build.z * pow(size / 430.0, 0.42) + (isBank ? 1.3 : 0.0);
  vec3 across = normalize(cross(place, along));
  vec3 at = normalize(place + across * build.x * 0.5 * wide / size + (isBank ? shift / size : vec3(0)));
  beyond = 1.0 - dot(eye, at);
  // A road follows the ground down to the small islands, which moves it in the picture as it moves them.
  float low = lowered(build.w) * slab;
  at = at * (1.0 - low) - lean * smoothstep(0.0, 0.75, dot(at, normalize(eye - at))) * low;
  gl_Position = matrix * vec4(at, 1);
  side = build.x;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec3 colour;
uniform float strength;
in float side;
in float there;
in float beyond;
out vec4 result;

void main() {
  if (beyond > 0.0) discard;
  result = vec4(colour, 1) * strength * there;
}`;

/**
 * Ten numbers for each corner: where it is, which way the river flows, and its side, its rank, its width and how far it is to
 * the coast on average around there.
 */
const PARTS = 10;

/**
 * What is drawn one over the other, the lowest first: whether it is what lies at the edge, its colour and how strong that is.
 * A river lies in the shade of the bank towards the light. A road throws its own shade to the other side. `shift` says by how
 * many pixels, to the right and up in the picture.
 */
const WATER = [
  { isBank: true, shift: [0, 0.7], colour: [0.16, 0.36, 0.3], strength: 0.42 },
  { isBank: false, shift: [0, 0], colour: [0.42, 0.83, 0.97], strength: 1 },
] as const;
const ROAD = [
  { isBank: true, shift: [0.8, -1.4], colour: [0.05, 0.25, 0.42], strength: 0.45 },
  { isBank: false, shift: [0, 0], colour: [1, 0.985, 0.95], strength: 1 },
] as const;

/** The great rivers, as ribbons that lie on the land, and the roads that lead from island to island. */
export function riverLayer(viewpoint: () => Viewpoint): CustomLayerInterface {
  let shape: Shape | null = null;

  return shaderLayer("rivers", VERTEX, FRAGMENT, ({ gl, set }) => {
    const view = viewpoint();
    const { camera, height, size } = view;
    const { clientWidth, clientHeight } = gl.canvas as HTMLCanvasElement;
    shape ??= shapeOf(gl);
    set("matrix", matrixOf(view, { width: clientWidth, height: clientHeight }));
    set(
      "eye",
      camera.map((part) => part * (1 + height)),
    );
    set("size", size);
    set("slab", slabOf(size));
    set("lean", inPicture(camera, [0, LEAN, 0]));
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(shape.array);
    // The smallest ones come first. Those that nobody could see yet are left out.
    const hidden = shape.ranks.find(({ rank }) => NEAREST * 2 ** (STEP * rank) < size)?.first ?? shape.rivers;
    for (const [paints, first, count] of [
      [WATER, hidden, shape.rivers - hidden],
      [ROAD, shape.rivers, shape.roads],
    ] as const)
      for (const { isBank, shift, colour, strength } of paints) {
        set("isBank", isBank);
        set("shift", inPicture(camera, [...shift, 0]));
        set("colour", [...colour]);
        set("strength", strength);
        gl.drawArrays(gl.TRIANGLES, first, count);
      }
  });
}

/**
 * Every river is a rank and then three numbers for each point: its longitude, its latitude and its width, in hundredths. For
 * roads there is a fourth one, which is how far it is to the coast on average around there. Without it, all is high land.
 */
export function ribbonOf([rank, ...numbers]: number[], parts: 3 | 4 = 3): number[] {
  const points = Array.from({ length: numbers.length / parts }, (_, i) => {
    const [lng, lat, wide, around = 0] = numbers.slice(parts * i, parts * (i + 1)) as [number, number, number, number?];
    return { place: vectorOf({ lng: lng / 100, lat: lat / 100 }), wide: wide / 100, around: around / 100 };
  });
  const line = rounded(points);
  const corner = (i: number, side: number) => {
    const { place, wide, around } = line[i] as Point;
    const [before, after] = [line[Math.max(i - 1, 0)] as Point, line[Math.min(i + 1, line.length - 1)] as Point];
    const along = after.place.map((part, axis) => part - (before.place[axis] as number));
    return [...place, ...along, side, rank as number, wide, around];
  };
  return line
    .slice(1)
    .flatMap((_, i) => [
      ...[...corner(i, -1), ...corner(i, 1), ...corner(i + 1, 1)],
      ...[...corner(i, -1), ...corner(i + 1, 1), ...corner(i + 1, -1)],
    ]);
}

type Point = { place: Vector; wide: number; around: number };

/** Cuts off every corner twice, so that the river winds. Its ends stay where they are. */
function rounded(points: Point[]): Point[] {
  let line = points;
  for (let times = 0; times < 2; times++) {
    const between = (a: Point, b: Point, share: number): Point => ({
      place: a.place.map((part, i) => part + ((b.place[i] as number) - part) * share) as Vector,
      wide: a.wide + (b.wide - a.wide) * share,
      around: a.around + (b.around - a.around) * share,
    });
    line = [
      line[0] as Point,
      ...line.slice(1).flatMap((point, i) => {
        const before = line[i] as Point;
        return [between(before, point, i ? 0.25 : 0.5), between(before, point, i + 2 < line.length ? 0.75 : 0.5)];
      }),
      line.at(-1) as Point,
    ];
  }
  return line;
}

type Shape = {
  array: WebGLVertexArrayObject;
  /** How many corners there are. */
  rivers: number;
  roads: number;
  /** Where each river begins, and its rank. */
  ranks: { rank: number; first: number }[];
};

function shapeOf(gl: WebGL2RenderingContext): Shape {
  // The smallest first, so that the largest lie on top.
  const ribbons = lines.rivers.toReversed().map((line) => ({ rank: line[0] as number, ribbon: ribbonOf(line) }));
  const rivers = ribbons.flatMap(({ ribbon }) => ribbon);
  const roads = lines.roads.flatMap((line) => ribbonOf(line, 4));
  const [array, buffer] = [gl.createVertexArray(), gl.createBuffer()];
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...rivers, ...roads]), gl.STATIC_DRAW);
  for (const [at, parts] of [3, 3, 4].entries()) {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, parts, gl.FLOAT, false, 4 * PARTS, 12 * at);
  }
  let first = 0;
  const ranks = ribbons.map(({ rank, ribbon }) => {
    first += ribbon.length / PARTS;
    return { rank, first: first - ribbon.length / PARTS };
  });
  return { array, rivers: rivers.length / PARTS, roads: roads.length / PARTS, ranks };
}
