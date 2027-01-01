import { isLive } from "@/ai/server";

/** Tells the app whether it can ask Claude, or has to make do with a sample. */
export const GET = async () => Response.json({ isLive: await isLive() }, { headers: { "Cache-Control": "no-store" } });

// A key can be there or not whenever the app starts, not only when it is built.
export const dynamic = "force-dynamic";
