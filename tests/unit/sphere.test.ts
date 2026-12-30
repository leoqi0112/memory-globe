import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import { compassAt, dot, middleOf, type Place, placeOf, SIGHT, vectorOf } from "@/features/globe/sphere";

const city = (name: string) => {
  const found = CURATED_CITIES.find((candidate) => candidate.name === name);
  if (!found) throw new Error(`${name} is not a curated city`);
  return found;
};
const degrees = (radians: number) => (radians * 180) / Math.PI;

describe("a place on the globe", () => {
  it("survives the way there and back", () => {
    for (const place of [
      { lng: 139.69, lat: 35.69 },
      { lng: -179.5, lat: -41 },
      { lng: 0, lat: 84.9 },
    ]) {
      const { lng, lat } = placeOf(vectorOf(place));
      expect(lng).toBeCloseTo(place.lng);
      expect(lat).toBeCloseTo(place.lat);
    }
  });

  it("knows east from north", () => {
    const { east, north } = compassAt(vectorOf({ lng: 90, lat: 0 }));
    for (const [found, expected] of [
      [east, vectorOf({ lng: 180, lat: 0 })],
      [north, vectorOf({ lng: 0, lat: 90 })],
    ] as const)
      for (const [i, value] of expected.entries()) expect(found[i]).toBeCloseTo(value);
  });
});

describe("the middle of some places", () => {
  it("is the place itself when there is only one", () => {
    const { middle, reach } = middleOf([city("Mumbai")]);
    expect(middle.lat).toBeCloseTo(city("Mumbai").lat);
    expect(middle.lng).toBeCloseTo(city("Mumbai").lng);
    expect(reach).toBeCloseTo(0, 5);
  });

  it("lies halfway between those that are furthest apart, however many there are in between or on one side", () => {
    const equator = (...lngs: number[]): Place[] => lngs.map((lng) => ({ lng, lat: 0 }));
    for (const places of [equator(10, 50), equator(10, 11, 12, 13, 50), equator(50, 30, 10)]) {
      const { middle, reach } = middleOf(places);
      expect(middle.lng).toBeCloseTo(30, 0);
      expect(degrees(reach)).toBeCloseTo(20, 0);
    }
  });

  it("does not take the long way round at the date line", () => {
    const { middle, reach } = middleOf([
      { lng: 170, lat: 0 },
      { lng: -170, lat: 0 },
    ]);
    expect(Math.abs(middle.lng)).toBeCloseTo(180, 0);
    expect(degrees(reach)).toBeCloseTo(10, 0);
  });

  it("is where most of them are in sight when no side of the globe has them all", () => {
    const { middle, reach } = middleOf(["Seoul", "Buenos Aires", "Tokyo", "Mexico City"].map(city));
    expect(reach).toBeGreaterThan(SIGHT);
    const angleTo = (name: string) => Math.acos(dot(vectorOf(middle), vectorOf(city(name))));
    // Somewhere over the Pacific. Only Buenos Aires is out of sight.
    for (const name of ["Seoul", "Tokyo", "Mexico City"]) expect(angleTo(name)).toBeLessThan(SIGHT);
    expect(angleTo("Buenos Aires")).toBeGreaterThan(SIGHT);
  });

  it("copes with places that are exactly opposite each other", () => {
    const { middle, reach } = middleOf([
      { lng: 0, lat: 0 },
      { lng: 180, lat: 0 },
    ]);
    expect(Number.isFinite(middle.lng + middle.lat)).toBe(true);
    expect(degrees(reach)).toBeCloseTo(180, 0);
  });
});
