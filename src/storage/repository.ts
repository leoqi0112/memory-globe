import type { Atlas, Wish } from "@/domain/atlas";
import type { AddedCity } from "@/domain/city";
import type { CityId, TripId, VisitId } from "@/domain/ids";
import type { Trip } from "@/domain/trip";
import type { Visit } from "@/domain/visit";

/**
 * Where an atlas is kept. The interface knows nothing about browsers, so a database behind an API can implement it
 * without any change to the screens.
 *
 * Every method is all or nothing, and a save rejects when the record breaks the rules in `domain/`. Saving a sample makes
 * it the person's own, so that clearing the samples never takes their words with it.
 */
export interface AtlasRepository {
  load(): Promise<LoadedAtlas>;

  /** Save an added city before anything that refers to it. */
  saveCity(city: AddedCity): Promise<void>;
  /** Rejects while a visit, a wish or a trip refers to the city, because without it they have nowhere to appear. */
  deleteCity(id: CityId): Promise<void>;

  saveVisit(visit: Visit): Promise<void>;
  deleteVisit(id: VisitId): Promise<void>;

  saveTrip(trip: Trip): Promise<void>;
  deleteTrip(id: TripId): Promise<void>;

  saveWish(wish: Wish): Promise<void>;
  deleteWish(cityId: CityId): Promise<void>;

  /** Adds the samples the first time only, so they stay away once cleared. */
  seedSamples(samples: Atlas): Promise<void>;
  clearSamples(): Promise<void>;

  close(): Promise<void>;
}

export type LoadedAtlas = {
  atlas: Atlas;
  /** Stored records that no longer pass validation. They are skipped, never deleted. */
  unreadable: number;
};
