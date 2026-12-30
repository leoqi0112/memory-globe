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

/** How far the black beside the free space reaches into it, on the left and at the top, where it ends softly. In pixels. */
const SOFT = { left: 80, top: 40 };

/** The free space without those edges, where names and dots would be hard to see. */
export function clearPartOf({ left, top, ...rest }: Frame): Frame {
  return { ...rest, left: left && left + SOFT.left, top: top && top + SOFT.top };
}

/** How dark it is at a point of the window, from 0 where it is clear to 1 where it is outside the free space. */
export function shadeAt({ x, y }: Point, { width, height, top, right, bottom, left }: Frame): number {
  if (x < left || x > width - right || y < top || y > height - bottom) return 1;
  return Math.max(0, left && 1 - (x - left) / SOFT.left, top && 1 - (y - top) / SOFT.top);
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
