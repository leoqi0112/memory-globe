import { create } from "zustand";
import { CURATED_CITIES } from "@/data/cities";
import { SAMPLE_ATLAS } from "@/data/samples";
import type { Atlas } from "@/domain/atlas";
import { applied, type Change, perKind, put, renewed, take } from "@/domain/changes";
import type { City } from "@/domain/city";
import { type CityId, newId, type TripId } from "@/domain/ids";
import { findStop, isEmptyTrip, MOST_STOPS, newTrip, rerouted, type Stop, type Trip } from "@/domain/trip";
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
  /** The trip that was deleted last, unless there was nothing in it. */
  deletedTrip: Trip | null;
  /**
   * The city or the trip to look at. The city may be one that the search has found and that is not in the atlas, and the
   * trip a new one, which only comes into it with its first change. A new object for every choice, so that choosing the
   * same one again brings the globe back to it.
   */
  selection: Selection | null;
  open: () => Promise<void>;
  /** Brings in what another tab has saved meanwhile. */
  refresh: () => Promise<void>;
  select: (city: City) => void;
  selectTrip: (id: TripId) => void;
  deselect: () => void;
  /** What choosing a city does everywhere: it becomes the next stop of the trip that is being put together, or opens. */
  pick: (city: City) => void;
  /** What choosing the line of a trip does: it opens, but not while someone is putting another one together. */
  pickTrip: (id: TripId) => void;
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
  /** Opens an empty trip, in which someone can put one together. */
  startTrip: () => void;
  /** Begins or ends the work on the chosen trip. */
  editTrip: (isEditing: boolean) => void;
  saveTrip: (trip: Trip) => void;
  deleteTrip: (trip: Trip) => void;
  restoreTrip: () => void;
};

export type Selection =
  { city: City; trip?: never; isEditing?: never } | { trip: Trip; isEditing: boolean; city?: never };

/** The chosen trip as it is now. One that someone has just begun is not in the atlas before there is something in it. */
export function chosenTrip({ selection, atlas }: Pick<AtlasState, "selection" | "atlas">): Trip | null {
  const trip = selection?.trip;
  return trip ? (atlas.trips.find(({ id }) => id === trip.id) ?? trip) : null;
}

/** A trip that has gone cannot stay open, unless someone is still at it. */
function withAtlas(atlas: Atlas, selection: Selection | null): Pick<AtlasState, "selection" | "atlas"> {
  const isGone = selection?.trip && !selection.isEditing && !atlas.trips.some(({ id }) => id === selection.trip.id);
  return { atlas, selection: isGone ? null : selection };
}

/** Finds the name of a city that is part of the app or in this atlas. */
export function nameIn({ cities }: Atlas) {
  const names = new Map([...cities, ...CURATED_CITIES].map(({ id, name }) => [id, name]));
  return (id: CityId) => names.get(id);
}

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
    set(({ atlas, selection }) => withAtlas(applied(changes, atlas), selection));
    saver.save(changes);
    // Now that there is something to lose. Some browsers ask the person, others decide by themselves.
    if (!hasAsked && get().storage === "saved") void navigator.storage?.persist?.().catch(() => {});
    hasAsked = true;
  }

  function adding(city: City): Change[] {
    if (nameIn(get().atlas)(city.id)) return [];
    return [put("cities", { ...city, source: "place-list", addedAt: new Date().toISOString() })];
  }

  /** What someone has changed is their own, so that removing the samples never takes their words with it. */
  const own = <T extends Trip | Visit>(record: T): T => ({
    ...record,
    origin: "user",
    updatedAt: new Date().toISOString(),
  });

  /** A trip in which nothing is left goes when someone turns to something else. */
  function moveTo(selection: Selection | null) {
    const left = chosenTrip(get());
    if (left && left.id !== selection?.trip?.id && isEmptyTrip(left) && get().atlas.trips.includes(left))
      change([take("trips", left.id)]);
    set({ selection });
  }

  function addStop(trip: Trip, city: City) {
    // The second click of a double click would add the same city again.
    if (trip.stops.at(-1)?.cityId === city.id || trip.stops.length === MOST_STOPS) return;
    const stop: Stop = { id: newId("stop"), cityId: city.id };
    const nameOf = (id: CityId) => (id === city.id ? city.name : nameIn(get().atlas)(id));
    change([...adding(city), put("trips", own(rerouted(trip, [...trip.stops, stop], nameOf)))]);
  }

  return {
    storage: "opening",
    atlas: { cities: [], visits: [], trips: [], wishes: [] },
    unreadable: perKind(() => []),
    isUnsaved: false,
    deleted: {},
    deletedTrip: null,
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
        const next = withAtlas(renewed(atlas, loaded.atlas), get().selection);
        set({ ...next, unreadable: renewed(unreadable, loaded.unreadable) });
      } catch (error) {
        console.warn("The atlas could not be read again.", error);
        if (isFromNewerVersion(error)) set({ storage: "newer" });
      }
    },
    select: (city) => moveTo({ city }),
    selectTrip: (id) => {
      const trip = get().atlas.trips.find((candidate) => candidate.id === id);
      if (trip) moveTo({ trip, isEditing: false });
    },
    deselect: () => moveTo(null),
    pick: (city) => {
      const trip = chosenTrip(get());
      if (trip && get().selection?.isEditing) addStop(trip, city);
      else moveTo({ city });
    },
    pickTrip: (id) => {
      if (!get().selection?.isEditing) get().selectTrip(id);
    },
    change,
    retry: () => saver.save([]),
    addCity: (city) => change(adding(city)),
    removeCity: (id) => change([take("cities", id)]),
    setWished: (city, isWished) => {
      const wish = { cityId: city.id, addedAt: new Date().toISOString(), origin: "user" as const };
      change(isWished ? [...adding(city), put("wishes", wish)] : [take("wishes", city.id)]);
    },
    saveVisit: (city, visit) => {
      const { visits, trips } = get().atlas;
      const stored = visits.find(({ id }) => id === visit.id);
      // What a trip tells of by itself need not be recorded, unless there is more to say.
      const isOnTrip = findStop(visit, trips)?.trip.status === "completed";
      const isTold = isBlank(visit) && isOnTrip && visit.id === `visit-${visit.stopId}`;
      // A link that the index has only worked out from the dates is not saved, so that it follows them.
      const linked = stored ? { ...visit, stopId: stored.stopId } : visit;
      change([...adding(city), isTold ? take("visits", visit.id) : put("visits", own(linked))]);
    },
    restoreVisits: (city) => {
      const visits = get().deleted[city.id] ?? [];
      change([...adding(city), ...visits.map((visit) => put("visits", visit))]);
      set(({ deleted }) => ({ deleted: { ...deleted, [city.id]: undefined } }));
    },
    deleteVisits: (visits) => {
      const stored = get().atlas.visits.filter(({ id }) => visits.some((visit) => visit.id === id));
      change(stored.map(({ id }) => take("visits", id)));
      const lost = stored.filter((visit) => !isBlank(visit));
      for (const { cityId } of lost.slice(0, 1)) set(({ deleted }) => ({ deleted: { ...deleted, [cityId]: lost } }));
    },
    startTrip: () => moveTo({ trip: newTrip(), isEditing: true }),
    editTrip: (isEditing) => {
      const trip = chosenTrip(get());
      if (!trip) return;
      // There is nothing to read in an empty one.
      moveTo(isEditing || !isEmptyTrip(trip) ? { trip, isEditing } : null);
    },
    saveTrip: (trip) => change([put("trips", own(trip))]),
    deleteTrip: (trip) => {
      set({ selection: null, deletedTrip: isEmptyTrip(trip) ? null : trip });
      change([take("trips", trip.id)]);
    },
    restoreTrip: () => {
      const trip = get().deletedTrip;
      if (!trip) return;
      change([put("trips", trip)]);
      set({ deletedTrip: null });
      moveTo({ trip, isEditing: false });
    },
  };
});
