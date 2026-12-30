import type { Atlas } from "@/domain/atlas";
import { createRepository, type StorageEngine } from "./create-repository";
import { indexedDbEngine } from "./indexeddb-engine";
import { memoryEngine } from "./memory-engine";
import type { AtlasRepository, LoadedAtlas } from "./repository";

export type OpenedAtlas = LoadedAtlas & {
  repository: AtlasRepository;
  /** False when the browser's storage cannot be opened, so whatever happens now is lost with the tab. */
  persistent: boolean;
};

/** The stored atlas was written by a newer version of the app. Opening it anyway could damage it. */
export class NewerAtlasError extends Error {
  override name = "NewerAtlasError";
}

export async function openStorage(samples: Atlas): Promise<OpenedAtlas> {
  try {
    return { ...(await start(indexedDbEngine(), samples)), persistent: true };
  } catch (error) {
    if (isFromNewerVersion(error)) {
      throw new NewerAtlasError("This atlas was saved by a newer version of Memory Globe", { cause: error });
    }
    console.warn("Browser storage could not be opened, so this atlas will not be saved.", error);
    return { ...(await start(memoryEngine(), samples)), persistent: false };
  }
}

/** Whether the storage refuses because a newer version of the app has taken it over. */
export function isFromNewerVersion(error: unknown): boolean {
  return error instanceof DOMException && error.name === "VersionError";
}

async function start(engine: StorageEngine, samples: Atlas) {
  const repository = createRepository(engine);
  await repository.seedSamples(samples);
  return { repository, ...(await repository.load()) };
}
