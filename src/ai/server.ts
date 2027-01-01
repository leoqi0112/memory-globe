import Anthropic from "@anthropic-ai/sdk";
import { loadConfig } from "@anthropic-ai/sdk/lib/credentials";
import type { z } from "zod";
import { type Assistant, AssistantProblem, type Call } from "./assistant";
import { claudeAssistant } from "./claude";
import type { Line } from "./remote";

/** Whether the app can ask Claude here. Finding out costs nothing, so a key that has expired only shows later. */
export async function isLive(): Promise<boolean> {
  if (process.env.MEMORY_GLOBE_AI === "sample") return false;
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) return true;
  // The sign-in of the command-line tool "ant". If it cannot be read, an error helps more than a sample would.
  return loadConfig().then(
    (config) => config !== null,
    () => true,
  );
}

/** The longest that anyone waits for an answer, and how often the server says that it is still there. */
const [LIMIT, SIGN_OF_LIFE] = [10 * 60_000, 10_000];

/** Has Claude do one piece of work for the app in the browser, which reads the answer line by line. */
export async function answer<Asked, Draft>(
  request: Request,
  form: z.ZodType<Asked>,
  work: (claude: Assistant, asked: Asked, call: Call) => Promise<Draft>,
): Promise<Response> {
  if (!isFromApp(request)) return new Response(null, { status: 403 });
  const asked = form.safeParse(await request.json().catch(() => null));
  if (!asked.success) return new Response(null, { status: 400 });

  const left = new AbortController();
  const signal = AbortSignal.any([left.signal, AbortSignal.timeout(LIMIT)]);
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const say = (line: Line) => {
        if (!left.signal.aborted) controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
      };
      let done = 0;
      const onProgress = (now: number) => {
        done = now;
        say({ done });
      };
      onProgress(0);
      const timer = setInterval(() => say({ done }), SIGN_OF_LIFE);
      try {
        if (!(await isLive())) throw new AssistantProblem("sign-in", "There is no way to sign in to Claude");
        // Whatever ANTHROPIC_LOG says, nothing that someone has written gets into the log.
        const client = new Anthropic({ logLevel: "error", openTelemetry: false });
        say({ draft: await work(claudeAssistant(client), asked.data, { signal, onProgress }) });
      } catch (error) {
        if (!left.signal.aborted) say(problemIn(error));
      }
      clearInterval(timer);
      if (!left.signal.aborted) controller.close();
    },
    // The person has cancelled it or closed the page, so Claude need not go on either.
    cancel: () => left.abort(),
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}

function problemIn(error: unknown): Line {
  const { kind, message, explanation } =
    error instanceof AssistantProblem
      ? error
      : new AssistantProblem("unknown", error instanceof Error ? error.name : undefined);
  console.error(`Claude did not finish (${kind}): ${message}`);
  return { problem: kind, explanation };
}

/**
 * Only the app itself may ask, and only on this computer. Otherwise any website that is open in the same browser could
 * spend the money of whoever pays for Claude.
 */
function isFromApp({ headers }: Request): boolean {
  const host = headers.get("host") ?? "";
  return (
    /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host) &&
    headers.get("origin") === `http://${host}` &&
    headers.get("content-type") === "application/json"
  );
}
