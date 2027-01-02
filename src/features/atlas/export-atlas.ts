import { isSample } from "@/domain/changes";
import { today } from "@/domain/dates";
import { writeBackup } from "@/storage/backup";
import type { LoadedAtlas } from "@/storage/repository";

/** Whether there is anything in it beside the samples, which are never exported. */
export const hasOwn = ({ atlas, unreadable }: LoadedAtlas) =>
  [...Object.values(atlas), ...Object.values(unreadable)].flat().some((record) => !isSample(record));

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
