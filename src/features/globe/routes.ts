import type { City } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import type { Trip } from "@/domain/trip";

type Vector = [x: number, y: number, z: number];
type Place = { lng: number; lat: number };

/**
 * The way from one stop to the next: an arc that rises above the globe and bows to the left. Seen from straight above,
 * it would otherwise be a straight line, and the way back would lie on top of it.
 */
export type Leg = {
  from: CityId;
  to: CityId;
  /** Where it starts on a globe with a radius of one, the direction it leaves in, and the one to the left of that. */
  start: Vector;
  ahead: Vector;
  left: Vector;
  /** How far it is around the globe, in radians. */
  angle: number;
  /** How far the middle of the arc lies above the globe and to the left, in radii of the globe. */
  rise: number;
  bow: number;
};

export type Route = { isPlanned: boolean; legs: Leg[] };

/** The routes of all trips that lead somewhere. A stop whose city is unknown leaves a gap. */
export function routesOf(trips: Trip[], cities: City[]): Route[] {
  const known = new Map(cities.map((city) => [city.id, city]));
  const travelled = new Map<string, number>();
  const routes = trips.map(({ status, stops }) => ({
    isPlanned: status === "planned",
    legs: stops.slice(1).flatMap((stop, i) => {
      const [from, to] = [known.get(stops[i]?.cityId as CityId), known.get(stop.cityId)];
      const path = from && to && pathBetween(from, to);
      if (!path) return [];
      const way = `${from.id} to ${to.id}`;
      const before = travelled.get(way) ?? 0;
      travelled.set(way, before + 1);
      // Whoever goes the same way again gets a wider arc.
      return [{ from: from.id, to: to.id, ...path, bow: path.bow * (1 + 0.6 * before) }];
    }),
  }));
  return routes.filter(({ legs }) => legs.length > 0);
}

/** The shortest path around the globe, or null when both places are the same. */
export function pathBetween(from: Place, to: Place): Omit<Leg, "from" | "to"> | null {
  const [start, end] = [vectorOf(from), vectorOf(to)];
  const cosine = dot(start, end);
  const across = end.map((value, i) => value - cosine * (start[i] as number)) as Vector;
  const sine = Math.hypot(...across);
  const isDirect = sine > 1e-6;
  if (!isDirect && cosine > 0) return null;
  // To the place exactly opposite, every direction is as short. This one leads east.
  const ahead: Vector = isDirect
    ? (across.map((value) => value / sine) as Vector)
    : [Math.cos(from.lng * RAD), 0, -Math.sin(from.lng * RAD)];
  const angle = Math.atan2(sine, cosine);
  return { start, ahead, left: cross(start, ahead), angle, rise: 0.07 * angle, bow: 0.1 * Math.min(angle, 0.8) };
}

const RAD = Math.PI / 180;

/** A place on a globe with a radius of one, in MapLibre's axes: y leads to the North Pole, z to where 0° crosses 0°. */
export function vectorOf({ lng, lat }: Place): Vector {
  const width = Math.cos(lat * RAD);
  return [Math.sin(lng * RAD) * width, Math.sin(lat * RAD), Math.cos(lng * RAD) * width];
}

function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: Vector, b: Vector): Vector {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
