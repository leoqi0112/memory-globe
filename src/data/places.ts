import type { City } from "@/domain/city";
import { type Searchable, toSearchable } from "@/domain/search";

/** What scripts/pack-places.mjs writes: a row for each place, those that travellers know best first. */
export type PlaceList = {
  countries: Record<string, string>;
  places: [id: number, name: string, country: string, lat: number, lng: number, region?: string, aliases?: string][];
};

export function readPlaces({ countries, places }: PlaceList): Searchable[] {
  return places.map(([id, name, code, lat, lng, region, aliases]) => {
    const place = { region: region || null, country: countries[code] ?? null, countryCode: code || null };
    const city: City = { id: `Q${id}`, name, ...place, lat, lng };
    return toSearchable(city, aliases?.split("|"));
  });
}

let loading: Promise<Searchable[]> | null = null;

/** The places that can be added to the atlas. They are fetched the first time someone searches, and then kept. */
export function loadPlaces(): Promise<Searchable[]> {
  loading ??= fetchPlaces().catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}

async function fetchPlaces(): Promise<Searchable[]> {
  const response = await fetch(new URL("./places.json", import.meta.url));
  if (!response.ok) throw new Error(`The list of places is missing: ${response.status}`);
  return readPlaces(await response.json());
}
