import type { City } from "@/domain/city";
import type { CityId, TripId } from "@/domain/ids";
import type { Trip } from "@/domain/trip";
import { compassAt, cross, dot, type Place, placeOf, type Vector, vectorOf } from "./sphere";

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

export type Route = { trip: TripId; isPlanned: boolean; legs: Leg[] };

/** The routes of all trips that lead somewhere. A stop whose city is unknown leaves a gap. */
export function routesOf(trips: Trip[], cities: City[]): Route[] {
  const known = new Map(cities.map((city) => [city.id, city]));
  const travelled = new Map<string, number>();
  const routes = trips.map(({ id, status, stops }) => ({
    trip: id,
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
  const ahead: Vector = isDirect ? (across.map((value) => value / sine) as Vector) : compassAt(start).east;
  const angle = Math.atan2(sine, cosine);
  return { start, ahead, left: cross(start, ahead), angle, rise: 0.07 * angle, bow: 0.1 * Math.min(angle, 0.8) };
}

/**
 * The point that is this far along a leg, from 0 to 1, on a globe with a radius of one. The arc can be flatter than the leg
 * says, as it is from close by. The shader of the route layer works out the same.
 */
export function pointOn({ start, ahead, left, angle, rise, bow }: Leg, along: number, flatness = 1): Vector {
  const hump = 4 * along * (1 - along);
  const [cos, sin] = [Math.cos(angle * along), Math.sin(angle * along)];
  const below = [0, 1, 2].map(
    (i) => cos * (start[i] as number) + sin * (ahead[i] as number) + bow * hump * (left[i] as number),
  );
  const scale = (1 + rise * flatness * hump) / Math.hypot(...below);
  return below.map((value) => value * scale) as Vector;
}

/** The camera goes no further north or south than this with a plane, unless one of the stops lies there. In degrees. */
const HIGH_LATITUDE = 60;

/**
 * Where the camera is while a plane is this far along a leg. It turns evenly from one stop to the next. If it were right
 * above the plane, it would have to spin around wherever that passes a pole.
 */
export function besidePlane(leg: Leg, along: number): Place {
  const [from, to] = [placeOf(leg.start), placeOf(pointOn(leg, 1))];
  const turn = ((to.lng - from.lng + 540) % 360) - 180;
  const highest = Math.max(HIGH_LATITUDE, Math.abs(from.lat), Math.abs(to.lat));
  const { lat } = placeOf(pointOn(leg, along));
  return { lng: from.lng + turn * along, lat: Math.min(Math.max(lat, -highest), highest) };
}
