import "fake-indexeddb/auto";
import { deleteDB } from "idb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import { withoutSamples } from "@/domain/changes";
import type { City } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import { isBlank, newVisit, type Visit } from "@/domain/visit";
import { createRepository } from "@/storage/create-repository";
import { indexedDbEngine } from "@/storage/indexeddb-engine";
import type { AtlasRepository } from "@/storage/repository";
import { aCity, aVisit } from "./records";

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
