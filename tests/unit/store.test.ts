import "fake-indexeddb/auto";
import { deleteDB } from "idb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import { buildIndex } from "@/domain/atlas";
import { withoutSamples } from "@/domain/changes";
import type { City } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import { isEmptyTrip, type Trip } from "@/domain/trip";
import { isBlank, newVisit, type Visit } from "@/domain/visit";
import { createRepository } from "@/storage/create-repository";
import { indexedDbEngine } from "@/storage/indexeddb-engine";
import type { AtlasRepository } from "@/storage/repository";
import { aCity, aTrip, aVisit } from "./records";

const { source: _, addedAt: __, ...kyoto } = aCity();
const [paris, newYork] = ["Paris", "New York"].map((name) => CURATED_CITIES.find((city) => city.name === name)) as [
  City,
  City,
];

let useAtlas: typeof import("@/features/atlas/atlas-store").useAtlas;
/** Another tab with the same atlas. */
let elsewhere: AtlasRepository;
const persist = vi.fn(async () => true);

const now = () => useAtlas.getState();
const saved = async () => (await elsewhere.load()).atlas;
const visitsTo = (id: CityId, visits: Visit[]) => visits.filter(({ cityId }) => cityId === id);
const written = () => vi.waitFor(async () => expect(await saved()).toEqual(sorted(now().atlas)));
const sorted = <T extends object>(atlas: T) =>
  Object.fromEntries(
    Object.entries(atlas).map(([kind, records]) => [
      kind,
      records.toSorted((a: Visit, b: Visit) => ((a.id ?? a.cityId) < (b.id ?? b.cityId) ? -1 : 1)),
    ]),
  );

beforeEach(async () => {
  vi.stubGlobal("navigator", { storage: { persist } });
  vi.resetModules();
  ({ useAtlas } = await import("@/features/atlas/atlas-store"));
  await now().open();
  elsewhere = createRepository(indexedDbEngine());
});

afterEach(async () => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  persist.mockClear();
  await elsewhere.close();
  await deleteDB("memory-globe");
});

describe("a change", () => {
  it("shows at once, and is saved together with a city that was not in the atlas", async () => {
    now().setWished(kyoto, true);
    expect(now().atlas.cities).toMatchObject([{ id: "Q34600", source: "place-list" }]);
    expect(now().atlas.wishes.at(-1)).toMatchObject({ cityId: "Q34600", origin: "user" });
    await written();

    now().setWished(kyoto, false);
    now().removeCity(kyoto.id);
    expect(now().atlas.cities).toEqual([]);
    await written();
  });

  it("adds no city that is there already", () => {
    now().saveVisit(paris, newVisit("Q90"));
    now().addCity(kyoto);
    now().saveVisit(kyoto, newVisit(kyoto.id));
    expect(now().atlas.cities.map(({ name }) => name)).toEqual(["Kyoto"]);
  });

  it("makes the browser promise to keep the atlas, but only once there is something to lose", () => {
    expect(persist).not.toHaveBeenCalled();
    now().setWished(kyoto, true);
    now().setWished(kyoto, false);
    expect(persist).toHaveBeenCalledOnce();
  });

  it("to a sample makes it the person's own, so that removing the samples leaves their words alone", async () => {
    const [sample] = visitsTo("Q90", now().atlas.visits);
    if (!sample) throw new Error("The samples have changed");
    now().saveVisit(paris, { ...sample, note: "What really happened." });
    now().change(withoutSamples(now().atlas));
    expect(now().atlas).toMatchObject({ trips: [], wishes: [], visits: [{ id: sample.id, origin: "user" }] });
    expect(now().atlas.visits[0]?.updatedAt).not.toBe(sample.updatedAt);
    await written();
  });
});

describe("deleted visits", () => {
  it("come back exactly as they were, samples as samples", async () => {
    const before = visitsTo("Q60", now().atlas.visits);
    expect(before).toHaveLength(2);
    now().deleteVisits(before);
    expect(visitsTo("Q60", now().atlas.visits)).toEqual([]);
    now().restoreVisits(newYork);
    expect(visitsTo("Q60", now().atlas.visits)).toEqual(before);
    expect(now().deleted.Q60).toBeUndefined();
    await written();
  });

  it("bring back their city, too", () => {
    now().saveVisit(kyoto, aVisit({ cityId: kyoto.id }));
    now().deleteVisits(now().atlas.visits.filter(({ cityId }) => cityId === kyoto.id));
    now().removeCity(kyoto.id);
    now().restoreVisits(kyoto);
    expect(now().atlas.cities.map(({ name }) => name)).toEqual(["Kyoto"]);
    expect(visitsTo(kyoto.id, now().atlas.visits)).toHaveLength(1);
  });

  it("are forgotten when there was nothing in them, but not those before", () => {
    const [sample] = visitsTo("Q90", now().atlas.visits);
    if (!sample) throw new Error("The samples have changed");
    now().deleteVisits([sample]);
    now().saveVisit(paris, newVisit("Q90"));
    now().deleteVisits(now().atlas.visits.filter(isBlank));
    expect(now().deleted.Q90).toEqual([sample]);
  });
});

describe("a trip that someone puts together", () => {
  const open = () => {
    const { selection, atlas } = now();
    return atlas.trips.find(({ id }) => id === selection?.trip?.id) ?? selection?.trip;
  };
  const cities = () => open()?.stops.map(({ cityId }) => cityId);
  const sampleOf = (name: string) => now().atlas.trips.find((trip) => trip.name === name) as Trip;

  it("comes into the atlas with its first stop, together with a city that was not there", async () => {
    now().startTrip();
    expect(now().selection).toMatchObject({
      isEditing: true,
      trip: { name: "New trip", status: "planned", stops: [] },
    });
    expect(now().atlas.trips).toHaveLength(2);
    now().pick(kyoto);
    expect(open()).toMatchObject({ name: "Kyoto", origin: "user" });
    expect(now().atlas.trips).toHaveLength(3);
    expect(now().atlas.cities.map(({ name }) => name)).toEqual(["Kyoto"]);
    now().pick(paris);
    expect([open()?.name, cities()]).toEqual(["Kyoto to Paris", [kyoto.id, paris.id]]);
    await written();
  });

  it("takes each city that is chosen, but not the same one twice in a row", () => {
    now().startTrip();
    for (const city of [paris, paris, newYork, paris]) now().pick(city);
    expect(cities()).toEqual([paris.id, newYork.id, paris.id]);
    expect(open()?.name).toBe("Round trip from Paris");
    expect(new Set(open()?.stops.map(({ id }) => id)).size).toBe(3);
  });

  it("has room for sixty stops", () => {
    now().startTrip();
    for (let i = 0; i < 70; i++) now().pick(i % 2 ? paris : newYork);
    expect(cities()).toHaveLength(60);
  });

  it("leaves nothing behind when nothing has come of it", async () => {
    now().startTrip();
    now().select(paris);
    expect(now().atlas.trips).toHaveLength(2);

    now().startTrip();
    now().pick(paris);
    now().saveTrip({ ...(open() as Trip), stops: [], name: "New trip" });
    expect(now().atlas.trips.filter(isEmptyTrip)).toHaveLength(1);
    now().editTrip(false);
    expect(now().selection).toBeNull();
    expect(now().atlas.trips.filter(isEmptyTrip)).toEqual([]);
    await written();
  });

  it("does not take cities any more once someone only reads about it", () => {
    now().startTrip();
    now().pick(paris);
    now().editTrip(false);
    expect(now().selection).toMatchObject({ isEditing: false });
    now().pick(newYork);
    expect(now().selection).toEqual({ city: newYork });
    expect(now().atlas.trips.at(-1)?.stops).toHaveLength(1);
  });

  it("stays open when someone hits the line of another one by mistake", () => {
    const [toCairo, pacific] = ["London to Cairo", "Across the Pacific"].map(sampleOf) as [Trip, Trip];
    now().pickTrip(toCairo.id);
    expect(open()).toBe(toCairo);
    now().editTrip(true);
    now().pickTrip(pacific.id);
    expect(open()).toBe(toCairo);
    now().selectTrip(pacific.id);
    expect(open()).toBe(pacific);
  });

  it("becomes their own when it was a sample", () => {
    const sample = sampleOf("London to Cairo");
    now().selectTrip(sample.id);
    now().editTrip(true);
    now().pick(newYork);
    now().change(withoutSamples(now().atlas));
    expect(now().atlas.trips).toMatchObject([{ id: sample.id, origin: "user", name: "London to New York" }]);
  });

  it("can be deleted and brought back as it was", async () => {
    const sample = sampleOf("Across the Pacific");
    now().selectTrip(sample.id);
    now().deleteTrip(sample);
    expect(now().selection).toBeNull();
    expect(now().atlas.trips).toHaveLength(1);
    now().restoreTrip();
    expect(now().atlas.trips).toContainEqual(sample);
    expect(now()).toMatchObject({ deletedTrip: null, selection: { trip: sample, isEditing: false } });
    // One without anything in it is not worth it.
    now().startTrip();
    now().deleteTrip(open() as Trip);
    expect(now().deletedTrip).toBeNull();
    await written();
  });

  it("closes when it goes with the samples, or in another tab, but not while someone is at it", async () => {
    const [toCairo, pacific] = ["London to Cairo", "Across the Pacific"].map(sampleOf) as [Trip, Trip];
    now().selectTrip(toCairo.id);
    await elsewhere.change([{ kind: "trips", key: toCairo.id, record: null }]);
    await now().refresh();
    expect(now().selection).toBeNull();

    now().selectTrip(pacific.id);
    now().editTrip(true);
    await elsewhere.change([{ kind: "trips", key: pacific.id, record: null }]);
    await now().refresh();
    expect(open()).toEqual(pacific);
    now().pick(paris);
    expect(now().atlas.trips).toMatchObject([{ id: pacific.id, origin: "user" }]);
  });
});

describe("a visit that a completed trip tells of", () => {
  const trip = aTrip({ status: "completed", start: "2025-03-01", end: "2025-03-20" });
  const visitsIn = (id: CityId) =>
    buildIndex(CURATED_CITIES, now().atlas).find(({ city }) => city.id === id)?.visits ?? [];
  const recorded = () => now().atlas.visits.filter(({ stopId }) => stopId?.startsWith("stop-2"));

  beforeEach(() => {
    now().change([{ kind: "trips", key: trip.id, record: trip }]);
  });

  it("is only recorded once there is more to say about it, and no longer than that", async () => {
    const told = visitsIn("Q90").find(({ id }) => id === "visit-stop-2") as Visit;
    now().saveVisit(paris, { ...told, note: "S" });
    expect(recorded()).toMatchObject([{ id: "visit-stop-2", stopId: "stop-2", note: "S" }]);
    now().saveVisit(paris, { ...told, note: "" });
    expect(recorded()).toEqual([]);
    expect(visitsIn("Q90").map(({ id }) => id)).toContain("visit-stop-2");
    await written();
  });

  it("keeps the place of one that someone has recorded, only as long as the dates agree", () => {
    now().saveVisit(paris, aVisit({ start: "2025-03-07" }));
    const linked = visitsIn("Q90").find(({ id }) => id === "visit-1") as Visit;
    expect(linked.stopId).toBe("stop-2");
    now().saveVisit(paris, { ...linked, start: "2025-05" });
    expect(visitsIn("Q90").find(({ id }) => id === "visit-1")?.stopId).toBeNull();
    expect(visitsIn("Q90").map(({ id }) => id)).toContain("visit-stop-2");
  });

  it("cannot be deleted, but what was written about it can, and comes back", () => {
    const told = visitsIn("Q90").find(({ id }) => id === "visit-stop-2") as Visit;
    now().deleteVisits([told]);
    expect(now().deleted.Q90).toBeUndefined();
    now().saveVisit(paris, { ...told, note: "Rain." });
    const [before] = recorded();
    now().deleteVisits(visitsIn("Q90").filter(({ id }) => id === told.id));
    expect(recorded()).toEqual([]);
    now().restoreVisits(paris);
    expect(recorded()).toEqual([before]);
  });
});

describe("what another tab has saved", () => {
  it("appears on coming back", async () => {
    await elsewhere.change([{ kind: "visits", key: "visit-1", record: aVisit() }]);
    expect(now().atlas.visits).not.toContainEqual(aVisit());
    await now().refresh();
    expect(now().atlas.visits).toContainEqual(aVisit());
  });

  it("makes nothing start afresh when nothing has changed", async () => {
    now().setWished(kyoto, true);
    await written();
    const { atlas, unreadable } = now();
    await now().refresh();
    expect(now().atlas).toBe(atlas);
    expect(now().unreadable).toBe(unreadable);
  });

  it("does not replace what has just been changed here", async () => {
    const refreshing = now().refresh();
    now().saveVisit(paris, aVisit({ note: "Typed just now." }));
    await refreshing;
    expect(visitsTo("Q90", now().atlas.visits).map(({ note }) => note)).toContain("Typed just now.");
    await written();
  });
});

describe("when the storage refuses", () => {
  const refuse = () => {
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
      throw new DOMException("The disk is full", "QuotaExceededError");
    });
    return vi.spyOn(console, "warn").mockImplementation(() => {});
  };

  it("keeps showing the change, says so, and saves it once that is possible", async () => {
    const warn = refuse();
    for (const note of ["Rain", "Rain on the roof."]) now().saveVisit(paris, aVisit({ note }));
    await vi.waitFor(() => expect(now().isUnsaved).toBe(true));
    now().retry();
    await now().refresh();
    expect(now().atlas.visits.at(-1)?.note).toBe("Rain on the roof.");
    expect(await saved()).not.toMatchObject({ visits: expect.arrayContaining([aVisit()]) });
    // Once, however often it is tried, and without the words.
    expect(warn).toHaveBeenCalledOnce();
    expect(String(warn.mock.calls.flat())).not.toContain("Rain");

    vi.restoreAllMocks();
    now().retry();
    await vi.waitFor(() => expect(now().isUnsaved).toBe(false));
    await written();
  });

  it("notices on coming back that a newer version of the app has taken over", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { openDB } = await import("idb");
    (await openDB("memory-globe", 99)).close();
    await now().refresh();
    expect(now().storage).toBe("newer");
    // What was on the screen can still be read.
    expect(now().atlas.visits).toHaveLength(8);
  });
});
