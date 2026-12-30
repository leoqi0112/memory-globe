import type { Atlas } from "@/domain/atlas";
import type { Change, Kind } from "@/domain/changes";

/**
 * Where an atlas is kept. The interface knows nothing about browsers, so a database behind an API can implement it
 * without any change to the screens.
 */
export interface AtlasRepository {
  load(): Promise<LoadedAtlas>;

  /**
   * Makes all of these changes, or none if it rejects. It is called for every letter of a note, without waiting for the
   * call before, and the changes have to take effect in that order. A city stays for as long as a visit, a wish or a trip
   * refers to it, because without it they have nowhere to appear.
   */
  change(changes: Change[]): Promise<void>;

  /** Adds the samples the first time only, so they stay away once someone has removed them. */
  seedSamples(samples: Atlas): Promise<void>;

  close(): Promise<void>;
}

export type LoadedAtlas = {
  atlas: Atlas;
  unreadable: Unreadable;
};

/** Stored records that no longer pass validation, just as they are. They are left out, never deleted. */
export type Unreadable = Record<Kind, unknown[]>;
