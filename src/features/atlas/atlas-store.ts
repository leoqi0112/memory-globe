import { create } from "zustand";
import { SAMPLE_ATLAS } from "@/data/samples";
import type { Atlas } from "@/domain/atlas";
import type { CityId } from "@/domain/ids";
import { NewerAtlasError, openStorage } from "@/storage/open-storage";

export type AtlasState = {
  /**
   * "temporary": the browser's storage cannot be opened, so nothing will be saved.
   * "newer": the stored atlas belongs to a newer version of the app, and this one must not touch it.
   */
  storage: "opening" | "saved" | "temporary" | "newer";
  /** Empty until storage has opened. Check `storage` before reading that as "nothing recorded yet". */
  atlas: Atlas;
  unreadable: number;
  /** A new object for every choice, so that choosing the same city again brings the globe back to it. */
  selection: { cityId: CityId } | null;
  open: () => Promise<void>;
  select: (cityId: CityId) => void;
  deselect: () => void;
};

export const useAtlas = create<AtlasState>()((set) => {
  let opening: Promise<void> | null = null;

  async function openOnce() {
    try {
      const { atlas, unreadable, persistent } = await openStorage(SAMPLE_ATLAS);
      set({ atlas, unreadable, storage: persistent ? "saved" : "temporary" });
    } catch (error) {
      if (!(error instanceof NewerAtlasError)) throw error;
      console.warn(error.message);
      set({ storage: "newer" });
    }
  }

  return {
    storage: "opening",
    atlas: { cities: [], visits: [], trips: [], wishes: [] },
    unreadable: 0,
    selection: null,
    open: () => {
      opening ??= openOnce();
      return opening;
    },
    select: (cityId) => set({ selection: { cityId } }),
    deselect: () => set({ selection: null }),
  };
});
