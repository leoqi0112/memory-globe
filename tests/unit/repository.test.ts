import "fake-indexeddb/auto";
import { forceCloseDatabase } from "fake-indexeddb";
import { deleteDB, openDB } from "idb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_ATLAS } from "@/data/samples";
import type { Atlas } from "@/domain/atlas";
import { createRepository, type StorageEngine } from "@/storage/create-repository";
import { indexedDbEngine } from "@/storage/indexeddb-engine";
import { memoryEngine } from "@/storage/memory-engine";
import { NewerAtlasError, openStorage } from "@/storage/open-storage";
import type { AtlasRepository } from "@/storage/repository";
import { aCity, aTrip, aVisit, aWish, EMPTY } from "./records";

const SAMPLE_COUNT = SAMPLE_ATLAS.visits.length + SAMPLE_ATLAS.trips.length + SAMPLE_ATLAS.wishes.length;
const count = ({ cities, visits, trips, wishes }: Atlas) =>
  cities.length + visits.length + trips.length + wishes.length;

let databases = 0;
const freshName = () => `test-${++databases}`;

/** Every way of keeping an atlas has to pass these. One that talks to a database server would join the list. */
describe.each<[string, () => AtlasRepository]>([
  ["memory", () => createRepository(memoryEngine())],
  ["IndexedDB", () => createRepository(indexedDbEngine(freshName()))],
])("an atlas kept in %s", (_, create) => {
  let repository: AtlasRepository;
  const atlas = async () => (await repository.load()).atlas;

  beforeEach(() => {
    repository = create();
  });
  afterEach(() => repository.close());

  it("starts empty", async () => {
    expect(await repository.load()).toEqual({ atlas: EMPTY, unreadable: 0 });
  });

  it("returns exactly what was saved, down to the spaces in the longest note", async () => {
    const longest = ` ${"é".repeat(19_998)}\n`;
    const mine = {
      cities: [aCity()],
      visits: [aVisit({ note: longest })],
      trips: [aTrip({ notes: longest })],
      wishes: [aWish()],
    };
    await repository.saveCity(aCity());
    await repository.saveVisit(aVisit({ note: longest }));
    await repository.saveTrip(aTrip({ notes: longest }));
    await repository.saveWish(aWish());
    expect(await atlas()).toEqual(mine);
  });

  it("replaces a record saved again under the same id", async () => {
    await repository.saveVisit(aVisit({ rating: 2 }));
    await repository.saveVisit(aVisit({ rating: 5 }));
    expect((await atlas()).visits).toEqual([aVisit({ rating: 5 })]);
  });

  it("deletes one record and leaves the rest, and accepts deleting what is already gone", async () => {
    await repository.saveVisit(aVisit({ id: "visit-1" }));
    await repository.saveVisit(aVisit({ id: "visit-2" }));
    await repository.saveTrip(aTrip());
    await repository.saveWish(aWish());

    await repository.deleteVisit("visit-1");
    await repository.deleteVisit("visit-1");
    await repository.deleteTrip("trip-1");
    await repository.deleteWish("Q34600");
    expect(await atlas()).toEqual({ ...EMPTY, visits: [aVisit({ id: "visit-2" })] });
  });

  it("deletes a city that nothing refers to, and no other", async () => {
    const nara = aCity({ id: "Q169134", name: "Nara" });
    await repository.saveCity(aCity());
    await repository.saveCity(nara);
    await repository.saveVisit(aVisit());
    await repository.deleteCity(aCity().id);
    expect(await atlas()).toEqual({ ...EMPTY, cities: [nara], visits: [aVisit()] });
    await repository.deleteCity(aCity().id);
  });

  it.each<[string, () => Promise<void>]>([
    ["visit", () => repository.saveVisit(aVisit({ cityId: "Q34600" }))],
    ["wish", () => repository.saveWish(aWish({ cityId: "Q34600" }))],
    ["trip", () => repository.saveTrip(aTrip({ stops: [{ id: "stop-1", cityId: "Q34600" }] }))],
  ])("refuses to delete a city that a %s refers to", async (_, save) => {
    await repository.saveCity(aCity());
    await save();
    await expect(repository.deleteCity("Q34600")).rejects.toThrow("still used");
    expect((await atlas()).cities).toEqual([aCity()]);
  });

  it("keeps a visit when its trip is deleted", async () => {
    await repository.saveTrip(aTrip());
    await repository.saveVisit(aVisit({ stopId: "stop-2" }));
    await repository.deleteTrip("trip-1");
    expect((await atlas()).visits).toEqual([aVisit({ stopId: "stop-2" })]);
  });

  it("refuses a record that breaks the rules and stores nothing", async () => {
    await expect(repository.saveVisit(aVisit({ rating: 9 }))).rejects.toThrow();
    await expect(repository.saveVisit(aVisit({ start: "2024-02-30" }))).rejects.toThrow();
    await expect(repository.saveTrip(aTrip({ name: "" }))).rejects.toThrow();
    expect(await atlas()).toEqual(EMPTY);
  });

  it("is not affected by later changes to an object it was given or handed out", async () => {
    const trip = aTrip();
    await repository.saveTrip(trip);
    trip.stops.pop();
    (await atlas()).trips[0]?.stops.pop();
    expect((await atlas()).trips[0]?.stops).toHaveLength(2);
  });

  it("keeps every one of many saves made at the same moment", async () => {
    const visits = Array.from({ length: 40 }, (_, n) => aVisit({ id: `visit-${n}` }));
    await Promise.all(visits.map((visit) => repository.saveVisit(visit)));
    expect((await atlas()).visits).toHaveLength(40);
  });

  describe("samples", () => {
    it("are added on the first visit only, even when two tabs open at once", async () => {
      await Promise.all([repository.seedSamples(SAMPLE_ATLAS), repository.seedSamples(SAMPLE_ATLAS)]);
      expect(count(await atlas())).toBe(SAMPLE_COUNT);

      await repository.clearSamples();
      await repository.seedSamples(SAMPLE_ATLAS);
      expect(await atlas()).toEqual(EMPTY);
    });

    it("are cleared without touching anything the person added", async () => {
      await repository.seedSamples(SAMPLE_ATLAS);
      await repository.saveCity(aCity());
      await repository.saveVisit(aVisit({ stopId: "stop-sample-paris" }));
      await repository.saveTrip(aTrip({ origin: "ai" }));
      await repository.saveWish(aWish());

      await repository.clearSamples();
      expect(await atlas()).toEqual({
        cities: [aCity()],
        visits: [aVisit({ stopId: "stop-sample-paris" })],
        trips: [aTrip({ origin: "ai" })],
        wishes: [aWish()],
      });
    });

    it("become the person's own once they save a change, so clearing leaves their words alone", async () => {
      await repository.seedSamples(SAMPLE_ATLAS);
      const { visits, trips } = await atlas();
      const visit = visits.find(({ id }) => id === "visit-sample-paris-2024");
      const trip = trips.find(({ id }) => id === "trip-sample-london-to-cairo");
      if (!visit || !trip) throw new Error("The samples have changed");
      await repository.saveVisit({ ...visit, note: "What really happened." });
      await repository.saveTrip({ ...trip, notes: "What we really did." });

      await repository.clearSamples();
      expect(await atlas()).toEqual({
        ...EMPTY,
        visits: [{ ...visit, note: "What really happened.", origin: "user" }],
        trips: [{ ...trip, notes: "What we really did.", origin: "user" }],
      });
    });
  });
});

describe.each<[string, () => StorageEngine]>([
  ["memory", memoryEngine],
  ["IndexedDB", () => indexedDbEngine(freshName())],
])("the %s engine", (_, createEngine) => {
  let engine: StorageEngine;
  beforeEach(() => {
    engine = createEngine();
  });
  afterEach(() => engine.close());

  it("undoes everything when a transaction fails part of the way", async () => {
    await engine.transact("readwrite", (tx) => tx.put("visits", aVisit()));
    const failing = engine.transact("readwrite", async (tx) => {
      await tx.put("trips", aTrip());
      await tx.delete("visits", "visit-1");
      throw new Error("power cut");
    });
    await expect(failing).rejects.toThrow("power cut");
    await expect(engine.transact("readwrite", (tx) => tx.put("trips", { name: "no id" }))).rejects.toThrow();

    expect(await engine.transact("readonly", (tx) => tx.getAll("trips"))).toEqual([]);
    expect(await engine.transact("readonly", (tx) => tx.getAll("visits"))).toEqual([aVisit()]);
  });

  it("returns records in the order of their ids", async () => {
    await engine.transact("readwrite", async (tx) => {
      for (const id of ["b", "a", "C", "10", "9"]) await tx.put("visits", { id });
    });
    expect(await engine.transact("readonly", (tx) => tx.getAll("visits"))).toEqual([
      { id: "10" },
      { id: "9" },
      { id: "C" },
      { id: "a" },
      { id: "b" },
    ]);
  });

  it("holds on to records that cannot be read, which are counted and never deleted", async () => {
    await engine.transact("readwrite", async (tx) => {
      await tx.put("visits", aVisit());
      await tx.put("visits", { id: "damaged", start: "yesterday" });
      await tx.put("trips", { id: "damaged" });
      await tx.put("cities", { id: "damaged" });
      await tx.put("wishes", { cityId: "damaged" });
    });
    const repository = createRepository(engine);
    expect(await repository.load()).toEqual({ atlas: { ...EMPTY, visits: [aVisit()] }, unreadable: 4 });
    expect(await engine.transact("readonly", (tx) => tx.getAll("visits"))).toHaveLength(2);
  });
});

describe("IndexedDB in particular", () => {
  afterEach(() => vi.restoreAllMocks());

  it("still has everything after closing and opening again", async () => {
    const name = freshName();
    const before = createRepository(indexedDbEngine(name));
    await before.seedSamples(SAMPLE_ATLAS);
    await before.saveVisit(aVisit());
    const saved = await before.load();
    await before.close();

    const after = createRepository(indexedDbEngine(name));
    expect(await after.load()).toEqual(saved);
    await after.close();
  });

  it("keeps both entries when two tabs save at the same moment", async () => {
    const name = freshName();
    const [one, two] = [createRepository(indexedDbEngine(name)), createRepository(indexedDbEngine(name))];
    await Promise.all(
      Array.from({ length: 40 }, (_, n) =>
        Promise.all([one.saveVisit(aVisit({ id: `visit-one-${n}` })), two.saveVisit(aVisit({ id: `visit-two-${n}` }))]),
      ),
    );
    expect((await one.load()).atlas.visits).toHaveLength(80);
    await Promise.all([one.close(), two.close()]);
  });

  it("steps aside when a newer version of the app upgrades the database, then refuses to write to it", async () => {
    const name = freshName();
    const old = createRepository(indexedDbEngine(name));
    await old.saveVisit(aVisit());

    const newer = await openDB(name, 99, { blocked: () => expect.unreachable("the old tab did not let go") });
    await expect(old.saveVisit(aVisit({ id: "visit-late" }))).rejects.toMatchObject({ name: "VersionError" });
    expect(await newer.count("visits")).toBe(1);
    newer.close();
  });

  it("opens again by itself after the browser drops the connection", async () => {
    const open = vi.spyOn(indexedDB, "open");
    const repository = createRepository(indexedDbEngine(freshName()));
    await repository.saveVisit(aVisit());
    forceCloseDatabase(open.mock.results[0]?.value.result);
    await repository.saveVisit(aVisit({ id: "visit-2" }));
    expect((await repository.load()).atlas.visits).toHaveLength(2);
    await repository.close();
  });

  it("reports a save that the browser refuses at the last moment, as it does when the disk is full", async () => {
    const repository = createRepository(indexedDbEngine(freshName()));
    await repository.load();
    const put = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementationOnce(function (this: IDBObjectStore, record) {
      const request = put.call(this, record);
      request.addEventListener("success", () => this.transaction.abort());
      return request;
    });
    await expect(repository.saveVisit(aVisit())).rejects.toThrow();
    expect((await repository.load()).atlas).toEqual(EMPTY);
    await repository.close();
  });
});

describe("opening storage", () => {
  afterEach(async () => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    await deleteDB("memory-globe");
  });

  it("uses the browser's database when it can", async () => {
    const { repository, persistent, atlas } = await openStorage(SAMPLE_ATLAS);
    expect(persistent).toBe(true);
    expect(count(atlas)).toBe(SAMPLE_COUNT);
    await repository.close();
  });

  /**
   * This journal is already in people's browsers. Never edit it to make the test pass: when the model gains a field,
   * give the field a default instead.
   */
  it("opens a journal saved by the first version of the app", async () => {
    const written = "2026-12-27T00:00:00.000Z";
    const city = {
      ...{ id: "Q34600", name: "Kyoto", region: null, country: "Japan", countryCode: "JP" },
      ...{ lat: 35.0116, lng: 135.7681, source: "place-list", addedAt: written },
    };
    const visit = {
      ...{ id: "visit-1", cityId: "Q34600", stopId: "stop-1", start: "2024-04", end: null, rating: 5 },
      ...{ note: "Moss after rain.", origin: "user", createdAt: written, updatedAt: written },
    };
    const trip = {
      ...{ id: "trip-1", name: "Spring", status: "completed", stops: [{ id: "stop-1", cityId: "Q34600" }] },
      ...{ start: "2024", end: null, notes: "", origin: "ai", createdAt: written, updatedAt: written },
    };
    const wish = { cityId: "Q34600", addedAt: written, origin: "user" };

    const first = await openDB("memory-globe", 1, {
      upgrade(db) {
        for (const name of ["cities", "visits", "trips"]) db.createObjectStore(name, { keyPath: "id" });
        db.createObjectStore("wishes", { keyPath: "cityId" });
        db.createObjectStore("settings", { keyPath: "key" });
      },
    });
    await first.put("cities", city);
    await first.put("visits", visit);
    await first.put("trips", trip);
    await first.put("wishes", wish);
    await first.put("settings", { key: "samples-seeded" });
    first.close();

    const { repository, persistent, atlas, unreadable } = await openStorage(SAMPLE_ATLAS);
    expect({ persistent, unreadable }).toEqual({ persistent: true, unreadable: 0 });
    expect(atlas).toMatchObject({ cities: [city], visits: [visit], trips: [trip], wishes: [wish] });
    await repository.close();
  });

  it.each([
    ["missing", undefined],
    [
      "blocked by a privacy setting",
      {
        open() {
          throw new DOMException("Access denied", "SecurityError");
        },
      },
    ],
  ])("falls back to memory, and says so, when the database is %s", async (_, stub) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("indexedDB", stub);
    const { repository, persistent } = await openStorage(EMPTY);
    expect(persistent).toBe(false);
    expect(warn).toHaveBeenCalledOnce();
    await repository.saveVisit(aVisit());
    expect((await repository.load()).atlas.visits).toHaveLength(1);
  });

  it("refuses to open an atlas saved by a newer version instead of hiding it behind an empty one", async () => {
    (await openDB("memory-globe", 99)).close();
    await expect(openStorage(SAMPLE_ATLAS)).rejects.toBeInstanceOf(NewerAtlasError);
  });
});
