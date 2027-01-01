import { z } from "zod";
import type { Atlas } from "@/domain/atlas";
import { type Change, idOf, isSample, KINDS, perKind, put } from "@/domain/changes";
import { readRecords } from "./create-repository";
import type { LoadedAtlas } from "./repository";

const APP = "Memory Globe";
/**
 * Raise this when an older version of the app would lose something from the file. 2: trips have plans and stories. This
 * version still reads all the older ones.
 */
const FORMAT = 2;

const Header = z.object({ app: z.literal(APP), format: z.int().positive() });
const Records = z.array(z.unknown()).catch([]);

/**
 * An atlas as the text of a file. The samples are left out, because every atlas brings its own. Records that this version
 * of the app cannot read are in there, because another version may.
 */
export function writeBackup({ atlas, unreadable }: LoadedAtlas): string {
  const records = perKind((kind) => [...atlas[kind], ...unreadable[kind]].filter((record) => !isSample(record)));
  return JSON.stringify({ app: APP, format: FORMAT, exportedAt: new Date().toISOString(), ...records }, null, 2);
}

/** What is in such a file. "foreign" when it is something else, "newer" when it takes a newer version to read it. */
export function readBackup(text: string): LoadedAtlas | "foreign" | "newer" {
  const file = parse(text);
  const header = Header.safeParse(file);
  if (!header.success) return "foreign";
  if (header.data.format > FORMAT) return "newer";
  return readRecords(perKind((kind) => Records.parse((file as Record<string, unknown>)[kind])));
}

/** What an atlas lacks of another one. Where both have the same record, the one that was changed last counts. */
export function lacking(atlas: Atlas, other: Atlas): Change[] {
  return KINDS.flatMap((kind) => {
    const own = new Map(atlas[kind].map((record) => [idOf(kind, record), record]));
    return other[kind]
      .filter((record) => changedAt(record) > changedAt(own.get(idOf(kind, record))))
      .map((record) => put(kind, record));
  });
}

/** Before all time for a record that is missing, and the same for all that never change. */
function changedAt(record: object | undefined): number {
  if (!record) return Number.NEGATIVE_INFINITY;
  return "updatedAt" in record ? Date.parse(String(record.updatedAt)) : 0;
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
