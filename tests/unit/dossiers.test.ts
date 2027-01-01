import { describe, expect, it, test } from "vitest";
import { curatedSource } from "@/culture/curated-source";
import { CURATED_CITIES } from "@/data/cities";
import { DOSSIERS, DOSSIERS_CHECKED } from "@/data/dossiers";
import { CURATED_WORKS } from "@/data/works";
import { PartialDate } from "@/domain/dates";
import { cityMapLink, directionsLink, highlightMapLink, michelinLink, placeMapLink } from "@/domain/links";
import { aCity } from "./records";

const ids = CURATED_CITIES.map(({ id }) => id).toSorted();

describe("the dossiers", () => {
  it("exist for the curated cities and no others", () => {
    expect([...DOSSIERS.keys()].toSorted()).toEqual(ids);
    expect([...CURATED_WORKS.keys()].toSorted()).toEqual(ids);
    expect(PartialDate.safeParse(DOSSIERS_CHECKED).success).toBe(true);
  });

  it.each(CURATED_CITIES)("describe where to go, stay and eat in $name", (city) => {
    const { places, stays, restaurants, michelin } = DOSSIERS.get(city.id) ?? expect.fail("no dossier");
    expect([places.length, stays.length, restaurants.length]).toEqual([3, 2, 3]);
    const all = [...places, ...stays, ...restaurants];
    expect(new Set(all.map(({ name }) => name)).size).toBe(all.length);
    // Short enough for one or two lines, and not a sentence.
    for (const { note } of all) expect(note).toMatch(/^.{10,60}[^.]$/);
    expect(michelin.path).toMatch(
      michelin.lists === "restaurants" ? /^(\/[\w-]+)+\/restaurants$/ : /^(\/[\w-]+)+\/hotels-stays\/[\w-]+$/,
    );
  });

  it.each(CURATED_CITIES)("name books, films and a series for $name", async (city) => {
    const works = await curatedSource.worksOf(city);
    const count = (kind: string) => works.filter((work) => work.kind === kind).length;
    expect([count("book"), count("film"), count("series")]).toEqual([2, 2, 1]);
    for (const { title, maker, year, link } of works) {
      expect(Math.min(title.length, maker.length)).toBeGreaterThan(2);
      expect(year).toBeGreaterThan(1800);
      expect(year).toBeLessThan(2027);
      expect(link).toMatch(/^https:\/\/(openlibrary\.org\/works\/OL\d+W|www\.themoviedb\.org\/(movie|tv)\/\d+)$/);
    }
  });

  it("never lead to the same book, film or series twice", () => {
    const links = [...CURATED_WORKS.values()].flat().map(({ link }) => link);
    expect(new Set(links).size).toBe(links.length);
  });

  it("have nothing about other cities, which is not an error", async () => {
    expect(await curatedSource.worksOf(aCity())).toEqual([]);
  });
});

test("map links look for a city by its name and country, whatever characters those contain", () => {
  const queryOf = (link: string) => {
    const { origin, pathname, searchParams } = new URL(link);
    expect(`${origin}${pathname}`).toBe("https://www.google.com/maps/search/");
    expect(searchParams.get("api")).toBe("1");
    return searchParams.get("query");
  };
  expect(cityMapLink(aCity())).toBe("https://www.google.com/maps/search/?api=1&query=Kyoto%2C+Japan");
  expect(queryOf(cityMapLink(aCity({ name: "Portland", region: "Maine", country: "United States" })))).toBe(
    "Portland, Maine, United States",
  );
  expect(queryOf(cityMapLink(aCity({ name: "Jerusalem", country: null })))).toBe("Jerusalem");
  expect(queryOf(highlightMapLink({ name: "Britannia & Co.", note: "" }, aCity()))).toBe("Britannia & Co., Kyoto");
  expect(queryOf(highlightMapLink({ name: "Café?", note: "", mapQuery: "Café #1, Nara" }, aCity()))).toBe(
    "Café #1, Nara",
  );
  expect(queryOf(placeMapLink("bookshop", aCity()))).toBe("bookshop, Kyoto, Japan");
});

test("Michelin links lead to the guide's own site", () => {
  expect(michelinLink("/us/en/tokyo-region/tokyo/restaurants")).toBe(
    "https://guide.michelin.com/us/en/tokyo-region/tokyo/restaurants",
  );
});

it("asks for the way from one city to the next, without saying how to travel", () => {
  const portland = aCity({ name: "Portland", region: "Maine", country: "United States" });
  expect(directionsLink(portland, aCity())).toBe(
    "https://www.google.com/maps/dir/?api=1&origin=Portland%2C+Maine%2C+United+States&destination=Kyoto%2C+Japan",
  );
});
