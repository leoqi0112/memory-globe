import { today } from "@/domain/dates";
import { writeBackup } from "@/storage/backup";
import type { LoadedAtlas } from "@/storage/repository";

/** Hands someone their atlas as a file. */
export function exportAtlas({ atlas, unreadable }: LoadedAtlas) {
  const address = URL.createObjectURL(new Blob([writeBackup({ atlas, unreadable })], { type: "application/json" }));
  Object.assign(document.createElement("a"), { href: address, download: `memory-globe-${today()}.json` }).click();
  // Some browsers only begin to read it after a moment.
  setTimeout(() => URL.revokeObjectURL(address), 60_000);
}
