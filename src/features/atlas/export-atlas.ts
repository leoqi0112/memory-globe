import { today } from "@/domain/dates";
import { writeBackup } from "@/storage/backup";
import type { LoadedAtlas } from "@/storage/repository";

/** Hands someone their atlas as a file. */
export const exportAtlas = ({ atlas, unreadable }: LoadedAtlas) =>
  saveFile(`memory-globe-${today()}.json`, writeBackup({ atlas, unreadable }), "application/json");

/** Saves a text where the browser puts what someone downloads. */
export function saveFile(name: string, text: string, type: string) {
  const address = URL.createObjectURL(new Blob([text], { type }));
  Object.assign(document.createElement("a"), { href: address, download: name }).click();
  // Some browsers only begin to read it after a moment.
  setTimeout(() => URL.revokeObjectURL(address), 60_000);
}
