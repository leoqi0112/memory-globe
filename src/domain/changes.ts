import { type Atlas, Wish } from "./atlas";
import { AddedCity } from "./city";
import { Trip } from "./trip";
import { Visit } from "./visit";

/** The kinds of records in an atlas: the rules each has to follow, and the field that identifies one. */
export const RECORDS = {
  cities: { rules: AddedCity, key: "id" },
  visits: { rules: Visit, key: "id" },
  trips: { rules: Trip, key: "id" },
  wishes: { rules: Wish, key: "cityId" },
} as const;
export type Kind = keyof typeof RECORDS;
export const KINDS = Object.keys(RECORDS) as Kind[];

/** One value for each kind of record. */
export function perKind<T>(make: (kind: Kind) => T): Record<Kind, T> {
  return Object.fromEntries(KINDS.map((kind) => [kind, make(kind)])) as Record<Kind, T>;
}

export function idOf<K extends Kind>(kind: K, record: Atlas[K][number]): string {
  return (record as unknown as Record<string, string>)[RECORDS[kind].key] as string;
}

/** Puts a record into the atlas, in place of any other with its key, or takes out the one with that key. */
export type Change = { [K in Kind]: { kind: K; key: string; record: Atlas[K][number] | null } }[Kind];

/** Throws when the record breaks the rules, so that nothing broken is ever on its way to the storage. */
export function put<K extends Kind>(kind: K, record: Atlas[K][number]): Change {
  return { kind, key: idOf(kind, record), record: RECORDS[kind].rules.parse(record) } as Change;
}

export function take(kind: Kind, key: string): Change {
  return { kind, key, record: null };
}

/** The atlas after these changes. What they do not touch stays the same object. */
export function applied(changes: Change[], atlas: Atlas): Atlas {
  return perKind((kind) => {
    const ours = changes.filter((change) => change.kind === kind);
    if (ours.length === 0) return atlas[kind];
    const records = new Map<string, unknown>(atlas[kind].map((record) => [idOf(kind, record), record]));
    for (const { key, record } of ours) record ? records.set(key, record) : records.delete(key);
    return [...records.values()];
  }) as Atlas;
}

/** What brings back the atlas as it is before these changes. */
export function undoing(changes: Change[], atlas: Atlas): Change[] {
  return changes.map(({ kind, key }) => {
    const before = atlas[kind].find((record) => idOf(kind, record) === key);
    return before ? put(kind, before) : take(kind, key);
  });
}

/** The later of two states, with the very same objects as before wherever nothing differs, so that nothing starts afresh. */
export function renewed<T extends Record<Kind, unknown[]>>(before: T, now: T): T {
  const next = perKind((kind) => (isAlike(before[kind], now[kind]) ? before[kind] : now[kind])) as T;
  return KINDS.every((kind) => next[kind] === before[kind]) ? before : next;
}

/** In whatever order the records are. */
function isAlike(some: unknown[], others: unknown[]): boolean {
  const [a, b] = [some, others].map((records) => records.map((record) => JSON.stringify(record)).sort());
  return some.length === others.length && !!a?.every((record, at) => record === b?.[at]);
}

/** Takes out everything that was invented. */
export function withoutSamples({ visits, trips, wishes }: Atlas): Change[] {
  return [
    ...visits.filter(isSample).map(({ id }) => take("visits", id)),
    ...trips.filter(isSample).map(({ id }) => take("trips", id)),
    ...wishes.filter(isSample).map(({ cityId }) => take("wishes", cityId)),
  ];
}

export function isSample(record: unknown): boolean {
  return (record as { origin?: unknown } | null)?.origin === "sample";
}

const NOUNS: Record<Kind, [string, string]> = {
  cities: ["city", "cities"],
  visits: ["visit", "visits"],
  trips: ["trip", "trips"],
  wishes: ["wish", "wishes"],
};
const inWords = new Intl.ListFormat("en-GB");

/** Such as "2 visits, 1 trip and 3 cities". */
export function summarise(changes: Change[]): string {
  const parts = (["visits", "trips", "wishes", "cities"] as const).flatMap((kind) => {
    const count = changes.filter((change) => change.kind === kind).length;
    return count === 0 ? [] : `${count} ${NOUNS[kind][count === 1 ? 0 : 1]}`;
  });
  return inWords.format(parts);
}
