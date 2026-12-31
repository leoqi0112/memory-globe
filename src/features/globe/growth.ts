import type { City } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import { type Stand, standsFor, type Wanted } from "./stands";
import type { Viewpoint } from "./view";

/** A number on its way to another one, as if it hung on a spring. */
type Spring = { at: number; speed: number; to: number };

/** The landmark of a city, which can still be coming, growing or going. */
type Life = {
  city: City;
  /** Until then it waits for the others that come before it. */
  since: number;
  share: Spring;
  chosen: Spring;
  rank: Spring;
  /** How far it has stepped aside, while it can be seen. */
  push: Spring | null;
};

/** The landmarks that are there, and when they have last been moved on. */
export type Growth = { lives: Map<CityId, Life>; last: number; isMoving: boolean };
export const newGrowth = (): Growth => ({ lives: new Map(), last: 0, isMoving: false });

/** A landmark as it is drawn: how far it is turned to its left, and how many times as high as usual it is. */
export type Shown = Stand & { city: City; turn: number; stretch: number };

/** How quickly they swing, and how much of that is lost on the way: with less than 1, they go a little too far at first. */
const PACE = 13;
const BOUNCY = 0.52;
const SMOOTH = 1;
/** How fast it starts when it hops. */
const HOP = 2.4;
/** A landmark follows this long after the one before, but all of them are there soon. In milliseconds. */
const APART = 90;
const ALL_WITHIN = 1200;
/** How far the two of the globe's edges turn the landmarks, so that they show their other side. */
const SWAY = 0.32;

const still = (at: number): Spring => ({ at, speed: 0, to: at });

/** Moves it on, and says whether it still moves after that. */
function swing(spring: Spring, seconds: number, loss: number): boolean {
  const steps = Math.ceil(seconds / 0.006);
  const step = seconds / steps;
  for (let i = 0; i < steps; i++) {
    spring.speed += ((spring.to - spring.at) * PACE * PACE - 2 * loss * PACE * spring.speed) * step;
    spring.at += spring.speed * step;
  }
  const isMoving = Math.abs(spring.to - spring.at) > 0.002 || Math.abs(spring.speed) > 0.02;
  if (!isMoving) [spring.at, spring.speed] = [spring.to, 0];
  return isMoving;
}

/** From now on it is these landmarks that should be there. New ones come up from west to east, the others change or go. */
export function plant({ lives }: Growth, wanted: Wanted[], now: number) {
  const fresh = wanted.filter(({ city }) => !lives.has(city.id)).toSorted((a, b) => a.city.lng - b.city.lng);
  for (const [i, { city, rank }] of fresh.entries()) {
    const since = now + i * Math.min(APART, ALL_WITHIN / fresh.length);
    lives.set(city.id, { ...{ city, since, push: null }, share: still(0), chosen: still(0), rank: still(rank) });
  }
  const goals = new Map(wanted.map((goal) => [goal.city.id, goal]));
  for (const [id, life] of lives) {
    const goal = goals.get(id);
    life.share.to = goal?.share ?? 0;
    life.chosen.to = goal?.chosen ?? 0;
    life.rank.to = goal?.rank ?? life.rank.to;
  }
}

/** Lets a landmark hop, unless it is on the move anyway. */
export function nudge({ lives }: Growth, id: CityId) {
  const share = lives.get(id)?.share;
  if (share && Math.abs(share.to - share.at) < 0.02 && Math.abs(share.speed) < 0.1) share.speed = HOP;
}

/** Where the landmarks are now, a moment after the last time. Without `isLively` they are where they belong at once. */
export function grow(growth: Growth, view: Viewpoint, now: number, isLively: boolean): Shown[] {
  // Nobody has seen what happened during a longer break.
  const seconds = isLively ? Math.min(now - growth.last, 80) / 1000 : 0;
  growth.last = now;
  growth.isMoving = false;
  const move = (spring: Spring, loss: number) => {
    if (!isLively) [spring.at, spring.speed] = [spring.to, 0];
    else if (seconds > 0 && swing(spring, seconds, loss)) growth.isMoving = true;
  };

  for (const [id, life] of growth.lives) {
    if (isLively && now < life.since) {
      growth.isMoving = true;
      continue;
    }
    // Whatever goes does so without another jump.
    move(life.share, life.share.to ? BOUNCY : SMOOTH);
    move(life.chosen, BOUNCY + 0.1);
    move(life.rank, SMOOTH);
    if (life.share.to === 0 && life.share.at <= 0.01) growth.lives.delete(id);
  }

  const wanted = [...growth.lives.values()].map(({ city, share, chosen, rank }) => ({
    ...{ city, share: Math.max(share.at, 0), chosen: Math.max(chosen.at, 0), rank: rank.at },
  }));
  const stands = new Map(standsFor(wanted, view).map((stand) => [stand.id, stand]));
  return [...growth.lives].flatMap(([id, life]) => {
    const stand = stands.get(id);
    if (!stand) {
      life.push = null;
      return [];
    }
    life.push ??= still(stand.push);
    life.push.to = stand.push;
    move(life.push, SMOOTH);
    const stretch = 1 + 0.045 * life.share.speed + 0.055 * life.chosen.speed;
    return [
      {
        ...{ ...stand, push: life.push.at, city: life.city },
        turn: (SWAY * (stand.x - view.x)) / view.radius,
        stretch: Math.min(Math.max(stretch, 0.75), 1.35),
      },
    ];
  });
}
