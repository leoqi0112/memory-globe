import { z } from "zod";
import type { PlanDraft, PlanRequest } from "./architect";
import type { StoryDraft, StoryRequest } from "./historian";

/** Does the work of both AI workflows. The screens cannot tell who it is: Claude, or the app itself with a sample. */
export interface Assistant {
  /** The Trip Architect plans every day of a trip. */
  plan(request: PlanRequest, call: Call): Promise<PlanDraft>;
  /** The Trip Historian tells the story of one that was made. */
  tell(request: StoryRequest, call: Call): Promise<StoryDraft>;
}

export type Call = {
  /** Goes off when nobody wants the answer any more. */
  signal: AbortSignal;
  /** Hears how many days or chapters there are so far. */
  onProgress: (done: number) => void;
};

/** Why there is no plan or story. */
export const ProblemKind = z.enum([
  // Claude did not let this computer in, or its account cannot pay.
  "sign-in",
  "credit",
  // It may work in a moment.
  "busy",
  "offline",
  "slow",
  // Claude did not want to answer, or the answer was not what was asked for.
  "declined",
  "unusable",
  // The part of the app that asks Claude does not run any more.
  "stopped",
  "unknown",
]);
export type ProblemKind = z.infer<typeof ProblemKind>;

export class AssistantProblem extends Error {
  constructor(
    readonly kind: ProblemKind,
    /** For the log, so never any words of the person or of Claude. */
    detail: string = kind,
    /** What the person gets to read when the app does not know the problem, in the words of the Claude API. */
    readonly explanation: string | null = null,
  ) {
    super(detail);
    this.name = "AssistantProblem";
  }
}
