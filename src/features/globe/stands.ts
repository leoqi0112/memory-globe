import type { City } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import { dot, type Vector, vectorOf } from "./sphere";
import { inPicture, locate, type Point, SUN, type Viewpoint } from "./view";

/** A city whose landmark should be there. */
export type Wanted = {
  city: City;
  /** From 0, when it is not there yet, to 1. */
  share: number;
  /** From 0 to 1, how far it has become the chosen one, which is larger. */
  chosen: number;
  /** Where there is little room, the one of the lower rank gets most of it. */
  rank: number;
};

/**
 * A landmark in the window: the middle of its ground and how large it is, in pixels. A size of one is as high as a tower.
 */
export type Stand = {
  id: CityId;
  x: number;
  y: number;
  size: number;
  /** How far it steps aside, so that it does not stand on the token of another city. */
  push: number;
  /** How far it leans to the right, in radians. */
  tilt: number;
  /** 0 on the side of the globe that lies in the shade, and 1 on the bright one. */
  day: number;
};

/** Its ground is a disc. This far it reaches to both sides, and this far down to its lower edge, for a size of one. */
const HALF = 0.52;
export const DOWN = 0.366;
/** It is seen a little from above: this is what remains of its heights, and of what lies further back. */
export const HEIGHTS = 0.85;
export const DEPTHS = 0.53;
/** How far the token of its city, or the ring around that, reaches into its ground, in pixels. */
const OVERLAP = 5;
const TOKEN = 11;
const RING = 19;
/** Smaller than this, nobody could tell what it is. */
const SMALLEST = 15;

/** How far the highest of them reaches above the middle of its ground, for a size of one. */
export const UP = 1.03;
/** What there is above and below the chosen one: a little space, and the ring below it. In pixels. */
const SPARE = 48;

/** How large a landmark is on a globe of this size, where no other one is close. */
const sizeOn = (globe: number) => Math.min(46 * Math.max(globe / 430, 0.55) ** 0.85, 150);
/** How large the chosen one is, if the free part of the window is this high. */
const chosenOn = (globe: number, room: number) => Math.min(1.5 * sizeOn(globe), 190, (room - SPARE) / (UP + DOWN));

/** How far below the middle of the free space the chosen city has to be, so that its landmark is not cut off above. */
export function lowered(globe: number, room: number): number {
  const above = 8 + (UP + DOWN) * chosenOn(globe, room) + RING - OVERLAP;
  return within(above - room / 2, 0, Math.max(room / 2 - RING - 8, 0));
}

const mix = (from: number, to: number, share: number) => from + (to - from) * share;
const within = (value: number, least: number, most: number) => Math.min(Math.max(value, least), most);

/** 0 up to the first value, 1 from the second, and softly from one to the other. */
export function rise(from: number, to: number, value: number): number {
  const share = within((value - from) / (to - from), 0, 1);
  return share * share * (3 - 2 * share);
}

/**
 * Where the landmarks stand, each behind the token of its city, and all of them upright. Two cities that are close to each
 * other share the room between them. Near the horizon the landmarks sink into the ground.
 */
export function standsFor(wanted: Wanted[], view: Viewpoint): Stand[] {
  const { size: globe, camera, height, x: middle, radius, room } = view;
  const horizon = Math.acos(1 / (1 + height));
  const sun = inPicture(camera, SUN);
  const seen = wanted.flatMap((one) => {
    const place = vectorOf(one.city);
    const token = locate(place, view);
    if (!token || one.share <= 0) return [];
    const facing = Math.min(dot(place, camera), 1);
    // Whatever is further away from the camera looks smaller.
    const nearness = height / (1 + height - facing);
    const shown = one.share * nearness * rise(0.01, 0.2, horizon - Math.acos(facing));
    return shown > 0 ? [{ ...one, place, token, shown }] : [];
  });

  const stands = seen.map(({ city, place, token, shown, chosen, rank }) => {
    const full = mix(sizeOn(globe), chosenOn(globe, room), chosen);
    const closest = Math.cos(Math.min(full / globe, Math.PI));
    let size = full;
    for (const other of seen) {
      const facing = dot(place, other.place);
      if (facing < closest || other.city.id === city.id) continue;
      const lead = other.rank - rank;
      const far = (Math.acos(Math.min(facing, 1)) * globe) / within(other.share, 0.01, 1);
      // Of two that matter as much as each other, only one can stay if they are very close.
      const least = 0.75 * full * within(lead + (city.id < other.city.id ? 1 : 0), 0, 1);
      size = Math.min(size, Math.max(far * (1.2 + 1.4 * within(0.5 + 0.5 * lead, 0, 1) ** 2), least));
    }
    size *= shown;
    // It vanishes before it is too small.
    size *= rise(SMALLEST - 3, SMALLEST + 3, size);
    const light = dot(place, sun);
    return {
      ...{ id: city.id, x: token.x, y: token.y - mix(TOKEN, RING, chosen) + OVERLAP - DOWN * size, size, token },
      tilt: (0.24 * (token.x - middle)) / radius,
      // The same two steps as on the ground
      day: 0.45 * rise(-0.46, -0.38, light) + 0.55 * rise(-0.28, -0.2, light),
    };
  });
  const there = stands.filter(({ size }) => size > 1);
  return there.map(({ token, ...stand }) => ({ ...stand, push: pushOf({ ...stand, token }, there, seen) }));
}

type Standing = Omit<Stand, "push"> & { token: Point };

/** How far a landmark has to step aside for the tokens of the other cities and for their landmarks. */
function pushOf(
  { id, x, y, size, token }: Standing,
  stands: Standing[],
  tokens: { city: City; token: Point }[],
): number {
  let [left, right] = [0, 0];
  const away = (from: number, need: number) => {
    if (need <= 0) return;
    if (from >= 0) right = Math.max(right, need);
    else left = Math.max(left, need);
  };
  for (const other of tokens) {
    const [across, at] = [token.x - other.token.x, other.token.y];
    if (Math.abs(across) > size || other.city.id === id) continue;
    // Its ground is wide, and what stands on it is narrower.
    const half = size * mix(0.34, HALF, rise(y - 0.5 * size, y - 0.2 * size, at)) + TOKEN;
    const isBehind =
      rise(y - 0.95 * size - TOKEN, y - 0.8 * size, at) * (1 - rise(y + 0.2 * size, y + DOWN * size + TOKEN, at));
    away(across, (half - Math.abs(across)) * isBehind);
  }
  for (const other of stands) {
    const across = x - other.x;
    const [wide, tall] = [HALF * (size + other.size), 0.3 * (size + other.size)];
    if (Math.abs(across) > wide || other.id === id) continue;
    away(
      across || (id < other.id ? -1e-9 : 0),
      0.5 * (wide - Math.abs(across)) * (1 - rise(0.4 * tall, tall, Math.abs(y - other.y))),
    );
  }
  return within(right - left, -HALF * size, HALF * size);
}

export type Box = { left: number; top: number; right: number; bottom: number };

/** What a landmark covers in the window: its ground, and what stands on it. */
export function boxesOf({ x, y, size, push }: Pick<Stand, "x" | "y" | "size" | "push">): Box[] {
  const box = (half: number, up: number, down: number) => ({
    ...{ left: x + push - half * size, right: x + push + half * size },
    ...{ top: y - up * size, bottom: y + down * size },
  });
  return [box(0.5, 0.26, 0.28), box(0.33, 0.85, -0.26)];
}

/** The landmark at this point. Of two, it is the one further down in the window, which stands in front. */
export function standAt(stands: Stand[], { x, y }: Point): Stand | null {
  const isHit = ({ left, right, top, bottom }: Box) => x >= left && x <= right && y >= top && y <= bottom;
  return stands
    .filter((stand) => boxesOf(stand).some(isHit))
    .reduce<Stand | null>((front, stand) => (front && front.y > stand.y ? front : stand), null);
}

/** A part of the globe on which nothing else can stand: its middle, and how far it reaches from there, in radians. */
export type Clearing = { at: Vector; reach: number };

/** The ground that a landmark covers. */
export function clearingOf(
  { x, y, size, push }: Stand,
  { camera, size: globe, x: across, y: down }: Viewpoint,
): Clearing {
  const [right, up] = [(x + push - across) / globe, (down - y) / globe];
  const near = Math.sqrt(Math.max(1 - right * right - up * up, 0));
  return {
    at: inPicture(camera, [right, up, 0]).map((part, i) => part + near * (camera[i] as number)) as Vector,
    reach: (HALF * size) / globe,
  };
}
