import type Anthropic from "@anthropic-ai/sdk";
import {
  AnthropicError,
  APIConnectionError,
  APIConnectionTimeoutError,
  APIError,
  APIUserAbortError,
  CredentialsError,
} from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { ErrorType } from "@anthropic-ai/sdk/resources/shared";
import type { z } from "zod";
import { checkedPlan, PlanDraft } from "./architect";
import { type Assistant, AssistantProblem, type Call, type ProblemKind } from "./assistant";
import { checkedStory, countChapters, StoryDraft } from "./historian";
import { ARCHITECT, describePlan, describeStory, HISTORIAN } from "./prompts";

const MODEL = "claude-opus-5-6";

/** Has Claude do the work. This belongs on a server, because whoever has the client could spend its owner's money. */
export function claudeAssistant(client: Anthropic): Assistant {
  return {
    async plan(request, call) {
      const task = {
        system: ARCHITECT,
        about: describePlan(request),
        form: PlanDraft,
        parts: request.days,
        key: "day",
      };
      return checkedPlan(await ask(client, task, call), request);
    },
    async tell(request, call) {
      const parts = countChapters(request);
      const task = { system: HISTORIAN, about: describeStory(request), form: StoryDraft, parts, key: "stop" };
      return checkedStory(await ask(client, task, call), request);
    },
  };
}

type Task<Draft> = {
  system: string;
  about: string;
  form: z.ZodType<Draft>;
  /** The days or chapters that are to come, each of which has this key once. */
  parts: number;
  key: string;
};

async function ask<Draft>(client: Anthropic, task: Task<Draft>, { signal, onProgress }: Call): Promise<Draft> {
  const { type, schema } = betaZodOutputFormat(task.form);
  const stream = client.beta.messages.stream(
    {
      model: MODEL,
      // Claude also thinks within this limit, before the first word.
      max_tokens: 16_000 + 800 * task.parts,
      // If the safety checks stop a request by mistake, another Claude model gets to answer it.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type, schema } },
      system: task.system,
      messages: [{ role: "user", content: task.about }],
    },
    { signal },
  );
  let done = 0;
  stream.on("text", (_, soFar) => {
    // Inside a text every quotation mark has a backslash before it, so this finds the keys alone.
    const now = Math.min(soFar.split(`"${task.key}":`).length - 1, task.parts);
    if (now > done) onProgress(now);
    done = now;
  });
  const { content, stop_reason: reason } = await stream.finalMessage().catch((error: unknown) => {
    throw problemFrom(error);
  });
  const problem = (kind: ProblemKind, detail: string) => new AssistantProblem(kind, `${detail}, ${stream.request_id}`);
  if (reason === "refusal") throw problem("declined", "Claude declined");
  // After anything else than this, the answer can be half finished.
  if (reason !== "end_turn") throw problem("unusable", `Claude stopped with ${reason}`);
  const draft = task.form.safeParse(parsed(content.findLast((block) => block.type === "text")?.text));
  if (!draft.success) throw problem("unusable", "Claude's answer does not have the right form");
  return draft.data;
}

function parsed(text = ""): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const KINDS: Partial<Record<ErrorType, ProblemKind>> = {
  authentication_error: "sign-in",
  permission_error: "sign-in",
  billing_error: "credit",
  rate_limit_error: "busy",
  overloaded_error: "busy",
  api_error: "busy",
  timeout_error: "slow",
};
/** These come as a rate limit, but they do not pass by themselves. */
const SPENT = ["enforced_spend_limit_reached", "contract_spend_limit_reached"];

function kindOf(error: unknown): ProblemKind {
  if (error instanceof CredentialsError) return "sign-in";
  // When it is cancelled for any other reason than the time, nobody is there any more to hear of it.
  if (error instanceof APIUserAbortError || error instanceof APIConnectionTimeoutError) return "slow";
  if (error instanceof APIConnectionError) return "offline";
  if (error instanceof APIError) {
    if (error.errorCode && SPENT.includes(error.errorCode)) return "credit";
    return (error.type && KINDS[error.type]) ?? (error.status >= 500 ? "busy" : "unknown");
  }
  // This is what a connection becomes that breaks off in the middle of an answer.
  return error instanceof AnthropicError ? "offline" : "unknown";
}

/** The log gets neither the message nor the body, since both could quote what someone has written. */
function problemFrom(error: unknown): AssistantProblem {
  const kind = kindOf(error);
  if (!(error instanceof APIError)) return new AssistantProblem(kind, error instanceof Error ? error.name : undefined);
  const detail = [error.name, error.status, error.type, error.errorCode, error.requestID].filter(Boolean).join(" ");
  return new AssistantProblem(kind, detail, kind === "unknown" ? error.apiMessage : null);
}
