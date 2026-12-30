/** How the sea moves. All times are in milliseconds. */
export type Sea = {
  /** How long its waves have been moving, which tells where they are. */
  age: number;
  /** When someone last did something, or something moved on the globe. */
  stirred: number;
  /** When it was last drawn. */
  seen: number;
  /** How many pictures in a row came late. */
  late: number;
};

/** How long it goes on after it was stirred, and how long of that it takes to calm down. */
const LASTING = 15_000;
const CALMING = 4000;
/** How long it waits before it asks for its next picture. As the screen then takes a moment, that makes 30 a second. */
export const INTERVAL = 25;
/** A computer that takes this long for a picture, so many times in a row, is better off with a sea that stands still. */
const LATE = 150;
const PATIENCE = 10;

export function newSea(): Sea {
  return { age: 0, stirred: Number.NEGATIVE_INFINITY, seen: Number.NEGATIVE_INFINITY, late: 0 };
}

/** How fast it moves, from 0 to 1. */
export function paceOf({ stirred, late }: Sea, now: number): number {
  return late < PATIENCE ? Math.min(Math.max((stirred + LASTING - now) / CALMING, 0), 1) : 0;
}

/** Moves it on to the picture that is being drawn. */
export function flow(sea: Sea, now: number) {
  const pace = paceOf(sea, now);
  const passed = now - sea.seen;
  if (pace > 0) sea.late = passed > LATE ? sea.late + 1 : 0;
  // After a break it goes on from where it was.
  sea.age += pace * Math.min(passed, LATE);
  sea.seen = now;
}
