import { describe, expect, it, test } from "vitest";
import type { City } from "@/domain/city";
import { search, searchIn, simplify, toSearchable } from "@/domain/search";
import { aCity } from "./records";

let lastId = 90_000;
const place = (name: string, country: string | null, aliases: string[] = [], change: Partial<City> = {}) =>
  toSearchable(aCity({ id: `Q${++lastId}`, name, country, countryCode: null, ...change }), aliases);

const PLACES = [
  place("Rome", "Italy", ["Roma"]),
  place("Mumbai", "India", ["Bombay"]),
  place("São Paulo", "Brazil"),
  place("Los Angeles", "United States", ["LA"], { region: "California", countryCode: "US" }),
  place("Đà Nẵng", "Vietnam"),
  place("New York", "United States", ["New York City"], { countryCode: "US" }),
  place("York", "United Kingdom", [], { countryCode: "GB" }),
  place("St. John's", "Canada"),
  place("Roma", "Australia"),
  place("Romans", "France"),
  place("Mexico City", "Mexico", ["Ciudad de México"]),
  place("Cancún", "Mexico"),
  place("New Mexico Beach", "United States", [], { countryCode: "US" }),
  place("Laayoune", null, ["El Aaiún"], { region: "Western Sahara" }),
];
const found = (typed: string) => search(PLACES, typed).map(({ city }) => city.name);

test.each([
  ["Đà Nẵng", "da nang"],
  ["Łódź", "lodz"],
  ["İSTANBUL", "istanbul"],
  ["Diyarbakır", "diyarbakir"],
  ["  St. John’s  ", "st johns"],
  ["Aix-en-Provence", "aix en provence"],
  ["Tromsø / Romsa", "tromso romsa"],
  ["Ísafjörður", "isafjordur"],
  ["Gießen", "giessen"],
  ["東京", "東京"],
  ["?!", ""],
])("%j is simply %j", (text, expected) => {
  expect(simplify(text)).toBe(expected);
});

describe("the search for a city", () => {
  it("does not care about capitals, accents, punctuation or spaces", () => {
    for (const typed of ["sao paulo", "SÃO PAULO", "saopaulo", " são  paulo ", "Sao-Paulo"])
      expect(found(typed)).toEqual(["São Paulo"]);
    for (const typed of ["da nang", "danang", "Đà"]) expect(found(typed)[0]).toBe("Đà Nẵng");
    for (const typed of ["st johns", "St John's", "st. john’s"]) expect(found(typed)).toEqual(["St. John's"]);
  });

  it("finds a city from its first letters on", () => {
    expect(found("m").slice(0, 2)).toEqual(["Mumbai", "Mexico City"]);
    expect(found("mum")).toEqual(["Mumbai"]);
  });

  it("knows other names, and prefers the better known city to one that merely has that name", () => {
    expect(found("bombay")).toEqual(["Mumbai"]);
    expect(found("roma")).toEqual(["Rome", "Roma", "Romans"]);
    expect(found("LA")).toEqual(["Los Angeles", "Laayoune"]);
  });

  it("puts names that begin with the text first, then other names, then words in the middle, then countries", () => {
    expect(found("york")).toEqual(["York", "New York"]);
    expect(found("mexico")).toEqual(["Mexico City", "New Mexico Beach", "Cancún"]);
    expect(found("ro")).toEqual(["Rome", "Roma", "Romans"]);
    expect(found("ciudad")).toEqual(["Mexico City"]);
  });

  it("finds the cities of a country or a region, the best known first", () => {
    expect(found("united states")).toEqual(["Los Angeles", "New York", "New Mexico Beach"]);
    expect(found("usa")).toEqual(["Los Angeles", "New York", "New Mexico Beach"]);
    expect(found("western sahara")).toEqual(["Laayoune"]);
  });

  it("needs every word, in any order", () => {
    expect(found("roma australia")).toEqual(["Roma"]);
    expect(found("california los")).toEqual(["Los Angeles"]);
    expect(found("rome brazil")).toEqual([]);
  });

  it("finds nothing when nothing was typed, or nothing that could be a name", () => {
    for (const typed of ["", "   ", "?", "'"]) expect(found(typed)).toEqual([]);
  });
});

describe("the search in the atlas and beyond it", () => {
  const byHand = aCity({ id: "user-cabin", name: "Our cabin", country: null });
  const mumbai = PLACES[1]?.city as City;
  const find = searchIn([mumbai, byHand], PLACES);
  const names = (typed: string, most = 8) => {
    const { inAtlas, others } = find(typed, most);
    return { inAtlas: inAtlas.map(({ name }) => name), others: others.map(({ name }) => name) };
  };

  it("lists a city of the atlas once, and finds it by the names that only the list of places knows", () => {
    expect(names("bombay")).toEqual({ inAtlas: ["Mumbai"], others: [] });
    expect(names("m", 2)).toEqual({ inAtlas: ["Mumbai"], others: ["Mexico City", "New Mexico Beach"] });
  });

  it("gives those names the same weight as beyond the atlas", () => {
    const all = searchIn(
      PLACES.map(({ city }) => city),
      PLACES,
    );
    expect(all("roma", 8).inAtlas.map(({ name }) => name)).toEqual(["Rome", "Roma", "Romans"]);
  });

  it("finds what someone has added themselves", () => {
    expect(names("cabin")).toEqual({ inAtlas: ["Our cabin"], others: [] });
  });

  it("keeps to the number of other places it was given, but shows all from the atlas", () => {
    expect(names("united", 2)).toEqual({ inAtlas: [], others: ["Los Angeles", "New York"] });
    const everywhere = searchIn(
      PLACES.map(({ city }) => city),
      [],
    );
    expect(everywhere("r", 1).inAtlas).toHaveLength(3);
  });

  it("works before the list of places has arrived", () => {
    expect(searchIn([mumbai], [])("mum", 8)).toEqual({ inAtlas: [mumbai], others: [] });
  });
});
