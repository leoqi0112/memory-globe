import type { CityId } from "@/domain/ids";
import type { Leg, Route } from "./routes";

/** The paper plane that travels along a route. All times are in milliseconds. */
export type Plane = {
  route: Route;
  isFlying: boolean;
  /** The leg it is on, by its number. */
  leg: number;
  /** When it took off on this leg, which may still be ahead, or when it came to rest. */
  since: number;
  /** The first time it flies, it draws the line of the route. */
  isDrawing: boolean;
  /** The last leg it has to fly. */
  last: number;
};

/** How long it stays at a stop, and how long before it sets out again from the first one. */
const STOPOVER = 250;
const BREAK = 1200;
/** How long the line of a route may take. On a trip with many stops the plane hurries, and it does not stay anywhere. */
const LONGEST_DRAWING = 6000;
/** How long it takes to appear at its resting place. */
const APPEARING = 300;

/**
 * One plane for each route. Those whose route has not changed stay as they are, and the others take off. When someone has
 * added a stop to a trip, the plane only draws what is new.
 */
export function planesFor(routes: Route[], before: Plane[], now: number): Plane[] {
  const kept = new Map(before.map((plane) => [JSON.stringify(plane.route), plane]));
  return routes.map((route) => {
    const same = kept.get(JSON.stringify(route));
    if (same) return same;
    const old = before.find((plane) => plane.route.trip === route.trip)?.route;
    const isNew = !old || old.isPlanned !== route.isPlanned;
    const leg = isNew ? 0 : route.legs.findIndex((leg, i) => JSON.stringify(leg) !== JSON.stringify(old.legs[i]));
    const plane = { route, isFlying: false, leg: 0, since: now, isDrawing: false, last: 0 };
    if (leg !== -1) takeOff(plane, now, leg);
    return plane;
  });
}

/** Lets it draw the line of its route once more, from this leg to the end. */
export function takeOff(plane: Plane, now: number, leg = 0) {
  Object.assign(plane, { isFlying: true, leg, since: now, isDrawing: true, last: plane.route.legs.length - 1 });
}

/** Lets it rest at once, as if it had done all it had to. */
export function land(plane: Plane) {
  Object.assign(plane, { isFlying: false, since: Number.NEGATIVE_INFINITY, isDrawing: false });
}

/** Sends it to a city, if its route leads there, and on to the next stop. */
export function visit(plane: Plane, city: CityId, now: number) {
  const { legs } = plane.route;
  const leg = legs.findIndex(({ from, to }) => from === city || to === city);
  if (leg === -1) return;
  const last = legs[leg]?.to === city ? Math.min(leg + 1, legs.length - 1) : leg;
  Object.assign(plane, { isFlying: true, leg, since: now, isDrawing: false, last });
}

/** Lets it take off on the next leg or come to rest, if it is time. While the globe turns, it never rests. */
export function advance(plane: Plane, now: number, isTurning: boolean) {
  if (!plane.isFlying || now < plane.since + timeFor(plane)) return;
  const isLast = plane.leg === plane.route.legs.length - 1;
  const isExpected = plane.leg < plane.last;
  if (isTurning || isExpected) {
    plane.leg = isLast ? 0 : plane.leg + 1;
    plane.since = now + (isLast ? BREAK : plane.isDrawing ? 0 : STOPOVER);
  } else {
    plane.isFlying = false;
    plane.since = now;
  }
  // Whatever it flies from now on is only for as long as the globe turns.
  if (!isExpected) plane.last = 0;
  if (isLast) plane.isDrawing = false;
}

const timesOf = ({ legs }: Route) => legs.map(({ angle }) => 700 + 2200 * Math.sqrt(angle / Math.PI));
const sumOf = (times: number[]) => times.reduce((sum, time) => sum + time, 0);

function timeFor({ route, leg, isDrawing }: Plane): number {
  const times = timesOf(route);
  return (times[leg] as number) * (isDrawing ? Math.min(1, LONGEST_DRAWING / sumOf(times)) : 1);
}

/** How long it takes to draw the whole line of a route. */
export function timeToDraw(route: Route): number {
  return Math.min(LONGEST_DRAWING, sumOf(timesOf(route)));
}

/** Whether it will look different in a moment. */
export function isMoving({ isFlying, since }: Plane, now: number): boolean {
  return isFlying || now < since + APPEARING;
}

/** On which leg it is, how far along that and how large it looks, both from 0 to 1, or null while it waits. */
export function sightOf(plane: Plane, now: number): { leg: number; along: number; size: number } | null {
  const passed = now - plane.since;
  if (passed < 0) return null;
  if (!plane.isFlying) return { leg: longest(plane.route.legs), along: 0.5, size: Math.min(1, passed / APPEARING) };
  const share = Math.min(1, passed / timeFor(plane));
  // It takes off and lands gently.
  return { leg: plane.leg, along: share * share * (3 - 2 * share), size: 1 };
}

/** How much of a leg's line is there, from 0 to 1. */
export function drawnOf(plane: Plane, leg: number, now: number): number {
  if (!plane.isDrawing || leg < plane.leg) return 1;
  return leg === plane.leg ? (sightOf(plane, now)?.along ?? 0) : 0;
}

/** At rest it lies where there is most room for it. */
function longest(legs: Leg[]): number {
  return legs.reduce((best, { angle }, i) => (angle > (legs[best]?.angle ?? 0) ? i : best), 0);
}
