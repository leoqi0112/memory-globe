import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import type { City } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import { type Label, sidesAtRest, sidesInPassing, sidesInSight, squaresUnder } from "@/features/globe/names";
import { type Leg, routesOf } from "@/features/globe/routes";
import { middleOf, type Place, vectorOf } from "@/features/globe/sphere";
import type { Box } from "@/features/globe/stands";
import { locate, radiusForOutline, type Viewpoint } from "@/features/globe/view";
import { aTrip, stopsAt } from "./records";
import { viewOf as viewIn } from "./views";

const [LONDON, PARIS, ISTANBUL, CAIRO, TOKYO] = ["Q84", "Q90", "Q406", "Q85", "Q1490"] as const;
const PACIFIC = ["Q8684", TOKYO, "Q1489", "Q1486"] as const;
const cityOf = (id: CityId) => CURATED_CITIES.find((city) => city.id === id) as City;
const labelOf = (id: CityId): Label => ({ city: cityOf(id), length: 7 * cityOf(id).name.length, isChosen: false });
const legsThrough = (...cities: CityId[]) =>
  routesOf([aTrip({ stops: stopsAt(...cities) })], CURATED_CITIES).flatMap((route) => route.legs);
const legs = legsThrough(LONDON, PARIS, ISTANBUL, CAIRO);

/** A wide window with the list on the left and an open trip on the right. */
const FRAME = { width: 1440, height: 900, top: 0, right: 432, bottom: 0, left: 425 };
/** The same window without anything beside the globe. */
const OPEN = { ...FRAME, left: 0, right: 0 };
const viewOf = (centre: Place, size: number) => viewIn(centre, size, 716);
const europe = viewOf({ lng: 14, lat: 42 }, 1080);
/** On a globe as small as this, London lies right beside Paris. */
const small = viewOf({ lng: 14, lat: 42 }, 165);

describe("the side of a name on a globe at rest", () => {
  /** The sides on which these names stand, the most important name first. */
  const sides = (names: CityId[], lines: Leg[], view: Viewpoint, frame = FRAME) => {
    const found = sidesAtRest(names.map(labelOf), squaresUnder(lines, view, frame), view, frame);
    return names.map((id) => found.get(id)?.side);
  };

  it("is the right one, as long as nothing is in the way", () => {
    expect(sides([PARIS, ISTANBUL], [], europe)).toEqual(["right", "right"]);
  });

  it("is another one when a line leaves the city there, or passes by", () => {
    // From Paris, the way to Istanbul leads east. The one to Cairo comes from the north.
    expect(sides([PARIS, CAIRO], legs, europe, OPEN)).toEqual(["left", "right"]);
    // The line from Paris to Istanbul leads past London.
    expect(sides([LONDON], [], small)).toEqual(["right"]);
    expect(sides([LONDON], legs, small)).not.toEqual(["right"]);
  });

  it("is one where the name is whole", () => {
    const atPanel = viewOf({ lng: -13, lat: 48.86 }, 1500);
    expect(sides([PARIS], [], atPanel)).toEqual(["left"]);
    // Without the panel, there is more room.
    expect(sides([PARIS], [], atPanel, OPEN)).toEqual(["right"]);
  });

  it("is away from the lines, but never under the list", () => {
    // The list ends right beside Tokyo there, and its line leads away to the right.
    const pacific = viewOf(middleOf(PACIFIC.map(cityOf)).middle, radiusForOutline(262, 900));
    const beside = { ...FRAME, left: 460 };
    expect(sides([TOKYO], [], pacific, beside)).toEqual(["right"]);
    expect(sides([TOKYO], legsThrough(...PACIFIC), pacific, beside)).toEqual(["below"]);
    const atList = viewOf({ lng: 13.4, lat: 48.86 }, 1500);
    expect(sides([PARIS], legs, atList, { ...FRAME, left: 480 })).toEqual(["below"]);
    expect(sides([PARIS], legs, atList, OPEN)).toEqual(["left"]);
  });

  it("leaves room for the other tokens, and for the names that matter more", () => {
    // On the right of London lies the token of Paris.
    expect(sides([LONDON, PARIS], [], small)).toEqual(["left", "right"]);
    // One right above the other, so close that only one of the names fits on the right.
    const labelAt = (id: CityId, lat: number): Label => ({
      ...labelOf(PARIS),
      city: { ...cityOf(PARIS), id, lng: 14, lat },
    });
    const [above, below] = [labelAt("Q1", 42.9), labelAt("Q2", 42)];
    const found = (...labels: Label[]) => {
      const sides = sidesAtRest(labels, new Set(), europe, FRAME);
      return labels.map(({ city }) => sides.get(city.id)?.side);
    };
    expect(found(above, below)).toEqual(["right", "left"]);
    expect(found(below, above)).toEqual(["right", "left"]);
  });

  it("keeps no room for a name that a window would cover in part, because nobody gets to see it", () => {
    const labelAt = (id: CityId, lng: number, lat: number, length: number): Label => ({
      ...{ city: { ...cityOf(PARIS), id, lng, lat }, length, isChosen: false },
    });
    const [long, near] = [labelAt("Q1", 14, 42, 600), labelAt("Q2", 14, 41.2, 40)];
    const found = sidesAtRest([long, near], new Set(), europe, FRAME);
    expect(found.get("Q1")?.isWhole).toBe(false);
    expect(found.get("Q2")).toEqual({ side: "right", isWhole: true });
    // Without the windows it is there, and the other one has to give way.
    const open = sidesAtRest([long, near], new Set(), europe, OPEN);
    expect(open.get("Q1")).toEqual({ side: "right", isWhole: true });
    expect(open.get("Q2")).toEqual({ side: "left", isWhole: true });
  });

  it("is of no concern to the others when a name fits nowhere", () => {
    const [long, short] = [{ ...labelOf(PARIS), length: 2000 }, labelOf(ISTANBUL)];
    expect(sidesAtRest([long, short], new Set(), europe, FRAME).get(ISTANBUL)?.side).toBe("right");
  });

  it("is one where it covers none of the landmarks, if there is one", () => {
    const { x, y } = locate(vectorOf(cityOf(PARIS)), europe) ?? { x: 0, y: 0 };
    const sideBeside = (...landmarks: Box[]) =>
      sidesAtRest([labelOf(PARIS)], new Set(), europe, FRAME, landmarks).get(PARIS)?.side;
    const right = { left: x + 20, top: y - 40, right: x + 90, bottom: y + 40 };
    const left = { ...right, left: x - 90, right: x - 20 };
    expect(sideBeside()).toBe("right");
    expect(sideBeside(right)).toBe("left");
    expect(sideBeside(right, left)).toBe("below");
    // The one of the city itself stands behind its token.
    expect(sideBeside(right, left, { left: x - 40, top: y - 90, right: x + 40, bottom: y - 8 })).toBe("below");
  });

  it("has room for the second line of a name as well", () => {
    // The window ends so close below the token that only one line fits beside it.
    const { y } = locate(vectorOf(cityOf(PARIS)), europe) ?? { y: 0 };
    const low = { ...FRAME, bottom: FRAME.height - y - 12 };
    const placeOf = (label: Label) => sidesAtRest([label], new Set(), europe, low).get(PARIS);
    expect(placeOf(labelOf(PARIS))).toEqual({ side: "right", isWhole: true });
    expect(placeOf({ ...labelOf(PARIS), isDouble: true })).toEqual({ side: "above", isWhole: true });
  });

  it("is nowhere behind the globe, or for a token without a name", () => {
    expect(sides([PARIS], [], viewOf({ lng: 180, lat: -48 }, 400))).toEqual([undefined]);
    expect(sidesAtRest([{ ...labelOf(PARIS), length: 0 }], new Set(), europe, FRAME).size).toBe(0);
  });
});

describe("the sides on which a name can be seen while the globe turns", () => {
  const ALL = "right left below above";
  const seenAt = (lng: number, frame = FRAME) =>
    sidesInSight(ALL, labelOf(PARIS), viewOf({ lng, lat: 48.86 }, 1080), frame);

  it("are all of them in the middle of the globe", () => {
    expect(seenAt(2)).toBe(ALL);
  });

  it("are only those where nothing cuts it off, and none under a window", () => {
    // On its way out to the right it reaches the panel, and at last its token does.
    expect(seenAt(-19)).toBe("left below above");
    expect(seenAt(-23)).toBe("left");
    expect(seenAt(-30)).toBe("");
    // Without the panel there is more room.
    expect(seenAt(-23, OPEN)).toBe(ALL);
  });

  it("keep their order, the best one first", () => {
    const view = viewOf({ lng: -19, lat: 48.86 }, 1080);
    expect(sidesInSight("above left right below", labelOf(PARIS), view, FRAME)).toBe("above left below");
  });

  it("do not matter for a city behind the globe", () => {
    expect(seenAt(-170)).toBe(ALL);
  });
});

describe("the sides of a name that comes by", () => {
  const sides = (id: CityId, lines: Leg[], view: Viewpoint) =>
    sidesInPassing(labelOf(id), squaresUnder(lines, view, FRAME), view).split(" ");

  it("are all four, those away from the lines first", () => {
    expect(sides(PARIS, [], europe)).toEqual(["right", "left", "below", "above"]);
    expect(sides(PARIS, legs, europe)[0]).toBe("left");
    expect(sides(PARIS, legs, europe).slice(-2)).toContain("right");
    expect(sides(CAIRO, legs, europe)[0]).toBe("right");
    expect(sides(CAIRO, legs, europe).at(-1)).toBe("above");
  });
});
