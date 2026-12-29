import { create } from "zustand";
import { SAMPLE_ATLAS } from "@/data/samples";
import type { Atlas } from "@/domain/atlas";
import type { City } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import { NewerAtlasError, openStorage } from "@/storage/open-storage";
import type { AtlasRepository } from "@/storage/repository";

export type AtlasState = {
  /**
   * "temporary": the browser's storage cannot be opened, so nothing will be saved.
   * "newer": the stored atlas belongs to a newer version of the app, and this one must not touch it.
   */
  storage: "opening" | "saved" | "temporary" | "newer";
  /** Empty until storage has opened. Check `storage` before reading that as "nothing recorded yet". */
  atlas: Atlas;
  unreadable: number;
  /**
   * The city to look at. It may be one that the search has found and that is not in the atlas. A new object for every
   * choice, so that choosing the same city again brings the globe back to it.
   */
  selection: { city: City } | null;
  open: () => Promise<void>;
  select: (city: City) => void;
  deselect: () => void;
  /** Both reject when the change could not be saved, and then the atlas stays as it was. */
  addCity: (city: City) => Promise<void>;
  removeCity: (id: CityId) => Promise<void>;
};

export const useAtlas = create<AtlasState>()((set) => {
  let opening: Promise<void> | null = null;
  let repository: AtlasRepository | null = null;

  async function openOnce() {
    try {
      const opened = await openStorage(SAMPLE_ATLAS);
      repository = opened.repository;
      const { atlas, unreadable, persistent } = opened;
      set({ atlas, unreadable, storage: persistent ? "saved" : "temporary" });
    } catch (error) {
      if (!(error instanceof NewerAtlasError)) throw error;
      console.warn(error.message);
      set({ storage: "newer" });
    }
  }

  function whereToSave(): AtlasRepository {
    if (!repository) throw new Error("The atlas is not open");
    return repository;
  }

  const setCities = (change: (cities: Atlas["cities"]) => Atlas["cities"]) =>
    set(({ atlas }) => ({ atlas: { ...atlas, cities: change(atlas.cities) } }));

  return {
    storage: "opening",
    atlas: { cities: [], visits: [], trips: [], wishes: [] },
    unreadable: 0,
    selection: null,
    open: () => {
      opening ??= openOnce();
      return opening;
    },
    select: (city) => set({ selection: { city } }),
    deselect: () => set({ selection: null }),
    addCity: async (city) => {
      const added = { ...city, source: "place-list" as const, addedAt: new Date().toISOString() };
      await whereToSave().saveCity(added);
      setCities((cities) => [...cities.filter(({ id }) => id !== city.id), added]);
    },
    removeCity: async (id) => {
      await whereToSave().deleteCity(id);
      setCities((cities) => cities.filter((city) => city.id !== id));
    },
  };
});
