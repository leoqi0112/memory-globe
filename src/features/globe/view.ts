import { type Leg, pointOn } from "./routes";
import { compassAt, dot, type Place, type Vector, vectorOf } from "./sphere";

/** The size of the window, and how much of each side the overlays cover. */
export type Frame = { width: number; height: number; top: number; right: number; bottom: number; left: number };

/** Where the globe appears in the window, and the camera that sees it. */
export type Viewpoint = {
  /** The middle of the globe and the radius of its outline, in pixels. */
  x: number;
  y: number;
  radius: number;
  /** The radius of the globe itself, which is larger than that of its outline. In pixels. */
  size: number;
  /** Where the camera is on a globe with a radius of one, and how high above it. */
  camera: Vector;
  height: number;
  /** How high the part of the window is that nothing covers, in pixels. */
  room: number;
};

const TILE_SIZE = 512;
/** MapLibre's camera is this many window heights away from the point it looks at. */
const CAMERA_DISTANCE = 1.5;

/**
 * The zoom at which the globe has the given radius in pixels. MapLibre's zoom is the scale at the latitude in the
 * middle of the view, so the same globe has another zoom over Oslo than over Quito.
 */
export function zoomForRadius(radius: number, lat: number): number {
  return Math.log2((2 * Math.PI * radius * Math.cos((lat * Math.PI) / 180)) / TILE_SIZE);
}

/** The radius in pixels that the globe has at this zoom. */
export function radiusForZoom(zoom: number, lat: number): number {
  return (TILE_SIZE * 2 ** zoom) / (2 * Math.PI * Math.cos((lat * Math.PI) / 180));
}

/** The radius at which the whole globe just fits into a circle that is `outline` pixels in radius on the screen. */
export function radiusForOutline(outline: number, windowHeight: number): number {
  // What we see as the globe's edge lies behind its middle, so it is drawn smaller than the globe itself.
  const ratio = outline / (CAMERA_DISTANCE * windowHeight);
  return outline * (ratio + Math.sqrt(1 + ratio * ratio));
}

/** The other way round: how large the outline of a globe of this radius looks. */
export function outlineOf(radius: number, windowHeight: number): number {
  return radius / Math.sqrt(1 + (2 * radius) / (CAMERA_DISTANCE * windowHeight));
}

/** How high the camera is above a globe of this radius, when that radius counts as one. */
export function cameraHeight(radius: number, windowHeight: number): number {
  return (CAMERA_DISTANCE * windowHeight) / radius;
}

/**
 * The largest radius with which all of these places stay within this much room around the middle of the view. The room is
 * half as wide and half as high as the area, in pixels. Places on the far side of the globe do not count.
 */
export function radiusToFit(places: Place[], middle: Place, room: { x: number; y: number }, windowHeight: number) {
  const centre = vectorOf(middle);
  const { east, north } = compassAt(centre);
  const limits = places.map(vectorOf).map((point) => {
    const [across, up, ahead] = [Math.abs(dot(point, east)), Math.abs(dot(point, north)), dot(point, centre)];
    // How far away from the middle it appears, for a globe of one pixel, and how much perspective takes off that.
    const share = Math.max(across / room.x, up / room.y);
    const nearness = share - (1 - ahead) / (CAMERA_DISTANCE * windowHeight);
    return nearness > 0 && ahead > 0 ? 1 / nearness : Number.POSITIVE_INFINITY;
  });
  return Math.min(...limits);
}

/** Where a point on the globe or above it appears in the window, or null when the globe hides it. */
export function locate(point: Vector, { x, y, radius, size, camera, height }: Viewpoint) {
  const { east, north } = compassAt(camera);
  const scale = (size * height) / (1 + height - dot(point, camera));
  const at = { x: x + dot(point, east) * scale, y: y - dot(point, north) * scale };
  const isBeyond = dot(point, point) > (1 + height) * dot(point, camera);
  return isBeyond && Math.hypot(at.x - x, at.y - y) < radius ? null : at;
}

export type Point = { x: number; y: number };

/** How many straight pieces come close enough to the curved line of a leg. */
const PIECES = 32;

/** What can be seen of a leg's line, in straight pieces. */
export function piecesOf(leg: Leg, view: Viewpoint): { from: Point; to: Point }[] {
  const flatness = Math.min(1, view.height);
  const line = Array.from({ length: PIECES + 1 }, (_, i) => locate(pointOn(leg, i / PIECES, flatness), view));
  return line.flatMap((to, i) => {
    const from = line[i - 1];
    return from && to ? { from, to } : [];
  });
}

/** How far a point in the window is from what can be seen of a leg's line, in pixels. */
export function distanceTo(leg: Leg, point: Point, view: Viewpoint): number {
  let shortest = Number.POSITIVE_INFINITY;
  for (const { from, to } of piecesOf(leg, view)) {
    const [x, y] = [to.x - from.x, to.y - from.y];
    // The point of this piece that is the nearest, from 0 to 1.
    const along = ((point.x - from.x) * x + (point.y - from.y) * y) / (x * x + y * y || 1);
    const nearest = Math.min(Math.max(along, 0), 1);
    shortest = Math.min(shortest, Math.hypot(from.x + nearest * x - point.x, from.y + nearest * y - point.y));
  }
  return shortest;
}

/** Whether a place is on the side of the globe that faces the camera, when `centre` is in the middle of the view. */
export function facesCamera(place: Place, centre: Place, radius: number, windowHeight: number): boolean {
  const rad = Math.PI / 180;
  const cosine =
    Math.sin(place.lat * rad) * Math.sin(centre.lat * rad) +
    Math.cos(place.lat * rad) * Math.cos(centre.lat * rad) * Math.cos((place.lng - centre.lng) * rad);
  return cosine > 1 / (1 + cameraHeight(radius, windowHeight));
}

export function sameFrame(a: Frame, b: Frame): boolean {
  return (Object.keys(a) as (keyof Frame)[]).every((side) => a[side] === b[side]);
}

// ---- The Earth as a toy

/** How far everything that rises leans towards the top of the picture, so that its side can be seen from above. */
export const LEAN = 0.85;
/** Where the light comes from: right, up and towards us, as seen in the picture. */
export const SUN: Vector = [-0.55, 0.55, 0.63];

/** How high the land lies above the sea, in radii of the globe. */
export const slabOf = (size: number) => 0.0115 * (400 / size) ** 0.6;
/** How high a tree is. The closer it is seen, the smaller it is on the globe, and the larger in the picture. */
export const treeOf = (size: number) => 0.0295 * (400 / size) ** 0.55;

/** 0 while the whole globe can be seen, and 1 once it is so large that small things on it can be seen as well. */
export const closeness = (size: number) => Math.min(Math.max((size - 560) / 340, 0), 1);

/** A direction on the globe that leads to the right, up and towards us in the picture. */
export function inPicture(camera: Vector, [right, up, near]: Vector): Vector {
  const { east, north } = compassAt(camera);
  return camera.map((part, i) => right * (east[i] as number) + up * (north[i] as number) + near * part) as Vector;
}

/** Nothing is higher above the ground than this, in radii of the globe. */
const HIGHEST = 0.3;

/** Takes points of a globe with a radius of one to the picture, the closer ones in front. */
export function matrixOf({ x, y, size, camera, height }: Viewpoint, window: { width: number; height: number }) {
  const { east, north } = compassAt(camera);
  const [near, far] = [Math.max(height - HIGHEST, 0.02), 1 + height];
  const [across, down] = [(2 * x) / window.width - 1, 1 - (2 * y) / window.height];
  const [wide, tall] = [(2 * size * height) / window.width, (2 * size * height) / window.height];
  const [slope, start] = [(far + near) / (far - near), (2 * far * near) / (far - near)];
  const column = (i: 0 | 1 | 2) => {
    // The nearer a point is to the camera, the shorter its way there.
    const away = -camera[i];
    return [across * away + wide * east[i], down * away + tall * north[i], slope * away, away];
  };
  const middle = [across * far, down * far, slope * far - start, far];
  return [...column(0), ...column(1), ...column(2), ...middle];
}
