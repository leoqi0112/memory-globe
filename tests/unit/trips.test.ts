import { describe, expect, it } from "vitest";
import { CURATED_CITIES } from "@/data/cities";
import { SAMPLE_ATLAS } from "@/data/samples";
import type { CityId } from "@/domain/ids";
import {
  inOrder,
  isEmptyTrip,
  isUnnamed,
  LONGEST_NAME,
  named,
  nameFor,
  newTrip,
  rerouted,
  type Stop,
  Trip,
} from "@/domain/trip";
import { aTrip } from "./records";

const nameOf = (id: CityId) => CURATED_CITIES.find((city) => city.id === id)?.name;
const stops = (...cities: CityId[]): Stop[] => cities.map((cityId, i) => ({ id: `stop-${i}`, cityId }));
const [LONDON, PARIS, TOKYO, NOWHERE] = ["Q84", "Q90", "Q1490", "Q404"] as const;

describe("the name of a trip", () => {
  it.each([
    [[], "New trip"],
    [["Tokyo"], "Tokyo"],
    [["Tokyo", "Seoul"], "Tokyo to Seoul"],
    [["London", "Paris", "Istanbul", "Cairo"], "London to Cairo"],
    [["London", "Paris", "London"], "Round trip from London"],
  ])("comes from its stops as long as nobody has given it one: %j", (cities, name) => {
    expect(nameFor(cities)).toBe(name);
  });

  it("is never longer than a trip may be called", () => {
    const longest = "Llanfair".repeat(15);
    expect(nameFor([longest, "x".repeat(120)])).toHaveLength(LONGEST_NAME);
    expect(Trip.safeParse(aTrip({ name: nameFor([longest, longest]) })).success).toBe(true);
  });

  it("follows the stops, until someone writes another one", () => {
    let trip = rerouted(newTrip(), stops(LONDON), nameOf);
    expect(trip.name).toBe("London");
    trip = rerouted(trip, stops(LONDON, NOWHERE, TOKYO), nameOf);
    expect(trip.name).toBe("London to Tokyo");
    trip = named(trip, "  The long way ", nameOf);
    expect(isUnnamed(trip, nameOf)).toBe(false);
    trip = rerouted(trip, stops(LONDON, PARIS), nameOf);
    expect(trip.name).toBe("The long way");
    // Whoever clears the field gets the first one back.
    trip = named(trip, " ", nameOf);
    expect([trip.name, isUnnamed(trip, nameOf)]).toEqual(["London to Paris", true]);
  });
});

describe("a new trip", () => {
  it("follows the rules, and is empty until there is something in it", () => {
    const trip = newTrip();
    expect(Trip.safeParse(trip).success).toBe(true);
    expect(isEmptyTrip(trip)).toBe(true);
    const changes = [{ stops: stops(PARIS) }, { start: "2027" }, { notes: "Boots" }, { name: "Somewhere" }];
    for (const change of changes) expect(isEmptyTrip({ ...trip, ...change })).toBe(false);
  });
});

describe("the list of trips", () => {
  it("begins with the next one, and ends with the first one that was made, or that has no date", () => {
    const trip = (id: string, status: Trip["status"], start: string | null) =>
      aTrip({ id: `trip-${id}`, status, start });
    const trips = [
      trip("some-day", "planned", null),
      trip("2019", "completed", "2019-07"),
      trip("in-may", "planned", "2027-05"),
      trip("long-ago", "completed", null),
      trip("2024", "completed", "2024"),
      trip("in-march", "planned", "2027-03-02"),
    ];
    const ids = ["trip-in-march", "trip-in-may", "trip-some-day", "trip-2024", "trip-2019", "trip-long-ago"];
    expect(inOrder(trips).map(({ id }) => id)).toEqual(ids);
    expect(inOrder(SAMPLE_ATLAS.trips).map(({ name }) => name)).toEqual(["Across the Pacific", "London to Cairo"]);
  });
});
