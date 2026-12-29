import type { ZodType } from "zod";
import { type Atlas, Wish } from "@/domain/atlas";
import { AddedCity } from "@/domain/city";
import { Trip } from "@/domain/trip";
import { Visit } from "@/domain/visit";
import type { AtlasRepository } from "./repository";

/** Each collection and the field that identifies a record in it. */
export const COLLECTIONS = {
  cities: "id",
  visits: "id",
  trips: "id",
  wishes: "cityId",
  settings: "key",
} as const;
export type Collection = keyof typeof COLLECTIONS;

export function keyOf(name: Collection, record: unknown): string {
  const key = (record as Record<string, unknown>)[COLLECTIONS[name]];
  if (typeof key !== "string") throw new Error(`A record in "${name}" needs a "${COLLECTIONS[name]}"`);
  return key;
}

/** What a storage engine has to offer. The rules live here, once, and apply to every engine. */
export interface StorageEngine {
  /** Runs `work` so that it either happens completely or, if it throws, not at all. */
  transact<T>(mode: "readonly" | "readwrite", work: (tx: Transaction) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/** `work` may only wait on these methods. IndexedDB ends a transaction that waits on anything else. */
export interface Transaction {
  get(collection: Collection, key: string): Promise<unknown>;
  getAll(collection: Collection): Promise<unknown[]>;
  put(collection: Collection, record: unknown): Promise<void>;
  delete(collection: Collection, key: string): Promise<void>;
}

const SCHEMAS: { [Name in keyof Atlas]: ZodType<Atlas[Name][number]> } = {
  cities: AddedCity,
  visits: Visit,
  trips: Trip,
  wishes: Wish,
};
const SAMPLED = ["trips", "visits", "wishes"] as const;
const SAMPLES_SEEDED = "samples-seeded";

export function createRepository(engine: StorageEngine): AtlasRepository {
  async function save<Name extends keyof Atlas>(name: Name, record: Atlas[Name][number]): Promise<void> {
    const valid = SCHEMAS[name].parse(record);
    const kept = isSample(valid) ? { ...valid, origin: "user" } : valid;
    await engine.transact("readwrite", (tx) => tx.put(name, kept));
  }

  function remove(name: keyof Atlas, key: string): Promise<void> {
    return engine.transact("readwrite", (tx) => tx.delete(name, key));
  }

  return {
    load: () =>
      engine.transact("readonly", async (tx) => {
        const cities = await readAll(tx, "cities");
        const visits = await readAll(tx, "visits");
        const trips = await readAll(tx, "trips");
        const wishes = await readAll(tx, "wishes");
        return {
          atlas: { cities: cities.records, visits: visits.records, trips: trips.records, wishes: wishes.records },
          unreadable: cities.unreadable + visits.unreadable + trips.unreadable + wishes.unreadable,
        };
      }),

    saveCity: (city) => save("cities", city),
    deleteCity: (id) =>
      engine.transact("readwrite", async (tx) => {
        for (const name of ["visits", "wishes", "trips"] as const) {
          // Even a record that can no longer be read may come back one day, and then it needs its city.
          const isUsed = (await tx.getAll(name)).some((record) => JSON.stringify(record).includes(`"cityId":"${id}"`));
          if (isUsed) throw new Error(`The city ${id} is still used in "${name}"`);
        }
        await tx.delete("cities", id);
      }),
    saveVisit: (visit) => save("visits", visit),
    deleteVisit: (id) => remove("visits", id),
    saveTrip: (trip) => save("trips", trip),
    deleteTrip: (id) => remove("trips", id),
    saveWish: (wish) => save("wishes", wish),
    deleteWish: (cityId) => remove("wishes", cityId),

    seedSamples: (samples) =>
      engine.transact("readwrite", async (tx) => {
        if (await tx.get("settings", SAMPLES_SEEDED)) return;
        await tx.put("settings", { key: SAMPLES_SEEDED });
        for (const name of SAMPLED) {
          for (const sample of samples[name]) await tx.put(name, sample);
        }
      }),

    clearSamples: () =>
      engine.transact("readwrite", async (tx) => {
        for (const name of SAMPLED) {
          for (const record of await tx.getAll(name)) {
            if (isSample(record)) await tx.delete(name, keyOf(name, record));
          }
        }
      }),

    close: () => engine.close(),
  };
}

async function readAll<Name extends keyof Atlas>(tx: Transaction, name: Name) {
  const parsed = (await tx.getAll(name)).map((record) => SCHEMAS[name].safeParse(record));
  const records = parsed.filter((result) => result.success).map((result) => result.data);
  return { records: records as Atlas[Name], unreadable: parsed.length - records.length };
}

function isSample(record: unknown): boolean {
  return (record as { origin?: unknown }).origin === "sample";
}
