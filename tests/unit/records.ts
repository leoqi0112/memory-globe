import type { Atlas, Wish } from "@/domain/atlas";
import type { AddedCity } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import type { Stop, Trip } from "@/domain/trip";
import type { Visit } from "@/domain/visit";

const NOW = "2026-01-02T03:04:05.000Z";

export const EMPTY: Atlas = { cities: [], visits: [], trips: [], wishes: [] };

export const aVisit = (change: Partial<Visit> = {}): Visit => ({
  id: "visit-1",
  cityId: "Q90",
  stopId: null,
  start: "2024-10-07",
  end: null,
  rating: 4,
  note: "Rain on the roof all night.",
  origin: "user",
  createdAt: NOW,
  updatedAt: NOW,
  ...change,
});

/** The first stop is called "stop-0", the second "stop-1". */
export const stopsAt = (...cities: CityId[]): Stop[] =>
  cities.map((cityId, i) => ({ id: `stop-${i}`, cityId, days: [] }));

export const aTrip = (change: Partial<Trip> = {}): Trip => ({
  id: "trip-1",
  name: "Two weeks north",
  status: "planned",
  stops: [
    { id: "stop-1", cityId: "Q84", days: [] },
    { id: "stop-2", cityId: "Q90", days: [] },
  ],
  start: null,
  end: null,
  notes: "",
  plan: null,
  story: null,
  origin: "user",
  createdAt: NOW,
  updatedAt: NOW,
  ...change,
});

export const aCity = (change: Partial<AddedCity> = {}): AddedCity => ({
  id: "Q34600",
  name: "Kyoto",
  region: null,
  country: "Japan",
  countryCode: "JP",
  lat: 35.0116,
  lng: 135.7681,
  source: "place-list",
  addedAt: NOW,
  ...change,
});

export const aWish = (change: Partial<Wish> = {}): Wish => ({
  cityId: "Q34600",
  addedAt: NOW,
  origin: "user",
  ...change,
});
