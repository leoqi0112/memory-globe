import type { Atlas } from "@/domain/atlas";
import { KINDS, type Kind, perKind, RECORDS } from "@/domain/changes";
import type { AtlasRepository, LoadedAtlas } from "./repository";

/** Each collection and the field that identifies a record in it. */
export const COLLECTIONS = { ...perKind((kind): string => RECORDS[kind].key), settings: "key" };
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
  /** There is nothing to wait for with these two. If one of them fails, so does the whole transaction. */
  put(collection: Collection, record: unknown): void;
  delete(collection: Collection, key: string): void;
}

const SAMPLES_SEEDED = "samples-seeded";

export function createRepository(engine: StorageEngine): AtlasRepository {
  return {
    load: () =>
      engine.transact("readonly", async (tx) => {
        const stored = perKind((): unknown[] => []);
        for (const kind of KINDS) stored[kind] = await tx.getAll(kind);
        return readRecords(stored);
      }),

    change: (changes) =>
      engine.transact("readwrite", async (tx) => {
        for (const { kind, key, record } of changes) {
          if (record) tx.put(kind, record);
          else if (kind !== "cities") tx.delete(kind, key);
        }
        // Last, because the same changes may take out what referred to them.
        for (const { kind, key, record } of changes)
          if (kind === "cities" && !record && !(await isUsed(tx, key))) tx.delete(kind, key);
      }),

    seedSamples: (samples) =>
      engine.transact("readwrite", async (tx) => {
        if (await tx.get("settings", SAMPLES_SEEDED)) return;
        tx.put("settings", { key: SAMPLES_SEEDED });
        for (const kind of KINDS) for (const sample of samples[kind]) tx.put(kind, sample);
      }),

    close: () => engine.close(),
  };
}

/** Tells the records that follow the rules from those that do not. */
export function readRecords(records: Record<Kind, unknown[]>): LoadedAtlas {
  const checked = perKind((kind) =>
    records[kind].map((record) => ({ record, valid: RECORDS[kind].rules.safeParse(record).data })),
  );
  return {
    atlas: perKind((kind) => checked[kind].flatMap(({ valid }) => valid ?? [])) as Atlas,
    unreadable: perKind((kind) => checked[kind].filter(({ valid }) => !valid).map(({ record }) => record)),
  };
}

/** Even a record that can no longer be read may come back one day, and then it needs its city. */
async function isUsed(tx: Transaction, city: string): Promise<boolean> {
  for (const kind of ["visits", "wishes", "trips"] as const)
    if ((await tx.getAll(kind)).some((record) => JSON.stringify(record).includes(`"cityId":"${city}"`))) return true;
  return false;
}
