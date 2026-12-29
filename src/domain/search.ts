import type { City } from "./city";

/** A city as the search sees it: every name in lower case, without accents and without spaces. */
export type Searchable = {
  city: City;
  /** Its name, followed by others it goes by. */
  names: string[];
  /** The words of all its names, and those of its region and country. */
  nameWords: string[];
  placeWords: string[];
};

/** Letters that are not another one with an accent, so taking the accent away does not help. */
const PLAIN: Record<string, string> = {
  ...{ ø: "o", ł: "l", đ: "d", ð: "d", ı: "i", ə: "e", þ: "th", ß: "ss", æ: "ae", œ: "oe" },
};

/** What people type for a country besides the name it has here. */
const COUNTRY_NAMES: Record<string, string> = {
  AE: "UAE",
  CD: "Democratic Republic of the Congo",
  CI: "Ivory Coast",
  CV: "Cabo Verde",
  CZ: "Czech Republic",
  GB: "UK Great Britain",
  MM: "Burma",
  MO: "Macao",
  NL: "Holland",
  SZ: "Swaziland",
  TL: "East Timor",
  TR: "Turkey",
  US: "USA America",
};

/** Lower case, without accents and apostrophes, and with single spaces in place of everything else between words. */
export function simplify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[øłđðıəþßæœ]/g, (letter) => PLAIN[letter] as string)
    .replace(/['’‘ʻʼ`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const squash = (text: string) => simplify(text).replaceAll(" ", "");
const wordsOf = (text: string) => simplify(text).split(" ").filter(Boolean);

export function toSearchable(city: City, aliases: string[] = []): Searchable {
  const names = [city.name, ...aliases];
  const { region, country, countryCode } = city;
  return {
    city,
    names: names.map(squash),
    nameWords: names.flatMap(wordsOf),
    placeWords: wordsOf([region, country, COUNTRY_NAMES[countryCode ?? ""]].filter(Boolean).join(" ")),
  };
}

/**
 * Looks for a city in the atlas and, below that, for the best known of all other places. What the list of places knows
 * about a city in the atlas helps to find it, so that "Bombay" leads to Mumbai.
 */
export function searchIn(atlas: City[], places: Searchable[]) {
  const listed = new Map(places.map((place) => [place.city.id, place]));
  const mine = atlas.map((city) => {
    const own = toSearchable(city);
    const { names = [], nameWords = [] } = listed.get(city.id) ?? {};
    return { ...own, names: [...own.names, ...names], nameWords: [...own.nameWords, ...nameWords] };
  });
  const ids = new Set(atlas.map(({ id }) => id));
  const others = places.filter(({ city }) => !ids.has(city.id));
  return (typed: string, most: number) => ({
    inAtlas: search(mine, typed).map(({ city }) => city),
    others: search(others, typed)
      .slice(0, most)
      .map(({ city }) => city),
  });
}

/**
 * The cities that fit what was typed, the best first. Where several fit equally well, they keep the order they came in.
 * Nothing typed finds nothing.
 */
export function search<Item extends Searchable>(items: Item[], typed: string): Item[] {
  const [whole, words] = [squash(typed), wordsOf(typed)];
  if (!whole) return [];
  return items
    .map((item) => ({ item, distance: distanceTo(item, whole, words) }))
    .filter(({ distance }) => distance < Number.POSITIVE_INFINITY)
    .sort((a, b) => a.distance - b.distance)
    .map(({ item }) => item);
}

/** How far a city is from what was typed: 0 for one of its very names, infinitely far if any of the words is missing. */
function distanceTo({ names, nameWords, placeWords }: Searchable, whole: string, words: string[]): number {
  // Whoever types "Roma" means Rome, although a town in Australia has exactly that name.
  if (names.includes(whole)) return 0;
  if (names[0]?.startsWith(whole)) return 1;
  if (names.some((name) => name.startsWith(whole))) return 2;

  const begins = (list: string[], word: string) => list.some((candidate) => candidate.startsWith(word));
  if (!words.every((word) => begins(nameWords, word) || begins(placeWords, word))) return Number.POSITIVE_INFINITY;
  // Whoever types a country wants its cities, but first any city that has the word in its own name.
  return words.some((word) => begins(nameWords, word)) ? 3 : 4;
}
