import { z } from "zod";
import { PlanDraft } from "./architect";
import { type Assistant, AssistantProblem, type Call, ProblemKind } from "./assistant";
import { StoryDraft } from "./historian";

/** What the app's own server answers with: one of these after another, each on a line of its own. */
export const Line = z.union([
  z.object({ done: z.int() }),
  z.object({ draft: z.unknown() }).required(),
  z.object({ problem: ProblemKind, explanation: z.string().nullable() }),
]);
export type Line = z.infer<typeof Line>;

/** Asks the app's own server, which asks Claude. Nothing that Claude could be asked with ever gets into the browser. */
export const remoteAssistant: Assistant = {
  plan: (request, call) => ask("/api/architect", request, PlanDraft, call),
  tell: (request, call) => ask("/api/historian", request, StoryDraft, call),
};

async function ask<Draft>(url: string, request: unknown, form: z.ZodType<Draft>, call: Call): Promise<Draft> {
  for await (const line of linesFrom(url, request, call.signal)) {
    if ("done" in line) call.onProgress(line.done);
    else if ("problem" in line) throw new AssistantProblem(line.problem, line.problem, line.explanation);
    else return form.parse(line.draft);
  }
  throw new AssistantProblem("stopped", "The answer broke off");
}

async function* linesFrom(url: string, request: unknown, signal: AbortSignal): AsyncGenerator<Line> {
  const headers = { "Content-Type": "application/json" };
  const stopped = () => {
    throw new AssistantProblem("stopped", "The server does not answer");
  };
  const response = await fetch(url, { method: "POST", headers, body: JSON.stringify(request), signal }).catch(stopped);
  if (!response.ok || !response.body) throw new AssistantProblem("unknown", `The server answered ${response.status}`);
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  try {
    let rest = "";
    while (true) {
      const { value, done } = await reader.read().catch(stopped);
      if (done) return;
      const lines = (rest + value).split("\n");
      rest = lines.pop() ?? "";
      for (const line of lines) yield Line.parse(JSON.parse(line));
    }
  } finally {
    // Whoever stops reading early does not want Claude to go on either.
    reader.cancel().catch(() => {});
  }
}
