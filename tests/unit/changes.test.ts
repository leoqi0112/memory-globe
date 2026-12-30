import { describe, expect, it, test } from "vitest";
import { SAMPLE_ATLAS } from "@/data/samples";
import type { Atlas } from "@/domain/atlas";
import { applied, put, renewed, summarise, take, undoing, withoutSamples } from "@/domain/changes";
import { isBlank, newVisit, Visit } from "@/domain/visit";
import { aCity, aTrip, aVisit, aWish, EMPTY } from "./records";

const mine: Atlas = {
  cities: [aCity()],
  visits: [aVisit(), aVisit({ id: "visit-2" })],
  trips: [aTrip()],
  wishes: [aWish()],
};

describe("a change", () => {
  it.each<[string, () => unknown]>([
    ["a rating of 9", () => put("visits", aVisit({ rating: 9 }))],
    ["30 February", () => put("visits", aVisit({ start: "2024-02-30" }))],
    ["an end before the start", () => put("visits", aVisit({ start: "2024-10", end: "2024-09" }))],
    ["a note that is too long", () => put("visits", aVisit({ note: "é".repeat(20_001) }))],
    ["a trip without a name", () => put("trips", aTrip({ name: "" }))],
  ])("cannot be made with %s", (_, make) => {
    expect(make).toThrow();
  });

  it("puts records in, replaces them and takes them out", () => {
    const changes = [
      put("visits", aVisit({ rating: 2 })),
      put("visits", aVisit({ id: "visit-3" })),
      take("visits", "visit-2"),
      take("wishes", aWish().cityId),
    ];
    expect(applied(changes, mine)).toEqual({
      ...mine,
      visits: [aVisit({ rating: 2 }), aVisit({ id: "visit-3" })],
      wishes: [],
    });
  });

  it("leaves what it does not touch the same object, so that nothing else has to be worked out again", () => {
    const after = applied([take("visits", "visit-2")], mine);
    expect(after.cities).toBe(mine.cities);
    expect(after.trips).toBe(mine.trips);
    expect(after.visits[0]).toBe(mine.visits[0]);
    expect(mine.visits).toHaveLength(2);
  });

  it("can be undone, whatever it did", () => {
    const changes = [
      put("visits", aVisit({ note: "Something else." })),
      put("visits", aVisit({ id: "visit-3" })),
      take("visits", "visit-2"),
      take("trips", "trip-1"),
      take("cities", "Q404"),
    ];
    const back = applied(undoing(changes, mine), applied(changes, mine));
    expect(back.visits.toSorted((a, b) => a.id.localeCompare(b.id))).toEqual(mine.visits);
    expect({ ...back, visits: [] }).toEqual({ ...mine, visits: [] });
  });
});

describe("a later state of the atlas", () => {
  const copy = structuredClone(mine);

  it("is the very same object as before when nothing differs, in whatever order the records are", () => {
    expect(renewed(mine, copy)).toBe(mine);
    expect(renewed(mine, { ...copy, visits: copy.visits.toReversed() })).toBe(mine);
  });

  it("has new objects only where something differs", () => {
    const visits = [aVisit(), aVisit({ id: "visit-2", note: "From another tab." })];
    const later = renewed(mine, { ...copy, visits, wishes: [] });
    expect(later).toEqual({ ...mine, visits, wishes: [] });
    expect(later.trips).toBe(mine.trips);
    expect(later.cities).toBe(mine.cities);
    expect(renewed(mine, { ...copy, visits: copy.visits.slice(1) }).visits).toHaveLength(1);
  });
});

test("samples can be removed, and come back as samples", () => {
  const atlas = applied([put("visits", aVisit()), put("trips", aTrip({ origin: "ai" }))], SAMPLE_ATLAS);
  const removal = withoutSamples(atlas);
  const after = applied(removal, atlas);
  expect(after).toEqual({ ...EMPTY, visits: [aVisit()], trips: [aTrip({ origin: "ai" })] });
  const back = applied(undoing(removal, atlas), after);
  expect(withoutSamples(back)).toHaveLength(removal.length);
});

test("changes are counted in words", () => {
  const visits = [put("visits", aVisit()), take("visits", "visit-2")];
  expect(summarise(visits.slice(1))).toBe("1 visit");
  expect(summarise([...visits, put("trips", aTrip())])).toBe("2 visits and 1 trip");
  const all = [put("cities", aCity()), put("wishes", aWish()), put("trips", aTrip()), ...visits];
  expect(summarise(all)).toBe("2 visits, 1 trip, 1 wish and 1 city");
});

test("a new visit says nothing yet, except that it was made", () => {
  const visit = newVisit("Q90");
  expect(Visit.parse(visit)).toEqual(visit);
  expect(isBlank(visit)).toBe(true);
  expect(isBlank({ ...visit, note: " \n" })).toBe(true);
  for (const something of [{ start: "2024" }, { rating: 1 }, { note: "Rain." }])
    expect(isBlank({ ...visit, ...something })).toBe(false);
});
