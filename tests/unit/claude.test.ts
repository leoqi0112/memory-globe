import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/../app/api/architect/route.server";
import { GET } from "@/../app/api/assistant/route.server";
import type { PlanDraft, PlanRequest } from "@/ai/architect";
import type { StoryDraft, StoryRequest } from "@/ai/historian";
import { remoteAssistant } from "@/ai/remote";
import { CURATED_CITIES } from "@/data/cities";
import { failing, pretend, refuseWith, replyWith, streamed } from "./claude-replies";

const city = (id: string) => CURATED_CITIES.find((one) => one.id === id) ?? expect.fail(`no city ${id}`);
const NOTES = "Only trains, please. My aunt lives in Belleville.";

const TRIP: PlanRequest = {
  ...{ stops: [city("Q84"), city("Q90")], days: 3, pace: "steady", interests: ["food", "stories"], mayReorder: false },
  ...{ start: "2027-04-03", notes: NOTES },
};
const PLAN: PlanDraft = {
  days: [1, 1, 2].map((stop, i) => ({
    ...{ day: i + 1, stop, title: `Day ${i + 1}` },
    activities: [{ time: "morning", text: 'A walk past the sign that says "day": 5', place: "Borough Market" }],
  })),
  ...{ title: "Two capitals", summary: "One river after the other." },
};

const MADE: StoryRequest = {
  ...{ name: "Two capitals", start: "2024-10", end: null, notes: "" },
  stops: [
    { city: city("Q84"), start: "2024-10-04", end: "2024-10-07", rating: 4, note: "Fog on the Heath." },
    { city: city("Q90"), start: null, end: null, rating: null, note: "" },
  ],
};
const STORY: StoryDraft = {
  ...{ title: "Fog and a river", opening: "It was a short one.", closing: "That was it." },
  chapters: [{ text: "There was fog on the Heath.", stop: 1 }],
  highlights: [{ text: "Fog on the Heath.", stop: 1 }],
};

const call = (signal = new AbortController().signal) => ({ signal, onProgress: vi.fn() });
const plan = (made = call()) => remoteAssistant.plan(TRIP, made);
const problemOf = (work: Promise<unknown>) =>
  work.then(
    () => expect.fail("There should have been a problem"),
    ({ kind, explanation }) => ({ kind, explanation }),
  );

/** An empty folder, so that nobody's own sign-in to Claude takes part in the tests. */
const folder = mkdtempSync(join(tmpdir(), "memory-globe-"));
let log: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  for (const name of ["ANTHROPIC_AUTH_TOKEN", "ANTHROPIC_PROFILE", "ANTHROPIC_BASE_URL", "MEMORY_GLOBE_AI"])
    vi.stubEnv(name, undefined);
  vi.stubEnv("ANTHROPIC_CONFIG_DIR", folder);
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  log = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  rmSync(folder, { recursive: true, force: true });
});

describe("the Trip Architect, asked through the app's own server", () => {
  it("has Claude plan the trip, and hears of every day", async () => {
    const asked = pretend(() => replyWith(streamed(JSON.stringify(PLAN))));
    const made = call();
    expect(await plan(made)).toEqual(PLAN);
    expect(made.onProgress.mock.calls.flat()).toEqual([0, 1, 2, 3]);

    expect(asked).toHaveLength(1);
    const { headers, body } = asked[0] ?? expect.fail();
    expect(headers.get("anthropic-beta")).toContain("server-side-fallback-2026-07-01");
    expect(body).toMatchObject({
      ...{ model: "claude-opus-5-6", max_tokens: 18_400, stream: true, fallbacks: "default" },
      output_config: { effort: "medium", format: { type: "json_schema", schema: { required: Object.keys(PLAN) } } },
    });
    expect(Object.keys(body)).not.toContain("thinking");
    expect(body.system).toContain("You are the Trip Architect");
    const [message] = body.messages as [{ role: string; content: string }];
    expect(message.role).toBe("user");
    expect(JSON.parse(message.content)).toEqual({
      ...{ days: 3, firstDay: "Saturday, 3 April 2027", pace: "steady", mayReorder: false, notes: NOTES },
      interests: ["food and drink", "the books, films and series that are set there"],
      stops: [
        { stop: 1, city: "London, United Kingdom", coordinates: "51.51° N, 0.13° W" },
        { stop: 2, city: "Paris, France", coordinates: "48.86° N, 2.35° E" },
      ],
    });
  });

  it("takes the answer of another Claude model that has stepped in", async () => {
    pretend(() => replyWith(streamed(JSON.stringify(PLAN), { steppingIn: "claude-opus-4-8" })));
    expect(await plan()).toEqual(PLAN);
  });

  it("refuses a plan that is not what was asked for", async () => {
    pretend(() => replyWith(streamed(JSON.stringify({ ...PLAN, days: PLAN.days.slice(1) }))));
    expect(await problemOf(plan())).toEqual({ kind: "unusable", explanation: null });
  });

  it("gives up the request as soon as nobody waits for it any more", async () => {
    const asked = pretend(() => replyWith(streamed(JSON.stringify(PLAN)).slice(0, 8), "stays open"));
    const left = new AbortController();
    const made = call(left.signal);
    const work = problemOf(plan(made));
    await vi.waitFor(() => expect(made.onProgress).toHaveBeenCalledWith(1));
    expect(asked[0]?.signal?.aborted).toBe(false);
    left.abort();
    await work;
    await vi.waitFor(() => expect(asked[0]?.signal?.aborted).toBe(true));
    expect(log).not.toHaveBeenCalled();
  });

  it("gives up when it takes too long", async () => {
    const time = new AbortController();
    vi.spyOn(AbortSignal, "timeout").mockReturnValue(time.signal);
    const asked = pretend(() => replyWith(streamed("{").slice(0, 7), "stays open"));
    const work = problemOf(plan());
    await vi.waitFor(() => expect(asked).toHaveLength(1));
    time.abort();
    expect(await work).toEqual({ kind: "slow", explanation: null });
  });
});

describe("the Trip Historian, asked through the app's own server", () => {
  it("has Claude tell the story from what was recorded, and from nothing else", async () => {
    const asked = pretend(() => replyWith(streamed(JSON.stringify(STORY))));
    const made = call();
    expect(await remoteAssistant.tell(MADE, made)).toEqual(STORY);
    expect(made.onProgress.mock.calls.flat()).toEqual([0, 1]);
    const { body } = asked[0] ?? expect.fail();
    expect(body.system).toContain("You are the Trip Historian");
    const [message] = body.messages as [{ content: string }];
    expect(JSON.parse(message.content)).toEqual({
      ...{ name: "Two capitals", from: "October 2024", until: null, notes: "" },
      stops: [
        {
          ...{ stop: 1, city: "London, United Kingdom", coordinates: "51.51° N, 0.13° W" },
          ...{ from: "Friday, 4 October 2024", until: "Monday, 7 October 2024", stars: 4, note: "Fog on the Heath." },
        },
        {
          ...{ stop: 2, city: "Paris, France", coordinates: "48.86° N, 2.35° E" },
          ...{ from: null, until: null, stars: null, note: "" },
        },
      ],
    });
  });
});

describe("when Claude does not answer", () => {
  it.each([
    ["refusal", "declined"],
    ["max_tokens", "unusable"],
    ["model_context_window_exceeded", "unusable"],
    ["schema_enforcement_failed", "unusable"],
  ])("does not use what came before %s", async (stopReason, kind) => {
    pretend(() => replyWith(streamed(JSON.stringify(PLAN), { stopReason })));
    expect(await problemOf(plan())).toEqual({ kind, explanation: null });
  });

  it.each([
    [401, "authentication_error", "sign-in"],
    [403, "permission_error", "sign-in"],
    [402, "billing_error", "credit"],
    [429, "rate_limit_error", "busy"],
    [500, "api_error", "busy"],
    [503, "something_new", "busy"],
    [504, "timeout_error", "slow"],
    [529, "overloaded_error", "busy"],
  ])("knows what the answer %i %s means", async (status, type, kind) => {
    pretend(() => refuseWith(status, { type, message: `Something that quotes ${NOTES}` }));
    expect(await problemOf(plan())).toEqual({ kind, explanation: null });
  });

  it("tells a budget that is used up from too many requests", async () => {
    const details = { error_code: "enforced_spend_limit_reached" };
    pretend(() => refuseWith(429, { type: "rate_limit_error", message: "You have reached your limits", details }));
    expect(await problemOf(plan())).toEqual({ kind: "credit", explanation: null });
  });

  it("passes on what Claude's API says about a problem that the app does not know", async () => {
    const message = "In order to access this model, your organization must have data retention enabled.";
    pretend(() => refuseWith(400, { type: "invalid_request_error", message }));
    expect(await problemOf(plan())).toEqual({ kind: "unknown", explanation: message });
  });

  it("notices problems in the middle of an answer", async () => {
    const begun = streamed(JSON.stringify(PLAN)).slice(0, 9);
    pretend(() => replyWith([...begun, failing("overloaded_error")]));
    expect(await problemOf(plan())).toEqual({ kind: "busy", explanation: null });
    pretend(() => replyWith(begun, "breaks off"));
    expect(await problemOf(plan())).toEqual({ kind: "offline", explanation: null });
    pretend(() => replyWith(begun));
    expect(await problemOf(plan())).toMatchObject({ kind: expect.stringMatching(/offline|unusable/) });
  });

  it("notices that there is no connection at all", async () => {
    pretend(() => Promise.reject(new TypeError("fetch failed")));
    expect(await problemOf(plan())).toEqual({ kind: "offline", explanation: null });
  });

  it("notices that the app's own server is gone", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
    expect(await problemOf(plan())).toEqual({ kind: "stopped", explanation: null });
    vi.stubGlobal("fetch", async () => new Response('{"done":1}\n{"do'));
    expect(await problemOf(plan())).toEqual({ kind: "stopped", explanation: null });
  });

  it("lets go of an answer that it does not understand", async () => {
    const cancel = vi.fn();
    const start = (controller: ReadableStreamDefaultController) =>
      controller.enqueue(new TextEncoder().encode("Hm?\n"));
    vi.stubGlobal("fetch", async () => new Response(new ReadableStream({ start, cancel })));
    await problemOf(plan());
    await vi.waitFor(() => expect(cancel).toHaveBeenCalled());
  });

  it("writes down what happened, but nothing of what someone has written", async () => {
    vi.stubEnv("ANTHROPIC_LOG", "debug");
    const others = (["debug", "info", "log", "warn"] as const).map((name) => vi.spyOn(console, name));
    pretend(() => refuseWith(401, { type: "authentication_error", message: `Something that quotes ${NOTES}` }));
    await problemOf(plan());
    expect(log.mock.calls).toEqual([
      ["Claude did not finish (sign-in): AuthenticationError 401 authentication_error req_123"],
    ]);
    for (const other of others) expect(other).not.toHaveBeenCalled();
  });
});

describe("the app's own server", () => {
  const HEADERS = { "Content-Type": "application/json", Host: "127.0.0.1:3000", Origin: "http://127.0.0.1:3000" };
  const ask = (headers: Record<string, string>, body: unknown = TRIP) =>
    POST(new Request("http://127.0.0.1:3000/api/architect", { method: "POST", headers, body: JSON.stringify(body) }));

  it("only works for the app itself, and only on this computer", async () => {
    const asked = pretend(() => replyWith(streamed(JSON.stringify(PLAN))));
    const { Origin: _, ...withoutOrigin } = HEADERS;
    const strangers = [
      withoutOrigin,
      { ...HEADERS, Origin: "https://example.com" },
      { ...HEADERS, Origin: "null" },
      { ...HEADERS, Origin: "http://127.0.0.1:8080" },
      // A website whose name leads to this computer.
      { ...HEADERS, Host: "example.com:3000", Origin: "http://example.com:3000" },
      { ...HEADERS, Host: "127.0.0.1.example.com", Origin: "http://127.0.0.1.example.com" },
      // What a form on another website can send without asking first.
      { ...HEADERS, "Content-Type": "text/plain" },
    ];
    for (const headers of strangers) expect((await ask(headers)).status, JSON.stringify(headers)).toBe(403);
    expect(asked).toHaveLength(0);
    expect((await ask(HEADERS)).status).toBe(200);
    expect((await ask({ ...HEADERS, Host: "localhost:3000", Origin: "http://localhost:3000" })).status).toBe(200);
  });

  it("does not pass on what is no trip", async () => {
    const asked = pretend(() => replyWith(streamed(JSON.stringify(PLAN))));
    for (const body of [null, "Write me a poem", { ...TRIP, days: 1 }, { ...TRIP, stops: [] }, { ...TRIP, days: 900 }])
      expect((await ask(HEADERS, body)).status).toBe(400);
    expect(asked).toHaveLength(0);
  });

  it("reports a problem instead of a sample when there is no way to sign in", async () => {
    const asked = pretend(() => replyWith(streamed(JSON.stringify(PLAN))));
    vi.stubEnv("MEMORY_GLOBE_AI", "sample");
    expect(await problemOf(plan())).toEqual({ kind: "sign-in", explanation: null });
    vi.stubEnv("MEMORY_GLOBE_AI", undefined);
    vi.stubEnv("ANTHROPIC_API_KEY", undefined);
    expect(await problemOf(plan())).toEqual({ kind: "sign-in", explanation: null });
    expect(asked).toHaveLength(0);
  });

  it("knows whether it can ask Claude", async () => {
    const isLive = async () => (await (await GET()).json()).isLive;
    expect(await isLive()).toBe(true);
    vi.stubEnv("MEMORY_GLOBE_AI", "sample");
    expect(await isLive()).toBe(false);
    vi.stubEnv("MEMORY_GLOBE_AI", undefined);
    vi.stubEnv("ANTHROPIC_API_KEY", undefined);
    expect(await isLive()).toBe(false);
    vi.stubEnv("ANTHROPIC_AUTH_TOKEN", "test-token");
    expect(await isLive()).toBe(true);
    vi.stubEnv("ANTHROPIC_AUTH_TOKEN", undefined);
    // What signing in with the command-line tool leaves behind.
    mkdirSync(join(folder, "configs"), { recursive: true, mode: 0o700 });
    const profile = { version: "1.0", organization_id: "org", authentication: { type: "user_oauth" } };
    writeFileSync(join(folder, "configs", "default.json"), JSON.stringify(profile), { mode: 0o600 });
    expect(await isLive()).toBe(true);
    writeFileSync(join(folder, "configs", "default.json"), "{", { mode: 0o600 });
    expect(await isLive()).toBe(true);
  });
});
