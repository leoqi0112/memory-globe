import { type City, formatPlace } from "./city";
import type { Highlight } from "./dossier";

/** Google Maps finds whatever fits these words. Links of this kind are documented, and need neither a key nor an account. */
const mapLink = (query: string) => `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query })}`;

const inWords = (city: City) => [city.name, formatPlace(city)].filter(Boolean).join(", ");

export const cityMapLink = (city: City) => mapLink(inWords(city));

/**
 * The way from one city to the next. Google Maps chooses how to travel, and there is no link for a whole trip, because it
 * finds nothing as soon as one of several stops lies beyond a sea.
 */
export function directionsLink(from: City, to: City): string {
  const ends = { origin: inWords(from), destination: inWords(to) };
  return `https://www.google.com/maps/dir/?${new URLSearchParams({ api: "1", ...ends })}`;
}

export function highlightMapLink({ name, mapQuery }: Highlight, city: City): string {
  return mapLink(mapQuery ?? `${name}, ${city.name}`);
}

/** Whatever a plan names in a city, which can also be something of a kind, such as "bookshop". */
export const placeMapLink = (place: string, city: City) => mapLink(`${place}, ${inWords(city)}`);

export const michelinLink = (path: string) => `https://guide.michelin.com${path}`;
export const openLibraryLink = (work: `OL${number}W`) => `https://openlibrary.org/works/${work}`;
export const tmdbLink = (kind: "movie" | "tv", id: number) => `https://www.themoviedb.org/${kind}/${id}`;
