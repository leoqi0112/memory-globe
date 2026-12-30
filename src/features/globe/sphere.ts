/** A point, or a direction, in MapLibre's axes: y leads to the North Pole, z to where 0° crosses 0°. */
export type Vector = [x: number, y: number, z: number];
export type Place = { lng: number; lat: number };

const RAD = Math.PI / 180;

/** A place on a globe with a radius of one. */
export function vectorOf({ lng, lat }: Place): Vector {
  const width = Math.cos(lat * RAD);
  return [Math.sin(lng * RAD) * width, Math.sin(lat * RAD), Math.cos(lng * RAD) * width];
}

/** The place that lies in this direction from the middle of the globe. */
export function placeOf([x, y, z]: Vector): Place {
  return { lng: Math.atan2(x, z) / RAD, lat: Math.atan2(y, Math.hypot(x, z)) / RAD };
}

export function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function cross(a: Vector, b: Vector): Vector {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

/** The directions of the compass at a place other than the poles. */
export function compassAt(place: Vector): { east: Vector; north: Vector } {
  const [x, , z] = place;
  const width = Math.hypot(x, z);
  const east: Vector = [z / width, 0, -x / width];
  return { east, north: cross(place, east) };
}

/** As far as this from the middle of the picture, a place can still be seen well. In radians. */
export const SIGHT = Math.PI / 3;

/**
 * The best place to look at all of these from, and how far the furthest of them is from there, in radians. When they lie
 * too far around the globe to be seen together, it is the place from which most of them are in sight.
 */
export function middleOf(places: Place[]): { middle: Place; reach: number } {
  const points = places.map(vectorOf);
  const furthestFrom = (from: Vector) =>
    points.reduce((furthest, point) => (dot(from, point) < dot(from, furthest) ? point : furthest), from);
  const reachFrom = (from: Vector) => Math.acos(Math.min(1, dot(from, furthestFrom(from))));

  // It goes towards whichever is furthest away, a little less each time, and so ends up between those that are.
  let middle = points[0] as Vector;
  for (let step = 1; step <= 200; step++) {
    const furthest = furthestFrom(middle);
    const next = middle.map((value, i) => value + ((furthest[i] as number) - value) / (step + 1)) as Vector;
    const length = Math.hypot(...next);
    if (length > 1e-6) middle = next.map((value) => value / length) as Vector;
  }
  if (reachFrom(middle) > SIGHT) {
    const inSight = (from: Vector) => points.filter((point) => dot(from, point) > Math.cos(SIGHT)).length;
    const between = (a: Vector, b: Vector) => {
      const sum = a.map((value, i) => value + (b[i] as number)) as Vector;
      const length = Math.hypot(...sum);
      return length > 1e-6 ? [sum.map((value) => value / length) as Vector] : [];
    };
    // Each of them, and halfway between every two.
    const candidates = points.flatMap((a, i) => points.slice(i).flatMap((b) => between(a, b)));
    middle = candidates.reduce((best, from) => (inSight(from) > inSight(best) ? from : best));
  }
  return { middle: placeOf(middle), reach: reachFrom(middle) };
}
