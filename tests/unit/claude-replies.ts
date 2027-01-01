import { vi } from "vitest";
import * as architect from "@/../app/api/architect/route.server";
import * as assistant from "@/../app/api/assistant/route.server";
import * as historian from "@/../app/api/historian/route.server";

const ROUTES: Record<string, (request: Request) => Promise<Response>> = {
  "/api/architect": architect.POST,
  "/api/historian": historian.POST,
  "/api/assistant": assistant.GET,
};

const sse = (type: string, data: object = {}) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;

const START = sse("message_start", {
  message: {
    ...{ id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6", content: [] },
    ...{ stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } },
  },
});

type Shape = { stopReason?: string; steppingIn?: string };

/** An answer the way Claude streams it: some thinking that nobody gets to see, then the text in small pieces. */
export function streamed(text: string, { stopReason = "end_turn", steppingIn }: Shape = {}): string[] {
  const blocks: [content: object, deltas: object[]][] = [
    [{ type: "thinking", thinking: "", signature: "" }, [{ type: "signature_delta", signature: "c2lnbmVk" }]],
    [{ type: "text", text: "" }, (text.match(/.{1,40}/gs) ?? []).map((piece) => ({ type: "text_delta", text: piece }))],
  ];
  // What comes first when the safety checks have stopped the model that was asked, and another one answers.
  const [from, to] = [{ model: "claude-opus-5-6" }, { model: steppingIn }];
  if (steppingIn) blocks.unshift([{ type: "fallback", from, to, trigger: { type: "refusal", category: null } }, []]);
  return [
    START,
    ...blocks.flatMap(([content, deltas], index) => [
      sse("content_block_start", { index, content_block: content }),
      ...deltas.map((delta) => sse("content_block_delta", { index, delta })),
      sse("content_block_stop", { index }),
      sse("ping"),
    ]),
    sse("message_delta", { delta: { stop_reason: stopReason, stop_sequence: null }, usage: { output_tokens: 50 } }),
    sse("message_stop"),
  ];
}

export const failing = (type: string) => sse("error", { error: { type, message: "Something that quotes the notes" } });

const HEADERS = { "Content-Type": "text/event-stream", "request-id": "req_123" };

export function replyWith(events: string[], end: "closes" | "breaks off" | "stays open" = "closes"): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      for (const event of events) {
        controller.enqueue(encoder.encode(event));
        await new Promise((resolve) => setTimeout(resolve));
      }
      if (end === "closes") controller.close();
      if (end === "breaks off") controller.error(new TypeError("terminated"));
    },
  });
  return new Response(body, { headers: HEADERS });
}

/** What the API says instead of an answer. The last header keeps the client from trying it again. */
export const refuseWith = (status: number, error: { type: string; message: string; details?: object }) =>
  Response.json(
    { type: "error", error, request_id: "req_123" },
    { status, headers: { "request-id": "req_123", "x-should-retry": "false" } },
  );

export type Asked = { url: string; headers: Headers; body: Record<string, unknown>; signal: AbortSignal | null };

/** Puts Claude's API and the app's own server in the place of the network, and keeps what Claude is asked. */
export function pretend(claude: (asked: Asked) => Response | Promise<Response>, origin = "http://127.0.0.1:3000") {
  const asked: Asked[] = [];
  vi.stubGlobal("fetch", async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = String(input instanceof Request ? input.url : input);
    const route = ROUTES[url];
    if (route) {
      const { signal, ...rest } = init;
      const headers = { ...Object.fromEntries(new Headers(init.headers)), host: new URL(origin).host, origin };
      const { status, body } = await route(new Request(`${origin}${url}`, { ...rest, headers }));
      // The server does not see the browser's signal. All it notices is that nobody reads its answer any more.
      const connection = new TransformStream<Uint8Array, Uint8Array>();
      body?.pipeTo(connection.writable, { signal: signal ?? undefined }).catch(() => {});
      return new Response(body && connection.readable, { status });
    }
    if (!url.startsWith("https://api.anthropic.com/")) throw new Error(`An unexpected request to ${url}`);
    const { headers, body, signal } = init;
    const call = { url, headers: new Headers(headers), body: JSON.parse(String(body)), signal: signal ?? null };
    asked.push(call);
    return claude(call);
  });
  return asked;
}
