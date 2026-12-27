import path from "node:path";
import { defineConfig } from "vitest/config";

// Dates are where a travel journal goes wrong, so every test runs in a time zone that is behind UTC.
process.env.TZ = "America/Los_Angeles";

export default defineConfig({
  resolve: { alias: { "@": path.join(import.meta.dirname, "src") } },
  test: { dir: "tests/unit", allowOnly: false },
});
