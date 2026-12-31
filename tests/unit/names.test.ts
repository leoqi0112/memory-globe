import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import type { City } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import { type Label, sidesAtRest, sidesInPassing, squaresUnder } from "@/features/globe/names";
import { type Leg, routesOf } from "@/features/globe/routes";
import { middleOf, type Place, vectorOf } from "@/features/globe/sphere";
import { cameraHeight, outlineOf, radiusForOutline, type Viewpoint } from "@/features/globe/view";
import { aTrip } from "./records";

const [LONDON, PARIS, ISTANBUL, CAIRO, TOKYO] = ["Q84", "Q90", "Q406", "Q85", "Q1490"] as const;
const PACIFIC = ["Q8684", TOKYO, "Q1489", "Q1486"] as const;
const cityOf = (id: CityId) => CURATED_CITIES.find((city) => city.id === id) as City;
const labelOf = (id: CityId): Label => ({ city: cityOf(id), length: 7 * cityOf(id).name.length, isChosen: false });
const legsThrough = (...cities: CityId[]) =>
  routesOf(
    [aTrip({ stops: cities.map((cityId, i) => ({ id: `stop-${i}`, cityId }) as const) })],
    CURATED_CITIES,
  ).flatMap((route) => route.legs);
const legs = legsThrough(LONDON, PARIS, ISTANBUL, CAIRO);

/** A wide window with the list on the left and an open trip on the right. */
const FRAME = { width: 1440, height: 900, top: 0, right: 432, bottom: 0, left: 425 };
/** The same window without anything beside the globe. */
const OPEN = { ...FRAME, left: 0, right: 0 };
const viewOf = (centre: Place, size: number) => ({
  ...{ x: 716, y: 450, size, radius: outlineOf(size, 900) },
  ...{ camera: vectorOf(centre), height: cameraHeight(size, 900) },
});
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

  it("is nowhere behind the globe, or for a token without a name", () => {
    expect(sides([PARIS], [], viewOf({ lng: 180, lat: -48 }, 400))).toEqual([undefined]);
    expect(sidesAtRest([{ ...labelOf(PARIS), length: 0 }], new Set(), europe, FRAME).size).toBe(0);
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
