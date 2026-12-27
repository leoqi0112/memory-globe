import { COLLECTIONS, type Collection, keyOf, type StorageEngine } from "./create-repository";

/** Keeps everything in memory: for tests, and for when the browser's storage cannot be opened. */
export function memoryEngine(): StorageEngine {
  type Records = Map<string, unknown>;
  const names = Object.keys(COLLECTIONS) as Collection[];

  let saved = new Map<Collection, Records>(names.map((name) => [name, new Map()]));
  let queue: Promise<unknown> = Promise.resolve();

  return {
    transact(mode, work) {
      const turn = queue.then(async () => {
        const draft = new Map([...saved].map(([name, records]) => [name, new Map(records)]));
        const records = (name: Collection) => draft.get(name) as Records;
        const result = await work({
          get: async (name, key) => structuredClone(records(name).get(key)),
          getAll: async (name) => {
            const inKeyOrder = [...records(name)].sort(([a], [b]) => (a < b ? -1 : 1));
            return structuredClone(inKeyOrder.map(([, record]) => record));
          },
          put: async (name, record) => void records(name).set(keyOf(name, record), structuredClone(record)),
          delete: async (name, key) => void records(name).delete(key),
        });
        if (mode === "readwrite") saved = draft;
        return result;
      });
      queue = turn.catch(() => {});
      return turn;
    },
    close: async () => {},
  };
}
