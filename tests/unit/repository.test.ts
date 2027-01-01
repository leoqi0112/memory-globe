import "fake-indexeddb/auto";
import { forceCloseDatabase } from "fake-indexeddb";
import { deleteDB, openDB } from "idb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_ATLAS } from "@/data/samples";
import type { Atlas } from "@/domain/atlas";
import { put, take, withoutSamples } from "@/domain/changes";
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
    expect(await repository.load()).toEqual({ atlas: EMPTY, unreadable: EMPTY });
  });

  it("returns exactly what was saved, down to the spaces in the longest note", async () => {
    const longest = ` ${"é".repeat(19_998)}\n`;
    const mine = {
      cities: [aCity()],
      visits: [aVisit({ note: longest })],
      trips: [aTrip({ notes: longest })],
      wishes: [aWish()],
    };
    await repository.change([
      put("cities", aCity()),
      put("visits", aVisit({ note: longest })),
      put("trips", aTrip({ notes: longest })),
      put("wishes", aWish()),
    ]);
    expect(await atlas()).toEqual(mine);
  });

  it("replaces a record saved again under the same id", async () => {
    await repository.change([put("visits", aVisit({ rating: 2 }))]);
    await repository.change([put("visits", aVisit({ rating: 5 }))]);
    expect((await atlas()).visits).toEqual([aVisit({ rating: 5 })]);
  });

  it("deletes one record and leaves the rest, and accepts deleting what is already gone", async () => {
    await repository.change([put("visits", aVisit({ id: "visit-1" }))]);
    await repository.change([put("visits", aVisit({ id: "visit-2" }))]);
    await repository.change([put("trips", aTrip())]);
    await repository.change([put("wishes", aWish())]);

    await repository.change([take("visits", "visit-1")]);
    await repository.change([take("visits", "visit-1")]);
    await repository.change([take("trips", "trip-1")]);
    await repository.change([take("wishes", "Q34600")]);
    expect(await atlas()).toEqual({ ...EMPTY, visits: [aVisit({ id: "visit-2" })] });
  });

  it("deletes a city that nothing refers to, and no other", async () => {
    const nara = aCity({ id: "Q169134", name: "Nara" });
    await repository.change([put("cities", aCity())]);
    await repository.change([put("cities", nara)]);
    await repository.change([put("visits", aVisit())]);
    await repository.change([take("cities", aCity().id)]);
    expect(await atlas()).toEqual({ ...EMPTY, cities: [nara], visits: [aVisit()] });
    await repository.change([take("cities", aCity().id)]);
  });

  it.each<[string, () => Promise<void>]>([
    ["visit", () => repository.change([put("visits", aVisit({ cityId: "Q34600" }))])],
    ["wish", () => repository.change([put("wishes", aWish({ cityId: "Q34600" }))])],
    ["trip", () => repository.change([put("trips", aTrip({ stops: [{ id: "stop-1", cityId: "Q34600", days: [] }] }))])],
  ])("keeps a city for as long as a %s refers to it", async (_, save) => {
    await repository.change([put("cities", aCity())]);
    await save();
    await repository.change([take("cities", "Q34600")]);
    expect((await atlas()).cities).toEqual([aCity()]);
    // It can go together with whatever refers to it, in any order.
    const others = [take("visits", "visit-1"), take("wishes", "Q34600"), take("trips", "trip-1")];
    await repository.change([take("cities", "Q34600"), ...others]);
    expect(await atlas()).toEqual(EMPTY);
  });

  it("keeps a visit when its trip is deleted", async () => {
    await repository.change([put("trips", aTrip())]);
    await repository.change([put("visits", aVisit({ stopId: "stop-2" }))]);
    await repository.change([take("trips", "trip-1")]);
    expect((await atlas()).visits).toEqual([aVisit({ stopId: "stop-2" })]);
  });

  it("is not affected by later changes to an object it was given or handed out", async () => {
    const trip = aTrip();
    await repository.change([put("trips", trip)]);
    trip.stops.pop();
    (await atlas()).trips[0]?.stops.pop();
    expect((await atlas()).trips[0]?.stops).toHaveLength(2);
  });

  it("keeps every one of many saves made at the same moment", async () => {
    const visits = Array.from({ length: 40 }, (_, n) => aVisit({ id: `visit-${n}` }));
    await Promise.all(visits.map((visit) => repository.change([put("visits", visit)])));
    expect((await atlas()).visits).toHaveLength(40);
  });

  it("makes changes in the order in which they were asked for, without being waited for", async () => {
    const kyoto = [put("cities", aCity()), take("cities", "Q34600"), put("cities", aCity({ name: "Kyōto" }))];
    const letters = Array.from({ length: 40 }, (_, n) => put("visits", aVisit({ note: "a".repeat(n) })));
    await Promise.all([...kyoto, ...letters].map((change) => repository.change([change])));
    const [cities, visits] = [[aCity({ name: "Kyōto" })], [aVisit({ note: "a".repeat(39) })]];
    expect(await atlas()).toEqual({ ...EMPTY, cities, visits });
  });

  describe("samples", () => {
    it("are added on the first visit only, even when two tabs open at once", async () => {
      await Promise.all([repository.seedSamples(SAMPLE_ATLAS), repository.seedSamples(SAMPLE_ATLAS)]);
      expect(count(await atlas())).toBe(SAMPLE_COUNT);

      await repository.change(withoutSamples(await atlas()));
      await repository.seedSamples(SAMPLE_ATLAS);
      expect(await atlas()).toEqual(EMPTY);
    });

    it("are cleared without touching anything the person added", async () => {
      await repository.seedSamples(SAMPLE_ATLAS);
      await repository.change([put("cities", aCity())]);
      await repository.change([put("visits", aVisit({ stopId: "stop-sample-paris" }))]);
      await repository.change([put("trips", aTrip({ origin: "ai" }))]);
      await repository.change([put("wishes", aWish())]);

      await repository.change(withoutSamples(await atlas()));
      expect(await atlas()).toEqual({
        cities: [aCity()],
        visits: [aVisit({ stopId: "stop-sample-paris" })],
        trips: [aTrip({ origin: "ai" })],
        wishes: [aWish()],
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
    await engine.transact("readwrite", async (tx) => tx.put("visits", aVisit()));
    const failing = engine.transact("readwrite", async (tx) => {
      tx.put("trips", aTrip());
      tx.delete("visits", "visit-1");
      throw new Error("power cut");
    });
    await expect(failing).rejects.toThrow("power cut");
    await expect(engine.transact("readwrite", async (tx) => tx.put("trips", { name: "no id" }))).rejects.toThrow();

    expect(await engine.transact("readonly", (tx) => tx.getAll("trips"))).toEqual([]);
    expect(await engine.transact("readonly", (tx) => tx.getAll("visits"))).toEqual([aVisit()]);
  });

  it("returns records in the order of their ids", async () => {
    await engine.transact("readwrite", async (tx) => {
      for (const id of ["b", "a", "C", "10", "9"]) tx.put("visits", { id });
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
    expect(await repository.load()).toEqual({
      atlas: { ...EMPTY, visits: [aVisit()] },
      unreadable: {
        cities: [{ id: "damaged" }],
        visits: [{ id: "damaged", start: "yesterday" }],
        trips: [{ id: "damaged" }],
        wishes: [{ cityId: "damaged" }],
      },
    });
    expect(await engine.transact("readonly", (tx) => tx.getAll("visits"))).toHaveLength(2);
  });
});

describe("IndexedDB in particular", () => {
  afterEach(() => vi.restoreAllMocks());

  it("still has everything after closing and opening again", async () => {
    const name = freshName();
    const before = createRepository(indexedDbEngine(name));
    await before.seedSamples(SAMPLE_ATLAS);
    await before.change([put("visits", aVisit())]);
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
        Promise.all([
          one.change([put("visits", aVisit({ id: `visit-one-${n}` }))]),
          two.change([put("visits", aVisit({ id: `visit-two-${n}` }))]),
        ]),
      ),
    );
    expect((await one.load()).atlas.visits).toHaveLength(80);
    await Promise.all([one.close(), two.close()]);
  });

  it("steps aside when a newer version of the app upgrades the database, then refuses to write to it", async () => {
    const name = freshName();
    const old = createRepository(indexedDbEngine(name));
    await old.change([put("visits", aVisit())]);

    const newer = await openDB(name, 99, { blocked: () => expect.unreachable("the old tab did not let go") });
    await expect(old.change([put("visits", aVisit({ id: "visit-late" }))])).rejects.toMatchObject({
      name: "VersionError",
    });
    expect(await newer.count("visits")).toBe(1);
    newer.close();
  });

  it("opens again by itself after the browser drops the connection", async () => {
    const open = vi.spyOn(indexedDB, "open");
    const repository = createRepository(indexedDbEngine(freshName()));
    await repository.change([put("visits", aVisit())]);
    forceCloseDatabase(open.mock.results[0]?.value.result);
    await repository.change([put("visits", aVisit({ id: "visit-2" }))]);
    expect((await repository.load()).atlas.visits).toHaveLength(2);
    await repository.close();
  });

  it("hands a change over completely before the page can do anything else, such as going away", async () => {
    const repository = createRepository(indexedDbEngine(freshName()));
    await repository.load();
    const commit = vi.spyOn(IDBTransaction.prototype, "commit");
    const saving = repository.change([put("visits", aVisit()), put("wishes", aWish()), take("trips", "trip-1")]);
    for (let n = 0; n < 20; n++) await null;
    expect(commit).toHaveBeenCalledOnce();
    await saving;
    await repository.close();
  });

  it("reports a save that the browser refuses at the last moment, as it does when the disk is full", async () => {
    const repository = createRepository(indexedDbEngine(freshName()));
    await repository.load();
    vi.spyOn(IDBTransaction.prototype, "commit").mockImplementationOnce(function (this: IDBTransaction) {
      this.abort();
    });
    await expect(repository.change([put("visits", aVisit())])).rejects.toThrow();
    expect((await repository.load()).atlas).toEqual(EMPTY);
    await repository.close();
  });

  it("names the reason when the browser refuses one of the records, and then keeps none of them", async () => {
    const repository = createRepository(indexedDbEngine(freshName()));
    await repository.change([put("visits", aVisit())]);
    // Unlike put, add refuses a record that is there already.
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(IDBObjectStore.prototype.add);
    const refused = repository.change([put("wishes", aWish()), put("visits", aVisit({ rating: 2 }))]);
    await expect(refused).rejects.toMatchObject({ name: "ConstraintError" });
    expect((await repository.load()).atlas).toEqual({ ...EMPTY, visits: [aVisit()] });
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
    expect({ persistent, unreadable }).toEqual({ persistent: true, unreadable: EMPTY });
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
    await repository.change([put("visits", aVisit())]);
    expect((await repository.load()).atlas.visits).toHaveLength(1);
  });

  it("refuses to open an atlas saved by a newer version instead of hiding it behind an empty one", async () => {
    (await openDB("memory-globe", 99)).close();
    await expect(openStorage(SAMPLE_ATLAS)).rejects.toBeInstanceOf(NewerAtlasError);
  });
});
