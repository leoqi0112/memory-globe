import type { Change } from "@/domain/changes";

export type Saver = {
  /** Writes these changes, and with them everything else that is not known to be written. */
  save: (changes: Change[]) => void;
  /** Whether everything has been written. */
  isIdle: () => boolean;
};

const nameOf = ({ kind, key }: Change) => `${kind}/${key}`;

/**
 * Writes changes in the background, so that the screen never waits for the storage. They are handed over at once and not
 * held back until earlier ones have arrived, because the page can go at any moment. What the storage refuses is kept, and
 * goes along with the next change. Of several changes to the same record, only the latest counts. `onResult` hears of
 * every refusal, and of the moment at which nothing is left to write.
 */
export function createSaver(write: (changes: Change[]) => Promise<void>, onResult: (error: unknown) => void): Saver {
  /** Everything that is not known to be written. */
  const open = new Map<string, Change>();
  const isOpen = (change: Change) => open.get(nameOf(change)) === change;

  async function handOver(changes: Change[]) {
    try {
      await write(changes);
    } catch (error) {
      // Nothing is lost if there are newer changes to the same records, because those are on their way.
      if (changes.some(isOpen)) onResult(error ?? new Error("The storage refused without a reason"));
      return;
    }
    for (const change of changes) if (isOpen(change)) open.delete(nameOf(change));
    if (open.size === 0) onResult(null);
  }

  return {
    save(changes) {
      for (const change of changes) open.set(nameOf(change), change);
      void handOver([...open.values()]);
    },
    isIdle: () => open.size === 0,
  };
}
