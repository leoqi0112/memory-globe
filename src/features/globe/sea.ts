/** How the sea moves. All times are in milliseconds. */
export type Sea = {
  /** How long its waves have been moving, which tells where they are. */
  age: number;
  /** When someone last did something, or something moved on the globe. */
  stirred: number;
  /** When it was last drawn. */
  seen: number;
};

/** How long it goes on after it was stirred, and how long of that it takes to calm down. */
const LASTING = 15_000;
const CALMING = 4000;
/** How long it waits before it asks for its next picture. As the screen then takes a moment, that makes 30 a second. */
export const INTERVAL = 25;
/** It does not move on by more than this from one picture to the next. After a break it goes on from where it was. */
const LARGEST_STEP = 150;

export function newSea(): Sea {
  return { age: 0, stirred: Number.NEGATIVE_INFINITY, seen: Number.NEGATIVE_INFINITY };
}

/** How fast it moves, from 0 to 1. */
export function paceOf({ stirred }: Sea, now: number): number {
  return Math.min(Math.max((stirred + LASTING - now) / CALMING, 0), 1);
}

/** Moves it on to the picture that is being drawn. */
export function flow(sea: Sea, now: number) {
  sea.age += paceOf(sea, now) * Math.min(now - sea.seen, LARGEST_STEP);
  sea.seen = now;
}
