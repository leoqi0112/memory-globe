import { create } from "zustand";
import { CURATED_CITIES } from "@/data/cities";
import { SAMPLE_ATLAS } from "@/data/samples";
import type { Atlas } from "@/domain/atlas";
import { applied, type Change, perKind, put, renewed, take } from "@/domain/changes";
import type { City } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import { isBlank, type Visit } from "@/domain/visit";
import { isFromNewerVersion, NewerAtlasError, openStorage } from "@/storage/open-storage";
import type { AtlasRepository, LoadedAtlas } from "@/storage/repository";
import { createSaver } from "@/storage/saver";

export type AtlasState = LoadedAtlas & {
  /**
   * "temporary": the browser's storage cannot be opened, so nothing will be saved.
   * "newer": the stored atlas belongs to a newer version of the app, and this one must not touch it.
   */
  storage: "opening" | "saved" | "temporary" | "newer";
  /**
   * What the screens show. Changes appear here at once and are saved behind the scenes. Empty until storage has opened,
   * so check `storage` before reading that as "nothing recorded yet".
   */
  atlas: Atlas;
  /** Whether the storage has refused the latest changes. They are still in `atlas`, but would be lost with the page. */
  isUnsaved: boolean;
  /** The visits that were deleted last in each city, unless there was nothing in them. */
  deleted: Partial<Record<CityId, Visit[]>>;
  /**
   * The city to look at. It may be one that the search has found and that is not in the atlas. A new object for every
   * choice, so that choosing the same city again brings the globe back to it.
   */
  selection: { city: City } | null;
  open: () => Promise<void>;
  /** Brings in what another tab has saved meanwhile. */
  refresh: () => Promise<void>;
  select: (city: City) => void;
  deselect: () => void;
  change: (changes: Change[]) => void;
  /** Tries once more to save what the storage has refused. */
  retry: () => void;
  addCity: (city: City) => void;
  removeCity: (id: CityId) => void;
  /** These three also add the city, if it is not in the atlas yet. */
  setWished: (city: City, isWished: boolean) => void;
  saveVisit: (city: City, visit: Visit) => void;
  restoreVisits: (city: City) => void;
  deleteVisits: (visits: Visit[]) => void;
};

export const useAtlas = create<AtlasState>()((set, get) => {
  let opening: Promise<void> | null = null;
  let repository: AtlasRepository | null = null;
  let hasAsked = false;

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

  const saver = createSaver(
    async (changes) => {
      if (!repository) throw new Error("The atlas is not open");
      await repository.change(changes);
    },
    (refusal) => {
      if (refusal && !get().isUnsaved) console.warn("The atlas could not be saved.", refusal);
      set({ isUnsaved: refusal !== null });
    },
  );

  function change(changes: Change[]) {
    if (changes.length === 0) return;
    set(({ atlas }) => ({ atlas: applied(changes, atlas) }));
    saver.save(changes);
    // Now that there is something to lose. Some browsers ask the person, others decide by themselves.
    if (!hasAsked && get().storage === "saved") void navigator.storage?.persist?.().catch(() => {});
    hasAsked = true;
  }

  function adding(city: City): Change[] {
    if ([...CURATED_CITIES, ...get().atlas.cities].some(({ id }) => id === city.id)) return [];
    return [put("cities", { ...city, source: "place-list", addedAt: new Date().toISOString() })];
  }

  return {
    storage: "opening",
    atlas: { cities: [], visits: [], trips: [], wishes: [] },
    unreadable: perKind(() => []),
    isUnsaved: false,
    deleted: {},
    selection: null,
    open: () => {
      opening ??= openOnce();
      return opening;
    },
    refresh: async () => {
      const { atlas, unreadable } = get();
      if (!repository || !saver.isIdle()) return;
      try {
        const loaded = await repository.load();
        // Unless something has changed here meanwhile, which is newer.
        if (get().atlas !== atlas) return;
        set({ atlas: renewed(atlas, loaded.atlas), unreadable: renewed(unreadable, loaded.unreadable) });
      } catch (error) {
        console.warn("The atlas could not be read again.", error);
        if (isFromNewerVersion(error)) set({ storage: "newer" });
      }
    },
    select: (city) => set({ selection: { city } }),
    deselect: () => set({ selection: null }),
    change,
    retry: () => saver.save([]),
    addCity: (city) => change(adding(city)),
    removeCity: (id) => change([take("cities", id)]),
    setWished: (city, isWished) => {
      const wish = { cityId: city.id, addedAt: new Date().toISOString(), origin: "user" as const };
      change(isWished ? [...adding(city), put("wishes", wish)] : [take("wishes", city.id)]);
    },
    saveVisit: (city, visit) => {
      // What someone has changed is their own, so that removing the samples never takes their words with it.
      const own = { ...visit, origin: "user" as const, updatedAt: new Date().toISOString() };
      change([...adding(city), put("visits", own)]);
    },
    restoreVisits: (city) => {
      const visits = get().deleted[city.id] ?? [];
      change([...adding(city), ...visits.map((visit) => put("visits", visit))]);
      set(({ deleted }) => ({ deleted: { ...deleted, [city.id]: undefined } }));
    },
    deleteVisits: (visits) => {
      change(visits.map(({ id }) => take("visits", id)));
      const lost = visits.filter((visit) => !isBlank(visit));
      for (const { cityId } of lost.slice(0, 1)) set(({ deleted }) => ({ deleted: { ...deleted, [cityId]: lost } }));
    },
  };
});
