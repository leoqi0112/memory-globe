import { type IDBPDatabase, openDB } from "idb";
import { COLLECTIONS, type Collection, type StorageEngine } from "./create-repository";

/**
 * Raise this whenever a stored record gains or changes a field, not only for a new collection. A tab still running the
 * older code is then refused, where it would otherwise save records without the new field.
 */
const VERSION = 1;

/**
 * Keeps the atlas in the browser's own database. Records are stored separately, so two open tabs only collide when they
 * save the same one. The later save then replaces the earlier one completely.
 */
export function indexedDbEngine(databaseName = "memory-globe"): StorageEngine {
  const names = Object.keys(COLLECTIONS) as Collection[];
  let connection: Promise<IDBPDatabase> | null = null;

  function connect(): Promise<IDBPDatabase> {
    if (connection) return connection;
    const opening = openDB(databaseName, VERSION, {
      upgrade(db) {
        for (const name of names) {
          if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: COLLECTIONS[name] });
        }
      },
      // A tab running a newer version of the app is waiting to upgrade the database, so step aside.
      blocking(_current, _next, event) {
        connection = null;
        (event.target as IDBDatabase).close();
      },
      terminated() {
        connection = null;
      },
    });
    connection = opening;
    opening.catch(() => {
      if (connection === opening) connection = null;
    });
    return opening;
  }

  return {
    async transact(mode, work) {
      const db = await connect();
      const tx = db.transaction(names, mode);
      let refusal: unknown;
      const send = (request?: Promise<unknown>) =>
        void request?.catch((error: unknown) => {
          refusal ??= error;
        });
      try {
        const result = await work({
          get: (name, key) => tx.objectStore(name).get(key),
          getAll: (name) => tx.objectStore(name).getAll(),
          put: (name, record) => send(tx.objectStore(name).put?.(record)),
          delete: (name, key) => send(tx.objectStore(name).delete?.(key)),
        });
        // Otherwise the browser would wait for the page before it completes this, and the page may be about to go.
        tx.commit();
        await tx.done;
        return result;
      } catch (error) {
        // Without an abort, IndexedDB would keep whatever was written before the failure.
        tx.done.catch(() => {});
        try {
          tx.abort();
        } catch {
          // Already aborted by the failure itself.
        }
        throw refusal ?? error;
      }
    },
    async close() {
      const closing = connection;
      connection = null;
      (await closing?.catch(() => null))?.close();
    },
  };
}
