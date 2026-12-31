import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import type { City } from "@/domain/city";
import { grow, newGrowth, nudge, plant } from "@/features/globe/growth";
import { dot, type Place, vectorOf } from "@/features/globe/sphere";
import { boxesOf, clearingOf, lowered, standAt, standsFor, type Wanted } from "@/features/globe/stands";
import { locate, type Viewpoint } from "@/features/globe/view";
import { viewOf, WINDOW } from "./views";

const cityOf = (name: string) => CURATED_CITIES.find((city) => city.name === name) as City;
const [LONDON, PARIS, ISTANBUL, CAIRO, SYDNEY] = ["London", "Paris", "Istanbul", "Cairo", "Sydney"].map(cityOf) as [
  ...[City, City, City, City, City],
];
const want = (city: City, change: Partial<Wanted> = {}): Wanted => ({
  ...{ city, share: 1, chosen: 0, rank: 0 },
  ...change,
});
const EUROPE = { lng: 14, lat: 44 };
const tokenOf = (city: City, view: Viewpoint) => locate(vectorOf(city), view) ?? { x: Number.NaN, y: Number.NaN };

describe("a landmark on the globe", () => {
  it("stands right behind the token of its city, and all of it can be seen", () => {
    const view = viewOf(EUROPE, 1080);
    const [stand] = standsFor([want(ISTANBUL)], view);
    const token = tokenOf(ISTANBUL, view);
    expect(stand?.x).toBeCloseTo(token.x);
    const boxes = boxesOf(stand as NonNullable<typeof stand>);
    // Its ground ends a few pixels below the upper edge of the token.
    const lowest = Math.max(...boxes.map(({ bottom }) => bottom));
    expect(lowest).toBeLessThan(token.y);
    expect(lowest).toBeGreaterThan(token.y - 30);
    expect(stand?.size).toBeGreaterThan(80);
  });

  it("is larger from close by, and when its city is chosen", () => {
    const sizeOn = (globe: number, chosen = 0) =>
      standsFor([want(CAIRO, { chosen })], viewOf(CAIRO, globe))[0]?.size ?? 0;
    expect(sizeOn(430)).toBeGreaterThan(35);
    expect(sizeOn(1080)).toBeGreaterThan(1.5 * sizeOn(430));
    expect(sizeOn(3000)).toBeLessThan(200);
    expect(sizeOn(1080, 1)).toBeGreaterThan(1.2 * sizeOn(1080));
  });

  it("is not there on the other side of the globe, and sinks into the ground on its way there", () => {
    expect(standsFor([want(SYDNEY)], viewOf(EUROPE, 430))).toEqual([]);
    const sizes = [0, 30, 50, 60, 66, 70, 74].map(
      (away) => standsFor([want(CAIRO)], viewOf({ lng: CAIRO.lng - away, lat: 0 }, 430))[0]?.size ?? 0,
    );
    expect(sizes).toEqual(sizes.toSorted((a, b) => b - a));
    expect(sizes.at(-1)).toBeLessThan(5);
  });

  it("shares the room with the one next to it, and gives most of it to the one that matters more", () => {
    // From here, London lies less than 40 pixels from Paris.
    const view = viewOf(EUROPE, 600);
    const [london, paris] = standsFor([want(LONDON, { rank: 0 }), want(PARIS, { rank: 1 })], view);
    const alone = standsFor([want(LONDON)], view)[0]?.size ?? 0;
    expect(london?.size).toBeLessThan(alone + 0.001);
    expect(paris?.size).toBeLessThan(0.8 * (london?.size ?? 0));
    // From closer by there is room for both.
    const close = standsFor([want(LONDON), want(PARIS)], viewOf(EUROPE, 3000));
    for (const { size } of close) expect(size).toBeGreaterThan(140);
  });

  it("steps aside when it would stand on the token of another city", () => {
    const view = viewOf(EUROPE, 1080);
    const token = tokenOf(ISTANBUL, view);
    // A city so far north of Istanbul that its token lies in the middle of the landmark
    const north: City = { ...PARIS, id: "Q1", lng: ISTANBUL.lng + 0.6, lat: ISTANBUL.lat + 3.2 };
    const stands = standsFor([want(ISTANBUL), want(north, { share: 0.001 })], view);
    const stand = stands.find(({ id }) => id === ISTANBUL.id) as (typeof stands)[number];
    expect(Math.abs(stand.push)).toBeGreaterThan(10);
    const at = tokenOf(north, view);
    expect(at.y).toBeLessThan(token.y);
    const [, upper] = boxesOf(stand) as [unknown, ReturnType<typeof boxesOf>[number]];
    expect(at.x < upper.left || at.x > upper.right).toBe(true);
  });

  it("can be pressed: its ground and what stands on it, but not the air beside that", () => {
    const view = viewOf(EUROPE, 1080);
    const stands = standsFor([want(LONDON), want(ISTANBUL), want(CAIRO)], view);
    const istanbul = stands.find(({ id }) => id === ISTANBUL.id) as (typeof stands)[number];
    expect(standAt(stands, istanbul)?.id).toBe(ISTANBUL.id);
    expect(standAt(stands, { x: istanbul.x, y: istanbul.y - 0.7 * istanbul.size })?.id).toBe(ISTANBUL.id);
    expect(standAt(stands, { x: istanbul.x + 0.45 * istanbul.size, y: istanbul.y - 0.7 * istanbul.size })).toBeNull();
    expect(standAt(stands, { x: 40, y: 40 })).toBeNull();
    // Of two at the same spot it is the one in front.
    const behind: typeof istanbul = { ...istanbul, id: "Q1", y: istanbul.y - 20 };
    expect(standAt([istanbul, behind], istanbul)?.id).toBe(ISTANBUL.id);
    expect(standAt([behind, istanbul], istanbul)?.id).toBe(ISTANBUL.id);
  });

  it("keeps the trees off its ground, and that is where it is drawn", () => {
    const view = viewOf(EUROPE, 1080);
    const [stand] = standsFor([want(ISTANBUL)], view);
    const { at, reach } = clearingOf(stand as NonNullable<typeof stand>, view);
    const middle = locate(at, view) ?? { x: 0, y: 0 };
    expect(Math.hypot(...at)).toBeCloseTo(1);
    expect(Math.abs(middle.x - (stand?.x ?? 0))).toBeLessThan(6);
    expect(Math.abs(middle.y - (stand?.y ?? 0))).toBeLessThan(6);
    expect(reach * 1080).toBeCloseTo(0.52 * (stand?.size ?? 0));
  });

  it("lies in the shade on the side that is turned away from the sun", () => {
    const view = viewOf({ lng: 0, lat: 0 }, 430);
    const dayAt = (lng: number, lat: number) => standsFor([want({ ...CAIRO, lng, lat })], view)[0]?.day;
    expect(dayAt(0, 0)).toBe(1);
    expect(dayAt(-40, 30)).toBe(1);
    expect(dayAt(50, -45)).toBeLessThan(0.6);
  });
});

describe("the landmark of the chosen city", () => {
  const chosenIn = (room: number, globe: number) => {
    const down = lowered(globe, room);
    // The camera looks past the city, so that the city comes to lie lower.
    const view = { ...viewOf(ISTANBUL, globe), room, y: room / 2 + down };
    const [stand] = standsFor([want(ISTANBUL, { chosen: 1 })], view);
    return { down, view, stand: stand as NonNullable<typeof stand> };
  };

  it("leaves its city in the middle of the window on a desktop", () => {
    for (const room of [700, 900, 1200]) expect(lowered(1080, room)).toBe(0);
  });

  it("is whole in every window that is not a mere slit, together with the ring around the token", () => {
    for (const room of [200, 260, 320, 400, 500, 620, 900])
      for (const globe of [430, 900, 1500, 3000]) {
        const { down, stand } = chosenIn(room, globe);
        const token = room / 2 + down;
        expect(stand.y - 1.03 * stand.size, `${room} ${globe}`).toBeGreaterThan(0);
        expect(token + 19, `${room} ${globe}`).toBeLessThan(room);
        expect(stand.size, `${room} ${globe}`).toBeGreaterThan(60);
      }
  });
});

describe("how landmarks come and go", () => {
  const view = viewOf(EUROPE, 1080);
  /** Lets some time pass, picture after picture, and tells what was seen in each. */
  const run = (growth: ReturnType<typeof newGrowth>, from: number, until: number) => {
    const pictures = [];
    for (let now = from; now <= until; now += 16) pictures.push(grow(growth, view, now, true));
    return pictures;
  };
  const sizesOf = (pictures: ReturnType<typeof run>, { id }: City) =>
    pictures.map((shown) => shown.find((one) => one.id === id)?.size ?? 0);

  it("they spring up one after the other from west to east, a little too high at first, and then stand still", () => {
    const growth = newGrowth();
    plant(growth, [want(CAIRO), want(LONDON), want(ISTANBUL)], 0);
    const pictures = run(growth, 0, 3000);
    const firstOf = (city: City) => sizesOf(pictures, city).findIndex((size) => size > 0);
    expect(firstOf(LONDON)).toBeLessThan(firstOf(ISTANBUL));
    expect(firstOf(ISTANBUL)).toBeLessThan(firstOf(CAIRO));
    const sizes = sizesOf(pictures, CAIRO);
    expect(Math.max(...sizes)).toBeGreaterThan(1.05 * (sizes.at(-1) ?? 0));
    expect(sizes.at(-1)).toBeCloseTo(standsFor([want(CAIRO)], view)[0]?.size ?? 0);
    expect(growth.isMoving).toBe(false);
    for (const { stretch } of pictures.at(-1) ?? []) expect(stretch).toBe(1);
  });

  it("they go without another jump, and are forgotten then", () => {
    const growth = newGrowth();
    plant(growth, [want(CAIRO), want(LONDON)], 0);
    run(growth, 0, 3000);
    plant(growth, [want(LONDON)], 3000);
    const sizes = sizesOf(run(growth, 3000, 6000), CAIRO);
    expect(sizes).toEqual(sizes.toSorted((a, b) => b - a));
    expect(sizes.at(-1)).toBe(0);
    expect([...growth.lives.keys()]).toEqual([LONDON.id]);
  });

  it("the one of the chosen city grows, and the others stay as they are", () => {
    const growth = newGrowth();
    plant(growth, [want(CAIRO), want(LONDON)], 0);
    const before = run(growth, 0, 3000);
    plant(growth, [want(CAIRO, { chosen: 1 }), want(LONDON)], 3000);
    const after = run(growth, 3000, 6000);
    const last = (pictures: ReturnType<typeof run>, city: City) => sizesOf(pictures, city).at(-1) ?? 0;
    expect(last(after, CAIRO)).toBeGreaterThan(1.2 * last(before, CAIRO));
    expect(last(after, LONDON)).toBeCloseTo(last(before, LONDON));
  });

  it("they are simply there for people who do not like things to move", () => {
    const growth = newGrowth();
    plant(growth, [want(CAIRO), want(LONDON)], 0);
    const shown = grow(growth, view, 0, false);
    for (const { id, size } of standsFor([want(CAIRO), want(LONDON)], view))
      expect(shown.find((one) => one.id === id)?.size).toBe(size);
    expect(shown).toHaveLength(2);
    expect(growth.isMoving).toBe(false);
  });

  it("they hop when someone points at them, but not again before they have landed", () => {
    const growth = newGrowth();
    plant(growth, [want(CAIRO)], 0);
    const [size] = sizesOf(run(growth, 0, 3000).slice(-1), CAIRO) as [number];
    nudge(growth, CAIRO.id);
    const [first] = sizesOf(run(growth, 3016, 3048).slice(-1), CAIRO) as [number];
    expect(first).toBeGreaterThan(size);
    nudge(growth, CAIRO.id);
    const hop = sizesOf(run(growth, 3064, 5000), CAIRO);
    expect(Math.max(...hop)).toBeLessThan(1.25 * size);
    expect(hop.at(-1)).toBeCloseTo(size);
    // Nothing happens for a city without a landmark.
    expect(() => nudge(growth, "Q1")).not.toThrow();
  });

  it("they never turn up all at once, however long the last picture took", () => {
    const growth = newGrowth();
    plant(growth, [want(CAIRO)], 0);
    grow(growth, view, 0, true);
    const [shown] = grow(growth, view, 60_000, true);
    expect(shown?.size ?? 0).toBeLessThan(0.8 * (standsFor([want(CAIRO)], view)[0]?.size ?? 0));
  });

  it("they turn a little with the globe, so that one sees their other side", () => {
    const growth = newGrowth();
    plant(growth, [want(LONDON), want(ISTANBUL)], 0);
    const shown = grow(growth, view, 0, false);
    const turnOf = ({ id }: City) => shown.find((one) => one.id === id)?.turn ?? 0;
    expect(turnOf(LONDON)).toBeLessThan(-0.02);
    expect(turnOf(ISTANBUL)).toBeGreaterThan(0.02);
  });
});

describe("where the places of these tests are", () => {
  it("is on this side of the globe", () => {
    const facing = (city: Place) => dot(vectorOf(city), vectorOf(EUROPE));
    for (const city of [LONDON, PARIS, ISTANBUL, CAIRO]) expect(facing(city)).toBeGreaterThan(0.8);
    expect(WINDOW.height).toBe(900);
  });
});
