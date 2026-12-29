import { readFileSync } from "node:fs";
import { describe, expect, it, test } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import { type PlaceList, readPlaces } from "@/data/places";
import { City, formatPlace } from "@/domain/city";
import { search, simplify } from "@/domain/search";

const list: PlaceList = JSON.parse(readFileSync(new URL("../../src/data/places.json", import.meta.url), "utf8"));
const places = readPlaces(list);
const cities = places.map(({ city }) => city);

describe("the list of places", () => {
  it("has thousands of valid places, in nearly every country and each only once", () => {
    expect(cities.length).toBeGreaterThan(9000);
    for (const city of cities) expect(City.safeParse(city), city.name).toMatchObject({ success: true });
    expect(new Set(cities.map(({ id }) => id)).size).toBe(cities.length);
    expect(new Set(cities.map(({ countryCode }) => countryCode)).size).toBeGreaterThan(200);
  });

  it("names a country for every code, and a region where there is no country", () => {
    const codes = new Set(list.places.map(([, , code]) => code).filter(Boolean));
    expect([...codes].filter((code) => !list.countries[code])).toEqual([]);
    expect(Object.keys(list.countries).filter((code) => !codes.has(code))).toEqual([]);
    const without = cities.filter(({ country }) => country === null);
    // Jerusalem has neither. Everywhere else, the region says which of the disputed areas it is.
    expect(without.filter(({ region }) => region === null).map(({ name }) => name)).toEqual(["Jerusalem"]);
  });

  it("never shows two places that nobody could tell apart", () => {
    const labels = cities.map((city) => simplify(`${city.name} ${formatPlace(city) ?? ""}`));
    expect(labels.filter((label, i) => labels.indexOf(label) !== i)).toEqual([]);
  });

  it("contains the curated cities, where they are", () => {
    for (const curated of CURATED_CITIES) {
      const listed = cities.find(({ id }) => id === curated.id);
      // The list calls one of them New York City.
      expect(listed?.name, curated.name).toMatch(new RegExp(`^${curated.name}`));
      expect(listed?.countryCode).toBe(curated.countryCode);
      expect(Math.hypot((listed?.lat ?? 0) - curated.lat, (listed?.lng ?? 0) - curated.lng)).toBeLessThan(0.3);
    }
  });
});

test.each([
  ["roma", "Rome"],
  ["münchen", "Munich"],
  ["kyo", "Kyoto"],
  ["peking", "Beijing"],
  ["saigon", "Ho Chi Minh City"],
  ["firenze", "Florence"],
  ["st petersburg", "Saint Petersburg"],
  ["san fr", "San Francisco"],
  ["santorini", "Santorini"],
  ["zurich", "Zurich"],
  ["krakow", "Kraków"],
  ["venezia", "Venice"],
  ["kiev", "Kyiv"],
  ["bruges", "Bruges"],
  ["reykjavik", "Reykjavík"],
  ["new york", "New York City"],
  ["atlantis", null],
])("%j leads to %s", (typed, expected) => {
  expect(search(places, typed)[0]?.city.name ?? null).toBe(expected);
});
