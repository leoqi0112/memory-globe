import { describe, expect, it } from "vitest";
import { SAMPLE_ATLAS } from "@/data/samples";
import type { Atlas } from "@/domain/atlas";
import { put } from "@/domain/changes";
import { lacking, readBackup, writeBackup } from "@/storage/backup";
import { aCity, aTrip, aVisit, aWish, EMPTY } from "./records";

const mine: Atlas = { cities: [aCity()], visits: [aVisit()], trips: [aTrip()], wishes: [aWish()] };

describe("a backup", () => {
  it("holds everything someone has recorded, but none of the samples", () => {
    const both = Object.fromEntries(
      Object.entries(mine).map(([kind, records]) => [kind, [...SAMPLE_ATLAS[kind as keyof Atlas], ...records]]),
    ) as Atlas;
    expect(readBackup(writeBackup({ atlas: both, unreadable: EMPTY }))).toEqual({ atlas: mine, unreadable: EMPTY });
  });

  it("also holds records that cannot be read, just as they are", () => {
    const damaged = { ...EMPTY, visits: [{ id: "visit-9", start: "yesterday", note: "Still my words." }] };
    const text = writeBackup({ atlas: mine, unreadable: damaged });
    expect(text).toContain("Still my words.");
    expect(readBackup(text)).toEqual({ atlas: mine, unreadable: damaged });
  });

  it("can lack a kind of record", () => {
    expect(readBackup('{"app":"Memory Globe","format":1}')).toEqual({ atlas: EMPTY, unreadable: EMPTY });
  });

  it("can come from a version without plans and stories", () => {
    const { plan, story, ...old } = { ...aTrip(), stops: [{ id: "stop-1", cityId: "Q84" }] };
    const text = JSON.stringify({ app: "Memory Globe", format: 1, trips: [old] });
    const trips = [aTrip({ stops: [{ id: "stop-1", cityId: "Q84", days: [] }] })];
    expect(readBackup(text)).toEqual({ atlas: { ...EMPTY, trips }, unreadable: EMPTY });
  });

  it.each(["", "Dear diary", "null", "[]", "{}", "7", '{"app":"Another app","format":1,"visits":[]}'])(
    "is not recognised in %j",
    (text) => {
      expect(readBackup(text)).toBe("foreign");
    },
  );

  it("from a newer version of the app is left alone", () => {
    expect(readBackup('{"app":"Memory Globe","format":3,"visits":[]}')).toBe("newer");
  });
});

describe("what an atlas lacks of another one", () => {
  const LATER = "2026-05-06T07:08:09.000Z";

  it("is everything when it is empty, and nothing when they are the same", () => {
    expect(lacking(EMPTY, mine)).toEqual([
      put("cities", aCity()),
      put("visits", aVisit()),
      put("trips", aTrip()),
      put("wishes", aWish()),
    ]);
    expect(lacking(mine, mine)).toEqual([]);
  });

  it("is only what was changed last, where both have the same visit or trip", () => {
    const visit = aVisit({ note: "Second thoughts.", updatedAt: LATER });
    const trip = aTrip({ notes: "Second thoughts.", updatedAt: LATER });
    expect(lacking(mine, { ...mine, visits: [visit], trips: [trip] })).toEqual([
      put("visits", visit),
      put("trips", trip),
    ]);
    expect(lacking({ ...mine, visits: [visit], trips: [trip] }, mine)).toEqual([]);
  });

  it("includes a sample that someone has made their own", () => {
    const [sample] = SAMPLE_ATLAS.visits;
    if (!sample) throw new Error("There are no samples");
    const own = {
      ...sample,
      note: "What really happened.",
      origin: "user" as const,
      updatedAt: "2026-12-30T00:00:00.000Z",
    };
    expect(lacking(SAMPLE_ATLAS, { ...EMPTY, visits: [own] })).toEqual([put("visits", own)]);
  });
});
