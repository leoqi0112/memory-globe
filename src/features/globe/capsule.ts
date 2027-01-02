import type { City } from "@/domain/city";
import { DEPTHS, DOWN, FRAGMENT, HALF, HEIGHTS, PASS, VERTEX } from "./capsule-shaders";
import { type Mesh, PARTS, shared } from "./kit";
import { modelFor } from "./landmarks";
import { type Pen, penFor } from "./shader-layer";

/**
 * A capsule is a small round piece of a city's ground with its landmark on it. All of them are drawn in the same place, one
 * after the other, and then copied to where they belong, because a browser only hands out a few of these.
 */
type Studio = { gl: WebGL2RenderingContext; take: () => Pen };
let studio: Studio | null = null;

function open(): Studio | null {
  if (studio && !studio.gl.isContextLost()) return studio;
  const gl = document.createElement("canvas").getContext("webgl2", { stencil: true });
  studio = gl && { gl, take: penFor(gl, VERTEX, FRAGMENT) };
  return studio;
}

/** The space around it, in pixels. */
const SPACE = 2;
/** How many pictures of it, each shifted a little, make up the dark edge around it. A small one can do with half of them. */
const EDGES = 8;
const LARGE = 80;

/** How far it reaches to both sides and up from the middle of its ground, for a size of one. */
function extentOf(mesh: Mesh): { half: number; up: number } {
  let [half, up] = [HALF, 0];
  for (let i = 0; i < mesh.length; i += PARTS) {
    const [x, y, z] = [mesh[i], mesh[i + 1], mesh[i + 2]] as [number, number, number];
    half = Math.max(half, Math.abs(x));
    up = Math.max(up, HEIGHTS * y - DEPTHS * z);
  }
  return { half, up };
}

/** Draws a model in the middle of a picture that is this many pixels wide and high, as large as it fits. */
function paint({ gl, take }: Studio, mesh: Mesh, width: number, height: number) {
  const { half, up } = extentOf(mesh);
  const size = Math.min((width / 2 - SPACE) / half, (height - 2 * SPACE) / (up + DOWN));
  const { array, buffers, length } = handOver(gl, mesh);
  const { set, choose } = take();
  set("window", [width, height]);
  set("foot", [width / 2, (height + size * (up - DOWN)) / 2]);
  set("size", size);

  gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.CULL_FACE);
  gl.depthFunc(gl.LEQUAL);
  gl.stencilFunc(gl.EQUAL, 0, 255);
  gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
  const draw = (pass: number, shift = [0, 0]) => {
    choose("pass", pass);
    set("shift", shift);
    gl.drawElements(gl.TRIANGLES, length, gl.UNSIGNED_SHORT, 0);
  };

  gl.disable(gl.DEPTH_TEST);
  const [wide, count] = size > LARGE ? [1.6, EDGES] : [1.1, EDGES / 2];
  for (let i = 0; i < count; i++) {
    const angle = ((i + 0.5) / count) * 2 * Math.PI;
    draw(PASS.edge, [wide * Math.cos(angle), wide * Math.sin(angle)]);
  }
  gl.enable(gl.DEPTH_TEST);
  draw(PASS.body);
  // Where two parts of its shadow meet it is no darker.
  gl.enable(gl.STENCIL_TEST);
  draw(PASS.shadow);
  gl.disable(gl.STENCIL_TEST);

  gl.deleteVertexArray(array);
  for (const buffer of buffers) gl.deleteBuffer(buffer);
}

/** Hands a model over to the graphics card. */
function handOver(gl: WebGL2RenderingContext, mesh: Mesh) {
  const [array, points, triangles] = [gl.createVertexArray(), gl.createBuffer(), gl.createBuffer()];
  const { corners, order } = shared(mesh);
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, points);
  gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangles);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
  for (const [at, count, start] of [
    [0, 3, 0],
    [1, 3, 3],
    [2, 1, 6],
  ] as const) {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, count, gl.FLOAT, false, 4 * PARTS, 4 * start);
  }
  return { array, buffers: [points, triangles], length: order.length };
}

/** All that have been drawn, by their model and their size. Cities that look the same share them. */
const pictures = new Map<string, HTMLCanvasElement>();

/** How many dots of the screen a canvas is wide and high. */
function dotsOf({ clientWidth, clientHeight }: HTMLCanvasElement): [number, number] {
  const density = Math.min(devicePixelRatio, 3);
  return [Math.round(clientWidth * density), Math.round(clientHeight * density)];
}

const nameOf = (city: City, canvas: HTMLCanvasElement) => `${modelFor(city).key} ${dotsOf(canvas).join(" x ")}`;

function pictureOf(city: City, canvas: HTMLCanvasElement): HTMLCanvasElement | null {
  const known = pictures.get(nameOf(city, canvas));
  if (known) return known;
  const there = open();
  if (!there) return null;
  const { gl } = there;
  const [width, height] = dotsOf(canvas);
  // Even the same size would make the browser set it up once more.
  if (gl.canvas.width !== width) gl.canvas.width = width;
  if (gl.canvas.height !== height) gl.canvas.height = height;
  paint(there, modelFor(city).make(), canvas.clientWidth, canvas.clientHeight);
  if (gl.isContextLost()) return null;
  const picture = Object.assign(document.createElement("canvas"), { width, height });
  picture.getContext("2d")?.drawImage(gl.canvas, 0, 0);
  pictures.set(nameOf(city, canvas), picture);
  return picture;
}

/** Draws the capsule of a city in the middle of a canvas, as large as it fits. False without 3D graphics. */
function draw(city: City, canvas: HTMLCanvasElement): boolean {
  const [width, height] = dotsOf(canvas);
  if (!width || !height) return true;
  const picture = pictureOf(city, canvas);
  if (!picture) return false;
  [canvas.width, canvas.height] = [width, height];
  canvas.getContext("2d")?.drawImage(picture, 0, 0);
  return true;
}

/** Those that are still to be drawn, the one that has waited longest first. */
const orders = new Map<HTMLCanvasElement, () => void>();
let isWorking = false;

function work() {
  const [first] = orders;
  if (first) {
    orders.delete(first[0]);
    first[1]();
  }
  isWorking = orders.size > 0;
  if (isWorking) requestAnimationFrame(work);
}

/**
 * Has the capsule of a city drawn into a canvas: at once if there is a picture of it, and otherwise one for each picture of
 * the page, so that a list does not stop while someone scrolls it. `done` learns whether that was possible. Calling what
 * this returns takes the order back.
 */
export function orderCapsule(city: City, canvas: HTMLCanvasElement, done: (isThere: boolean) => void): () => void {
  const serve = () => done(draw(city, canvas));
  if (pictures.has(nameOf(city, canvas))) serve();
  else {
    orders.set(canvas, serve);
    if (!isWorking) requestAnimationFrame(work);
    isWorking = true;
  }
  return () => {
    orders.delete(canvas);
  };
}
