import "fake-indexeddb/auto";
import { deleteDB } from "idb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlanDraft, PlanRequest } from "@/ai/architect";
import type { Assistant, Call } from "@/ai/assistant";
import { CURATED_CITIES } from "@/data/cities";
import { buildIndex } from "@/domain/atlas";
import { withoutSamples } from "@/domain/changes";
import { countDays } from "@/domain/plan";
import { LONGEST_NOTES, newStop, type Trip } from "@/domain/trip";
import type { Step } from "@/features/assistants/jobs";
import { aTrip, aVisit } from "./records";

let useAtlas: typeof import("@/features/atlas/atlas-store").useAtlas;
let useJobs: typeof import("@/features/assistants/jobs").useJobs;
let AssistantProblem: typeof import("@/ai/assistant").AssistantProblem;
const server = vi.fn<(url: string) => Promise<Response>>();
/** Takes Claude's place, and answers when the test says so. */
const claude = { plan: vi.fn<Assistant["plan"]>(), tell: vi.fn<Assistant["tell"]>() };

const atlas = () => useAtlas.getState().atlas;
const jobs = () => useJobs.getState();
const names = new Map(CURATED_CITIES.map(({ id, name }) => [id, name]));
const nameOf = (id: Trip["stops"][number]["cityId"]) => names.get(id);
const tripCalled = (name: string) =>
  atlas().trips.find((trip) => trip.name === name) ?? expect.fail(`no trip called ${name}`);
const pacific = () => tripCalled("Across the Pacific");
const start = (trip: Trip) => jobs().start(trip, buildIndex(CURATED_CITIES, atlas()), nameOf);
const stepOf = ({ id }: Trip) => jobs().jobs[id]?.step;
/** The trip with what the assistant has made, the way it is shown before anyone keeps it. */
const shown = (trip: Trip) => (stepOf(trip) as Extract<Step, { at: "done" }>).finish(trip);

async function ask(trip: Trip) {
  jobs().begin(trip);
  await vi.waitFor(() => expect(jobs().author).not.toBeNull());
}

/** One day for each stop. */
const planFor = ({ stops }: PlanRequest): PlanDraft => ({
  days: stops.map(({ name }, i) => ({
    ...{ day: i + 1, stop: i + 1, title: `All of ${name}` },
    activities: [{ time: "morning", text: "A long walk", place: null }],
  })),
  ...{ title: "", summary: "One day each." },
});

beforeEach(async () => {
  vi.stubEnv("HAS_SERVER", "yes");
  vi.stubGlobal("navigator", {});
  vi.stubGlobal("fetch", server);
  server.mockImplementation(async () => Response.json({ isLive: true }));
  claude.plan.mockImplementation(async (request) => planFor(request));
  vi.resetModules();
  vi.doMock("@/ai/remote", () => ({ remoteAssistant: claude }));
  ({ useAtlas } = await import("@/features/atlas/atlas-store"));
  ({ useJobs } = await import("@/features/assistants/jobs"));
  ({ AssistantProblem } = await import("@/ai/assistant"));
  await useAtlas.getState().open();
});

afterEach(async () => {
  vi.doUnmock("@/ai/remote");
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  await deleteDB("memory-globe");
});

describe("who does the work", () => {
  it("is Claude or a sample, as the app's own server says, and that is asked every time", async () => {
    await ask(pacific());
    expect(jobs().author).toBe("claude");
    server.mockImplementation(async () => Response.json({ isLive: false }));
    jobs().begin(pacific());
    await vi.waitFor(() => expect(jobs().author).toBe("sample"));
    expect(server.mock.calls).toEqual([["/api/assistant"], ["/api/assistant"]]);
  });

  it("is never a sample just because the server does not answer", async () => {
    server.mockRejectedValue(new TypeError("Failed to fetch"));
    await ask(pacific());
    expect(jobs().author).toBe("claude");
  });

  it("is always a sample where there is no server, and nobody is asked", async () => {
    vi.stubEnv("HAS_SERVER", "no");
    await ask(pacific());
    expect(jobs().author).toBe("sample");
    expect(server).not.toHaveBeenCalled();
  });

  it("has to be known before anything begins", async () => {
    server.mockReturnValue(new Promise(() => {}));
    jobs().begin(pacific());
    await start(pacific());
    expect(stepOf(pacific())).toEqual({ at: "asking" });
    expect(claude.plan).not.toHaveBeenCalled();
  });
});

describe("a plan", () => {
  it("is what someone has wished for, and becomes part of the trip only when they keep it", async () => {
    await ask(pacific());
    expect(jobs().jobs[pacific().id]).toMatchObject({ kind: "plan", wishes: { days: 12, pace: "steady" } });
    jobs().wish(pacific().id, { days: 4, pace: "full", interests: ["art"], mayReorder: false });
    const before = pacific();
    await start(before);
    expect(claude.plan.mock.lastCall?.[0]).toMatchObject({ days: 4, pace: "full", interests: ["art"] });
    expect(shown(before)).toMatchObject({ plan: { by: "claude", summary: "One day each.", pace: "full" } });
    expect(countDays(shown(before).stops)).toBe(4);
    expect(pacific()).toBe(before);

    jobs().keep(before);
    expect(pacific().stops.map(({ days }) => days[0]?.title)).toEqual([
      ...["All of Seoul", "All of Tokyo", "All of Mexico City", "All of Buenos Aires"],
    ]);
    expect(pacific().origin).toBe("user");
    expect(jobs().jobs[before.id]).toBeUndefined();
  });

  it("can be thrown away, or begun again with the same wishes", async () => {
    await ask(pacific());
    const wishes = { days: 5, pace: "slow", interests: [], mayReorder: true } as const;
    jobs().wish(pacific().id, { ...wishes, interests: [] });
    const before = pacific();
    await start(before);
    jobs().reconsider(before.id);
    expect(jobs().jobs[before.id]).toEqual({ kind: "plan", wishes, step: { at: "asking" } });
    await start(before);
    jobs().drop(before.id);
    // Nothing is left to keep.
    jobs().keep(before);
    expect(pacific()).toBe(before);
  });

  it("goes into the trip as it is by then", async () => {
    await ask(pacific());
    await start(pacific());
    const { saveTrip } = useAtlas.getState();
    saveTrip({ ...pacific(), notes: "Written in another tab", stops: [...pacific().stops, newStop("Q3130")] });
    jobs().keep(pacific());
    expect(pacific().notes).toBe("Written in another tab");
    expect(pacific().stops.map(({ days }) => days.length)).toEqual([1, 1, 1, 1, 0]);
  });

  it("is a sample that says so where nobody can ask Claude", async () => {
    server.mockImplementation(async () => Response.json({ isLive: false }));
    await ask(pacific());
    await start(pacific());
    expect(shown(pacific()).plan).toMatchObject({ by: "sample" });
    expect(countDays(shown(pacific()).stops)).toBe(12);
    expect(claude.plan).not.toHaveBeenCalled();
  });
});

describe("a story", () => {
  it("is told of a trip that was made, and kept with it", async () => {
    const trip = tripCalled("London to Cairo");
    await ask(trip);
    expect(jobs().jobs[trip.id]).toEqual({ kind: "story", step: { at: "asking" } });
    claude.tell.mockResolvedValue({
      ...{ title: "Down to the Nile", opening: "It began in fog.", closing: "", highlights: [] },
      chapters: [{ text: "The South Bank.", stop: 1 }],
    });
    await start(trip);
    expect(claude.tell.mock.lastCall?.[0]).toMatchObject({ name: "London to Cairo", stops: { length: 4 } });
    jobs().keep(trip);
    expect(tripCalled("London to Cairo").story).toMatchObject({
      ...{ title: "Down to the Nile", by: "claude", chapters: [{ city: "London", text: "The South Bank." }] },
    });
  });

  it("can be told from the longest notes there are", async () => {
    server.mockImplementation(async () => Response.json({ isLive: false }));
    const trip = { ...tripCalled("London to Cairo"), notes: "We walked on. ".repeat(2000).slice(0, LONGEST_NOTES) };
    useAtlas.getState().saveTrip(trip);
    await ask(trip);
    await start(trip);
    expect(shown(trip).story?.opening).toContain(trip.notes.slice(0, -20).trim());
    jobs().keep(trip);
    expect(tripCalled("London to Cairo").story).toMatchObject({ by: "sample" });
  });
});

describe("while an assistant is at work", () => {
  /** Claude thinks until the test lets it answer. */
  function thinking() {
    let call: Call | undefined;
    let answer: () => void = () => {};
    claude.plan.mockImplementation((request, given) => {
      call = given;
      return new Promise((resolve, reject) => {
        answer = () => resolve(planFor(request));
        given.signal.addEventListener("abort", () => reject(given.signal.reason));
      });
    });
    return { call: () => call ?? expect.fail("Claude has not been asked"), answer: () => answer() };
  }

  it("tells how far it is", async () => {
    const { call, answer } = thinking();
    await ask(pacific());
    const work = start(pacific());
    await vi.waitFor(() => call());
    expect(stepOf(pacific())).toMatchObject({ at: "working", done: 0, of: 12 });
    call().onProgress(5);
    expect(stepOf(pacific())).toMatchObject({ at: "working", done: 5, of: 12 });
    // Pressing the button twice does not cost twice as much.
    await start(pacific());
    expect(claude.plan).toHaveBeenCalledOnce();
    answer();
    await work;
    expect(stepOf(pacific())).toMatchObject({ at: "done" });
  });

  it("can be stopped, which brings back the wishes and not the answer", async () => {
    const { call } = thinking();
    await ask(pacific());
    const work = start(pacific());
    await vi.waitFor(() => call());
    const step = stepOf(pacific()) as Extract<Step, { at: "working" }>;
    step.stop();
    expect(call().signal.aborted).toBe(true);
    call().onProgress(7);
    await work;
    expect(stepOf(pacific())).toEqual({ at: "asking" });
    expect(jobs().ended).toBeNull();
  });

  it("goes on when someone turns to something else, who then hears of it", async () => {
    const { call, answer } = thinking();
    useAtlas.getState().selectTrip(pacific().id);
    await ask(pacific());
    const work = start(pacific());
    await vi.waitFor(() => call());
    useAtlas.getState().deselect();
    expect(call().signal.aborted).toBe(false);
    answer();
    await work;
    expect(jobs().ended).toBe(pacific().id);
    jobs().hush();
    expect(jobs().ended).toBeNull();
    expect(stepOf(pacific())).toMatchObject({ at: "done" });
  });

  it("stops when its trip goes", async () => {
    const { call } = thinking();
    await ask(pacific());
    const { id } = pacific();
    const work = start(pacific());
    await vi.waitFor(() => call());
    useAtlas.getState().change(withoutSamples(atlas()));
    expect(call().signal.aborted).toBe(true);
    await work;
    expect(jobs().jobs[id]).toBeUndefined();
  });
});

it("forgets a question that someone has turned away from, but not when they choose the same trip again", async () => {
  const { selectTrip, deselect } = useAtlas.getState();
  selectTrip(pacific().id);
  await ask(pacific());
  selectTrip(pacific().id);
  expect(stepOf(pacific())).toEqual({ at: "asking" });
  deselect();
  expect(stepOf(pacific())).toBeUndefined();
});

describe("when something goes wrong", () => {
  it("says what, and can try it again with the same wishes", async () => {
    await ask(pacific());
    claude.plan.mockRejectedValueOnce(new AssistantProblem("busy"));
    await start(pacific());
    expect(stepOf(pacific())).toEqual({ at: "failed", problem: "busy", explanation: null });
    expect(jobs().ended).toBe(pacific().id);
    await start(pacific());
    expect(stepOf(pacific())).toMatchObject({ at: "done" });
  });

  it("passes on what Claude's API says about a problem that the app does not know", async () => {
    await ask(pacific());
    claude.plan.mockRejectedValueOnce(new AssistantProblem("unknown", "400", "Something about retention"));
    await start(pacific());
    expect(stepOf(pacific())).toMatchObject({ problem: "unknown", explanation: "Something about retention" });
  });

  it("also survives a mistake of its own, which it reports to the console", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await ask(pacific());
    claude.plan.mockRejectedValueOnce(new TypeError("Loading chunk 7 failed"));
    await start(pacific());
    expect(stepOf(pacific())).toEqual({ at: "failed", problem: "unknown", explanation: null });
    expect(warn).toHaveBeenCalledOnce();
  });

  it("says so as well when a story cannot be kept, before anyone gets to see it", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const trip = tripCalled("London to Cairo");
    await ask(trip);
    claude.tell.mockResolvedValueOnce({ title: " ", opening: "Fog.", chapters: [], closing: "", highlights: [] });
    await start(trip);
    expect(stepOf(trip)).toEqual({ at: "failed", problem: "unknown", explanation: null });
    expect(warn).toHaveBeenCalledOnce();
  });
});

it("leaves out the stops in cities that nobody knows, without mixing up the others", async () => {
  const trip = aTrip({ stops: [newStop("Q1"), newStop("Q84"), newStop("Q90")] });
  useAtlas.getState().saveTrip(trip);
  useAtlas.getState().saveVisit(CURATED_CITIES[0] ?? expect.fail("no city"), aVisit());
  await ask(trip);
  await start(trip);
  expect(claude.plan.mock.lastCall?.[0].stops.map(({ name }) => name)).toEqual(["London", "Paris"]);
  expect(shown(trip).stops.map(({ days }) => days[0]?.title)).toEqual([undefined, "All of London", "All of Paris"]);
});
