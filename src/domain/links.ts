import { type City, formatPlace } from "./city";
import type { Highlight } from "./dossier";

/** Google Maps finds whatever fits these words. Links of this kind are documented, and need neither a key nor an account. */
const mapLink = (query: string) => `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query })}`;

export function cityMapLink(city: City): string {
  return mapLink([city.name, formatPlace(city)].filter(Boolean).join(", "));
}

export function highlightMapLink({ name, mapQuery }: Highlight, city: City): string {
  return mapLink(mapQuery ?? `${name}, ${city.name}`);
}

export const michelinLink = (path: string) => `https://guide.michelin.com${path}`;
export const openLibraryLink = (work: `OL${number}W`) => `https://openlibrary.org/works/${work}`;
export const tmdbLink = (kind: "movie" | "tv", id: number) => `https://www.themoviedb.org/${kind}/${id}`;
