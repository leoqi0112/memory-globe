import { create } from "zustand";
import { askForPlan, type PlanWishes, wishesFor, withPlan } from "@/ai/architect";
import { type Assistant, AssistantProblem, type Call, type ProblemKind } from "@/ai/assistant";
import { askForStory, countChapters, storyFrom } from "@/ai/historian";
import type { CityEntry } from "@/domain/atlas";
import type { TripId } from "@/domain/ids";
import type { Author } from "@/domain/plan";
import type { NameOf, Trip } from "@/domain/trip";
import { useAtlas } from "../atlas/atlas-store";

export type Step =
  /** Someone says what they would like, or reads what the story will be made from. */
  | { at: "asking" }
  | { at: "working"; done: number; of: number; stop: () => void }
  | { at: "failed"; problem: ProblemKind; explanation: string | null }
  /** Someone looks at the result. It becomes part of the trip only when they keep it. */
  | { at: "done"; finish: (trip: Trip) => Trip };

/** What an assistant does for a trip: the Trip Architect plans its days, or the Trip Historian writes its story. */
export type Job = { kind: "plan"; wishes: PlanWishes; step: Step } | { kind: "story"; step: Step };

type Jobs = {
  /** Who does the work. Null for as long as nobody knows whether Claude can be asked here. */
  author: Author | null;
  /** There can be one for each trip, and it goes on while someone looks at something else. */
  jobs: Partial<Record<TripId, Job>>;
  /** The trip whose job has come to an end last, until someone knows. */
  ended: TripId | null;
  begin: (trip: Trip) => void;
  wish: (id: TripId, wishes: PlanWishes) => void;
  start: (trip: Trip, entries: CityEntry[], nameOf: NameOf) => Promise<void>;
  /** Goes back to the wishes. */
  reconsider: (id: TripId) => void;
  keep: (trip: Trip) => void;
  /** Ends the job, however far it is. */
  drop: (id: TripId) => void;
  /** Someone knows now that the last job has come to an end. */
  hush: () => void;
};

export const useJobs = create<Jobs>()((set, get) => {
  const put = (id: TripId, job: Job | undefined) => set(({ jobs }) => ({ jobs: { ...jobs, [id]: job } }));

  return {
    author: null,
    jobs: {},
    ended: null,
    begin: (trip) => {
      const step: Step = { at: "asking" };
      put(
        trip.id,
        trip.status === "planned" ? { kind: "plan", wishes: wishesFor(trip), step } : { kind: "story", step },
      );
      // Every time, because someone may have signed in to Claude meanwhile.
      void findAuthor().then((author) => set({ author }));
    },
    wish: (id, wishes) => {
      const job = get().jobs[id];
      if (job?.kind === "plan") put(id, { ...job, wishes });
    },
    start: async (trip, entries, nameOf) => {
      const { author: by, jobs } = get();
      const job = jobs[trip.id];
      if (!by || !job || job.step.at === "working") return;
      const left = new AbortController();
      const moveTo = (step: Step) => !left.signal.aborted && put(trip.id, { ...job, step });
      const endWith = (step: Step) => {
        moveTo(step);
        if (!left.signal.aborted) set({ ended: trip.id });
      };
      const stop = () => {
        moveTo({ at: "asking" });
        left.abort();
      };
      const callFor = (of: number): Call => {
        const onProgress = (done: number) => moveTo({ at: "working", done, of, stop });
        onProgress(0);
        return { signal: left.signal, onProgress };
      };
      const made = () => ({ by, madeAt: new Date().toISOString() });
      try {
        if (job.kind === "plan") {
          const cityOf = (id: string) => entries.find(({ city }) => city.id === id)?.city;
          const { request, stopIds } = askForPlan(trip, cityOf, job.wishes);
          const call = callFor(request.days);
          const draft = await (await assistantBy(by)).plan(request, call);
          const planned = { draft, request, stopIds, made: made() };
          endWith({ at: "done", finish: (now) => withPlan(now, planned, nameOf) });
        } else {
          const request = askForStory(trip, entries);
          const call = callFor(countChapters(request));
          const draft = await (await assistantBy(by)).tell(request, call);
          const story = storyFrom({ draft, request, made: made() });
          endWith({ at: "done", finish: (now) => ({ ...now, story }) });
        }
      } catch (error) {
        const isKnown = error instanceof AssistantProblem;
        if (!isKnown && !left.signal.aborted) console.warn("An assistant could not finish:", error);
        const { kind, explanation } = isKnown ? error : new AssistantProblem("unknown");
        endWith({ at: "failed", problem: kind, explanation });
      }
    },
    reconsider: (id) => {
      const job = get().jobs[id];
      if (job) put(id, { ...job, step: { at: "asking" } });
    },
    keep: (trip) => {
      const step = get().jobs[trip.id]?.step;
      if (step?.at !== "done") return;
      useAtlas.getState().saveTrip(step.finish(trip));
      put(trip.id, undefined);
    },
    drop: (id) => {
      const step = get().jobs[id]?.step;
      if (step?.at === "working") step.stop();
      put(id, undefined);
    },
    hush: () => set({ ended: null }),
  };
});

useAtlas.subscribe(({ atlas: { trips }, selection }, before) => {
  const { jobs, drop } = useJobs.getState();
  // Whoever turns away from the questions of an assistant does not find them there when they come back.
  const left = before.selection?.trip?.id;
  if (left && left !== selection?.trip?.id && jobs[left]?.step.at === "asking") drop(left);
  // A trip can go while an assistant is at work on it, such as with all samples. Nobody should have to pay for the rest.
  if (trips === before.atlas.trips) return;
  for (const id of Object.keys(jobs) as TripId[]) if (jobs[id] && !trips.some((trip) => trip.id === id)) drop(id);
});

/**
 * Only the app's own server knows whether there is a way to ask Claude, and the published site has none. If it does not
 * answer, that is no reason to make do with a sample: whoever asks for a plan then hears what is wrong.
 */
async function findAuthor(): Promise<Author> {
  if (process.env.HAS_SERVER !== "yes") return "sample";
  const answer = await fetch("/api/assistant")
    .then((response) => response.json())
    .catch(() => null);
  return answer?.isLive === false ? "sample" : "claude";
}

/** Each of them arrives only when it is needed, because most visits do without. */
const assistantBy = async (author: Author): Promise<Assistant> =>
  author === "claude" ? (await import("@/ai/remote")).remoteAssistant : (await import("@/ai/sample")).sampleAssistant;
