/** The size of the window, and how much of each side the overlays cover. */
export type Frame = { width: number; height: number; top: number; right: number; bottom: number; left: number };

type Place = { lng: number; lat: number };

/** Where the globe appears in the window, and the camera that sees it. */
export type Viewpoint = {
  /** The middle of the globe and the radius of its outline, in pixels. */
  x: number;
  y: number;
  radius: number;
  /** The radius of the globe itself, which is larger than that of its outline. In pixels. */
  size: number;
  /** Where the camera is on a globe with a radius of one, and how high above it. */
  camera: number[];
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
