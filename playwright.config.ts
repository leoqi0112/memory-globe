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
  // Uses the Chrome that is already installed instead of downloading another browser.
  use: { baseURL, channel: "chrome", timezoneId: "America/Los_Angeles" },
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
