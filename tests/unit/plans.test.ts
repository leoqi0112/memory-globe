import { describe, expect, it } from "vitest";
import {
  askForPlan,
  checkedPlan,
  PlanDraft,
  PlanRequest,
  type PlanWishes,
  wishesFor,
  withoutPlan,
  withPlan,
} from "@/ai/architect";
import { AssistantProblem } from "@/ai/assistant";
import { sampleAssistant } from "@/ai/sample";
import { samplePlan } from "@/ai/sample-architect";
import type { Work } from "@/culture/culture-source";
import { CURATED_CITIES } from "@/data/cities";
import { DOSSIERS } from "@/data/dossiers";
import { CURATED_WORKS } from "@/data/works";
import type { City } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import {
  countDays,
  type Day,
  daysBefore,
  daysInCities,
  INTERESTS,
  LONGEST_PLAN,
  PACES,
  type Plan,
} from "@/domain/plan";
import { LONGEST_NAME, MOST_STOPS, Trip } from "@/domain/trip";
import { aCity, aTrip, stopsAt } from "./records";

const [LONDON, PARIS, TOKYO, SEOUL, CAIRO] = ["Q84", "Q90", "Q1490", "Q8684", "Q85"] as const;
const KNOWN = [...CURATED_CITIES, aCity()];
const cityOf = (id: CityId) => KNOWN.find((city) => city.id === id);
const nameOf = (id: CityId) => cityOf(id)?.name;
const cities = (...ids: CityId[]) => ids.map((id) => cityOf(id) ?? expect.fail(`no city ${id}`));
const worksIn = (city: City): Work[] => CURATED_WORKS.get(city.id) ?? [];

const day = (title = "A day", text = "Look around."): Day => ({
  title,
  activities: [{ time: "morning", text, place: null }],
});
const daysOf = (count: number) => Array.from({ length: count }, (_, i) => day(`Day ${i}`));

const aRequest = (change: Partial<PlanRequest> = {}): PlanRequest => ({
  ...{ stops: cities(LONDON, PARIS), days: 3, pace: "steady", interests: [], mayReorder: false },
  ...{ start: null, notes: "", ...change },
});

/** A plan that spends one day after another at these stops. */
const aDraft = (...stops: number[]): PlanDraft => ({
  days: stops.map((stop, i) => ({ day: i + 1, stop, ...day(`At stop ${stop}`) })),
  ...{ title: "Two capitals", summary: "One river after the other." },
});

describe("the days of a trip", () => {
  const stops = stopsAt(LONDON, PARIS, TOKYO, LONDON).map((stop, i) => ({
    ...stop,
    days: daysOf([3, 1, 0, 2][i] ?? 0),
  }));

  it("are counted from the first stop to the last", () => {
    expect(countDays(stops)).toBe(6);
    expect(stops.map((_, i) => daysBefore(stops, i))).toEqual([0, 3, 4, 4]);
  });

  it("are named for each city, also where the trip comes back to one", () => {
    expect([...daysInCities(stops)]).toEqual([
      [LONDON, "Days 1–3, 5–6"],
      [PARIS, "Day 4"],
    ]);
    expect(daysInCities(stopsAt(LONDON, PARIS)).size).toBe(0);
  });
});

describe("a request for a plan", () => {
  it("asks for as many days as the trip has, or else for three at each stop", () => {
    const wishes = (change: Partial<Trip>) => wishesFor(aTrip(change)).days;
    expect(wishes({})).toBe(6);
    expect(wishes({ start: "2027-04-02", end: "2027-04-12" })).toBe(11);
    // Nobody can tell from these.
    expect(wishes({ start: "2027-04-02" })).toBe(6);
    expect(wishes({ start: "2027-04", end: "2027-05" })).toBe(6);
    // Never less than one for each, and never more than a plan can have.
    expect(wishes({ start: "2027-04-02", end: "2027-04-02" })).toBe(2);
    expect(wishes({ start: "2027-04-02", end: "2028-04-02" })).toBe(LONGEST_PLAN);
    expect(wishes({ stops: stopsAt(...Array.from({ length: 30 }, () => LONDON)) })).toBe(LONGEST_PLAN);
  });

  it("begins with the wishes that led to the last plan", () => {
    const stops = stopsAt(LONDON, PARIS).map((stop) => ({ ...stop, days: daysOf(2) }));
    const plan: Plan = { summary: "", pace: "full", interests: ["art"], by: "sample", madeAt: "2026-12-30T00:00:00Z" };
    expect(wishesFor(aTrip({ stops, plan, start: "2027-04-02", end: "2027-04-12" }))).toEqual({
      ...{ days: 4, pace: "full", interests: ["art"], mayReorder: false },
    });
  });

  it("tells of the cities and the notes, and leaves out a stop that nobody knows", () => {
    const wishes: PlanWishes = { days: 5, pace: "slow", interests: ["food"], mayReorder: true };
    const trip = aTrip({ stops: stopsAt(LONDON, "Q404", PARIS), start: "2027-04", notes: "By train." });
    const { request, stopIds } = askForPlan(trip, cityOf, wishes);
    expect(request).toEqual({ ...wishes, stops: cities(LONDON, PARIS), start: "2027-04", notes: "By train." });
    expect(stopIds).toEqual(["stop-0", "stop-2"]);
    expect(PlanRequest.safeParse(request).success).toBe(true);
  });

  it("needs a day for every stop", () => {
    expect(PlanRequest.safeParse(aRequest({ days: 1 })).success).toBe(false);
    expect(PlanRequest.safeParse(aRequest({ days: 2 })).success).toBe(true);
    expect(PlanRequest.safeParse(aRequest({ stops: [] })).success).toBe(false);
    expect(PlanRequest.safeParse(aRequest({ days: LONGEST_PLAN + 1 })).success).toBe(false);
  });
});

describe("a plan", () => {
  it.each([
    ["has too few days", aDraft(1, 2)],
    ["has too many days", aDraft(1, 1, 2, 2)],
    ["has a gap", { ...aDraft(1, 1, 2), days: aDraft(1, 1, 2).days.map((it, i) => ({ ...it, day: i * 2 + 1 })) }],
    ["leads to a stop that does not exist", aDraft(1, 2, 3)],
    ["leads to no stop at all", aDraft(0, 1, 2)],
    ["leaves out a stop", aDraft(1, 1, 1)],
    ["comes back to a stop", aDraft(1, 2, 1)],
    ["begins somewhere else", aDraft(2, 1, 1)],
    ["has an empty day", { ...aDraft(1, 1, 2), days: aDraft(1, 1, 2).days.map((it) => ({ ...it, activities: [] })) }],
    [
      "has a day without a title",
      { ...aDraft(1, 1, 2), days: aDraft(1, 1, 2).days.map((it) => ({ ...it, title: " " })) },
    ],
  ])("is refused when it %s", (_, draft) => {
    const check = () => checkedPlan(draft, aRequest({ days: 3 }));
    expect(check).toThrow(AssistantProblem);
    expect(check).toThrow(expect.objectContaining({ kind: "unusable" }));
  });

  it("may only change the order of the stops when it has been allowed to, and never the first one", () => {
    const stops = cities(LONDON, PARIS, TOKYO);
    const check = (draft: PlanDraft, mayReorder: boolean) => () => checkedPlan(draft, aRequest({ stops, mayReorder }));
    expect(check(aDraft(1, 3, 2), false)).toThrow("changes the order");
    expect(check(aDraft(1, 3, 2), true)).not.toThrow();
    expect(check(aDraft(3, 1, 2), true)).toThrow("does not begin at the first stop");
  });

  it("is tidied up", () => {
    const [first] = aDraft(1).days;
    if (!first) throw new Error("There is no day");
    const activities = [
      { time: "evening" as const, text: " Dinner. ", place: " " },
      { time: "morning" as const, text: "Breakfast.", place: " E. Pellicci " },
      { time: "evening" as const, text: "A walk.", place: null },
    ];
    const draft = { ...aDraft(1), days: [{ ...first, title: " East End ", activities }], title: ` ${"x".repeat(200)}` };
    const plan = checkedPlan(draft, aRequest({ stops: cities(LONDON), days: 1 }));
    expect(plan.days).toEqual([
      {
        ...{ day: 1, stop: 1, title: "East End" },
        activities: [
          { time: "morning", text: "Breakfast.", place: "E. Pellicci" },
          { time: "evening", text: "Dinner.", place: null },
          { time: "evening", text: "A walk.", place: null },
        ],
      },
    ]);
    expect(plan.title).toBe("x".repeat(LONGEST_NAME));
  });
});

describe("a trip with a plan", () => {
  const made = { by: "sample" as const, madeAt: "2026-12-30T12:00:00.000Z" };
  const planned = (trip: Trip, draft: PlanDraft, wishes: Partial<PlanWishes> = {}) => {
    const asked = askForPlan(trip, cityOf, { ...wishesFor(trip), days: draft.days.length, ...wishes });
    return withPlan(trip, { draft: checkedPlan(draft, asked.request), ...asked, made }, nameOf);
  };

  it("has the days at their stops, and says how they came about", () => {
    const trip = planned(aTrip({ stops: stopsAt(LONDON, PARIS) }), aDraft(1, 1, 2), {
      pace: "slow",
      interests: ["art"],
    });
    expect(trip.stops.map(({ days }) => days.map(({ title }) => title))).toEqual([
      ["At stop 1", "At stop 1"],
      ["At stop 2"],
    ]);
    expect(trip.plan).toEqual({ summary: "One river after the other.", pace: "slow", interests: ["art"], ...made });
    expect(Trip.parse(trip)).toEqual(trip);
  });

  it("only gets the name of the plan if nobody has given it one", () => {
    const stops = stopsAt(LONDON, PARIS);
    expect(planned(aTrip({ stops, name: "By train" }), aDraft(1, 2)).name).toBe("By train");
    expect(planned(aTrip({ stops, name: "London to Paris" }), aDraft(1, 2)).name).toBe("Two capitals");
    expect(planned(aTrip({ stops, name: "London to Paris" }), { ...aDraft(1, 2), title: "" }).name).toBe(
      "London to Paris",
    );
  });

  it("takes on the order of the plan, and is still called after its stops", () => {
    const trip = aTrip({ stops: stopsAt(LONDON, TOKYO, "Q404", PARIS), name: "London to Paris" });
    const next = planned(trip, { ...aDraft(1, 3, 2), title: "" }, { mayReorder: true });
    expect(next.stops.map(({ id }) => id)).toEqual(["stop-0", "stop-3", "stop-1", "stop-2"]);
    expect(next.stops.map(({ days }) => days.length)).toEqual([1, 1, 1, 0]);
    expect(next.name).toBe("London to Tokyo");
  });

  it("ends as many days later, if anyone knows on which day it begins", () => {
    const end = (change: Partial<Trip>) =>
      planned(aTrip({ stops: stopsAt(LONDON, PARIS), ...change }), aDraft(1, 1, 2)).end;
    expect(end({ start: "2027-12-30", end: null })).toBe("2028-01-01");
    expect(end({ start: "2027-04-02", end: "2027-04-28" })).toBe("2027-04-04");
    expect(end({ start: "2027-04", end: "2027-05" })).toBe("2027-05");
    expect(end({ start: null, end: null })).toBeNull();
    // There are no dates beyond the year 2100.
    expect(end({ start: "2100-12-31", end: null })).toBeNull();
  });

  it("can go back to being one without", () => {
    const trip = aTrip({ stops: stopsAt(LONDON, PARIS) });
    expect(withoutPlan(planned(trip, aDraft(1, 1, 2)))).toEqual(trip);
  });
});

describe("a sample plan", () => {
  const plan = (change: Partial<PlanRequest>) => {
    const request = aRequest(change);
    return checkedPlan(samplePlan(PlanRequest.parse(request), worksIn), request);
  };
  const textOf = (draft: PlanDraft) => draft.days.flatMap(({ activities }) => activities.map(({ text }) => text));

  it("keeps to every rule, whatever someone asks for", () => {
    const [kyoto, ...some] = [aCity(), ...CURATED_CITIES];
    const routes = [
      ...KNOWN.map((city) => [city]),
      ...some.map((city, i) => [city, some[(i + 5) % some.length] as City]),
      ...[cities(LONDON, LONDON), cities(LONDON, PARIS, LONDON), [kyoto, ...some], [...some, ...some]],
    ];
    for (const stops of routes)
      for (const pace of PACES)
        for (const mayReorder of [true, false])
          for (const interests of [[], [...INTERESTS], ...INTERESTS.map((interest) => [interest])])
            for (const days of new Set([stops.length, stops.length + 4, LONGEST_PLAN])) {
              const request = { ...aRequest(), stops, pace, mayReorder, interests, days };
              const draft = samplePlan(request, worksIn);
              // Nothing has to be tidied up either.
              expect(checkedPlan(draft, request)).toEqual(PlanDraft.parse(draft));
            }
  });

  it("does nothing twice", () => {
    const texts = textOf(
      plan({ stops: cities(LONDON, PARIS, LONDON), days: 14, pace: "full", interests: ["stories"] }),
    );
    expect(texts.length).toBeGreaterThan(35);
    expect(new Set(texts).size).toBe(texts.length);
  });

  it("has two things to do on a slow day, three on a steady one and four on a full one", () => {
    const counts = PACES.map((pace) =>
      plan({ stops: cities(PARIS), pace }).days.map(({ activities }) => activities.length),
    );
    expect(counts).toEqual([
      [2, 2, 2],
      [2, 3, 3],
      [2, 4, 4],
    ]);
  });

  it("begins with the arrival, and tells how far each city is from the one before", () => {
    const { days, summary } = plan({ stops: cities(LONDON, PARIS, TOKYO), days: 7 });
    expect(days.map(({ stop }) => stop)).toEqual([1, 1, 2, 2, 3, 3, 3]);
    const [arrival, , toParis, , toTokyo] = days;
    expect(arrival?.title).toBe("Arrival in London");
    expect(arrival?.activities[0]?.text).toContain(DOSSIERS.get(LONDON)?.stays.at(-1)?.name);
    expect(toParis?.title).toBe("From London to Paris");
    expect(toParis?.activities[0]?.text).toBe(
      "From London it is about 340 km, so there is time for a slow morning first.",
    );
    expect(toTokyo?.activities.map(({ time }) => time)).toEqual(["morning", "evening"]);
    expect(toTokyo?.activities[0]?.text).toMatch(/^From Paris it is about 9,7\d0 km, which takes the whole day\.$/);
    expect(summary).toMatch(/^Seven days in London, Paris and Tokyo, with three things to do on most of them\. /);
  });

  it("prefers what someone is interested in, but not to what nobody should miss", () => {
    const { days, summary } = plan({ stops: cities(TOKYO), days: 4, pace: "full", interests: ["markets", "nights"] });
    const texts = textOf({ days, summary, title: "" }).join(" ");
    expect(texts).toContain("Ameyoko");
    expect(texts).toContain("Golden Gai");
    expect(texts).toContain("Sensō-ji");
    expect(summary).toContain("an eye for markets and nightlife");
  });

  it("brings in a book and a film of the city, for those who like them", () => {
    const stories = textOf(plan({ stops: cities(SEOUL), days: 5, pace: "full", interests: ["stories"] })).join(" ");
    expect(stories).toMatch(/The first chapter of .+ by .+, in a café\./);
    expect(stories).toMatch(/.+ by .+ from \d{4}, before you sleep\./);
    expect(textOf(plan({ stops: cities(SEOUL), days: 5, pace: "full" })).join(" ")).not.toContain("before you sleep");
  });

  it("finds a shorter way, if it may, and says how much shorter", () => {
    const stops = cities(LONDON, TOKYO, PARIS, SEOUL, CAIRO);
    const asked = plan({ stops, days: 5, mayReorder: true });
    expect(asked.days.map(({ stop }) => stop)).toEqual([1, 3, 5, 4, 2]);
    expect(asked.summary).toMatch(/In the order you had, it would be [\d,]+ km more\.$/);
    expect(plan({ stops, days: 5 }).days.map(({ stop }) => stop)).toEqual([1, 2, 3, 4, 5]);
    // Whoever comes back to where they began still does.
    const round = plan({ stops: [...stops, ...cities(LONDON)], days: 6, mayReorder: true });
    expect([round.days[0]?.stop, round.days.at(-1)?.stop]).toEqual([1, 6]);
  });

  it("knows what there is to do anywhere, and does not say that it is in a city it knows nothing of", () => {
    const { days } = plan({ stops: [aCity()], days: 3 });
    expect(days.map(({ title }) => title)).toEqual([
      "Arrival in Kyoto",
      "The old centre and the museum",
      "The market and the park",
    ]);
    expect(days[0]?.activities[0]).toEqual({ time: "afternoon", text: "Arrive and settle in.", place: null });
  });

  it("names every place without its city, because the map looks for it there anyway", () => {
    for (const city of CURATED_CITIES) {
      const { days } = plan({ stops: [city], days: 5 });
      const places = days.flatMap(({ activities }) => activities.flatMap(({ place }) => place ?? []));
      expect(places.length).toBeGreaterThan(3);
      expect(places.filter((place) => place.endsWith(`, ${city.name}`))).toEqual([]);
    }
  });

  it("copes with the longest trip there is", () => {
    const stops = Array.from({ length: MOST_STOPS }, (_, i) => CURATED_CITIES[i % CURATED_CITIES.length] as City);
    const { days } = plan({ stops, days: LONGEST_PLAN, mayReorder: true });
    expect(days).toHaveLength(LONGEST_PLAN);
  });

  it("is what the app gives where there is no Claude", async () => {
    const request = aRequest({ interests: ["stories"], days: 6 });
    const call = { signal: new AbortController().signal, onProgress: () => {} };
    expect(await sampleAssistant.plan(request, call)).toEqual(samplePlan(request, worksIn));
  });
});
