import { defineConfig, devices } from "@playwright/test";

/**
 * By default this builds the app and tests the result. Set BASE_URL to test one that is already running, ending with a
 * slash: the development server, which reports some problems that a production build does not, or the published site.
 */
const running = process.env.BASE_URL;
const baseURL = running ?? "http://127.0.0.1:3100/";

export default defineConfig({
  testDir: "tests/browser",
  fullyParallel: true,
  forbidOnly: true,
  // GitHub's computers have no graphics card, so everything about the globe takes longer there.
  timeout: process.env.CI ? 120_000 : 30_000,
  expect: { timeout: process.env.CI ? 20_000 : 5_000 },
  use: {
    baseURL,
    // Uses the Chrome that is already installed instead of downloading another browser.
    channel: "chrome",
    timezoneId: "America/Los_Angeles",
    // The globe then stands still and jumps instead of flying. The tests about movement switch it back on.
    reducedMotion: "reduce",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } } },
  ],
  webServer: running
    ? undefined
    : {
        command: "npm run build && NEXT_TELEMETRY_DISABLED=1 npx next start --hostname 127.0.0.1 --port 3100",
        url: baseURL,
      },
});
