import { readFile } from "node:fs/promises";
import { createServer, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import {
  test as base,
  choose,
  expect,
  hasServer,
  openTrip,
  openView,
  plate,
  rowOf,
  stopClock,
  stored,
  tooWide,
  withDatabase,
} from "./fixtures";
import { look } from "./look";
import { middleOfFreeSpace, openAtlas } from "./on-globe";

type Question = { path: string; request: Record<string, unknown>; answer: ServerResponse; isLeft: boolean };

/** Stands in for the app's own server, which would ask Claude. The app gets each line as soon as the test says it. */
type Claude = { asked: Question[]; say: (line: unknown) => void; hangUp: () => void };

const test = base.extend<{ claude: Claude }>({
  claude: async ({ page }, use) => {
    const asked: Question[] = [];
    const server = createServer(async (request, answer) => {
      let text = "";
      for await (const part of request) text += part;
      const question = { path: request.url ?? "", request: JSON.parse(text), answer, isLeft: false };
      answer.on("close", () => {
        question.isLeft = !answer.writableEnded;
      });
      answer.writeHead(200, { "Content-Type": "application/x-ndjson" });
      answer.flushHeaders();
      asked.push(question);
    });
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", resolve);
    });
    const { port } = server.address() as AddressInfo;
    await page.route("**/api/assistant", (route) => route.fulfill({ json: { isLive: true } }));
    await page.route(/\/api\/(architect|historian)$/, (route) =>
      route.continue({ url: `http://127.0.0.1:${port}${new URL(route.request().url()).pathname}` }),
    );
    await use({
      asked,
      say: (line) => asked.at(-1)?.answer.write(`${JSON.stringify(line)}\n`),
      hangUp: () => asked.at(-1)?.answer.destroy(),
    });
    server.closeAllConnections();
    server.close();
  },
});

const button = (page: Page, name: string) => plate(page).getByRole("button", { name, exact: true });
const architect = (page: Page) => plate(page).getByRole("region", { name: "Trip Architect" });
const historian = (page: Page) => plate(page).getByRole("region", { name: "Trip Historian" });
const title = (page: Page) => plate(page).getByRole("region", { name: /^Trip/ }).getByRole("heading", { level: 3 });
const stops = (page: Page) => plate(page).getByRole("list", { name: "Stops" }).locator("> li");
const daysIn = (page: Page, city: string) => plate(page).getByRole("list", { name: `Days in ${city}` });
const tripNamed = async (page: Page, name: string) => (await stored(page, "trips")).find((trip) => trip.name === name);

/** Has the days of the sample trip that is still to come planned, and does not say yet whether to keep them. */
async function planDays(page: Page, days: number) {
  await openTrip(page, "Across the Pacific");
  await button(page, "Plan the days").click();
  await architect(page).getByLabel("Days", { exact: true }).fill(String(days));
  await button(page, `Plan ${days} days`).click();
  await expect(title(page)).toHaveText(`${days} days, planned`);
}

test("plans a trip the way someone would like it, and keeps the plan only when told to", async ({ page }) => {
  await openAtlas(page);
  await openTrip(page, "Across the Pacific");
  await button(page, "Plan the days").click();
  await expect(architect(page)).toBeFocused();
  await expect(title(page)).toHaveText(/^Trip Architect\s*Sample$/);
  await expect(architect(page)).toContainText("You get a sample. The app puts it together from its own list of places");
  // The trip does not say how long it is, so there are three days for each stop at first.
  const days = architect(page).getByLabel("Days", { exact: true });
  await expect(days).toHaveValue("12");
  await button(page, "One day less").click();
  await expect(button(page, "Plan 11 days")).toBeVisible();
  // One for each stop is the least.
  await days.fill("2");
  await days.blur();
  await expect(days).toHaveValue("4");
  await expect(button(page, "One day less")).toHaveAttribute("aria-disabled", "true");
  await days.fill("9");
  await architect(page).getByText("Slow", { exact: true }).click();
  await expect(architect(page).getByText("Two things a day")).toBeVisible();
  await button(page, "Food").click();
  await expect(button(page, "Food")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Plan 9 days").click();

  await expect(title(page)).toHaveText("9 days, planned");
  await expect(architect(page)).toBeFocused();
  // Whoever is looking at it already needs no news about it.
  await expect(page.getByRole("button", { name: /^Your plan is ready/ })).toHaveCount(0);
  await expect(architect(page)).toContainText(/Sample\s*Put together by the app, without AI$/);
  await expect(stops(page)).toHaveText([
    /^1Seoul\s*Days 1–2\s*Day 1Arrival in Seoul.*Day 2/,
    /^2Tokyo\s*Days 3–4.*Day 3.*Day 4/,
    /^3Mexico City\s*Days 5–7.*Day 5.*Day 6.*Day 7/,
    /^4Buenos Aires\s*Days 8–9.*Day 8.*Day 9/,
  ]);
  expect(await tripNamed(page, "Across the Pacific")).toMatchObject({ plan: null });

  await button(page, "Keep the plan").click();
  await expect(button(page, "Plan again")).toBeFocused();
  await expect
    .poll(() => tripNamed(page, "Across the Pacific"))
    .toMatchObject({ plan: { pace: "slow", interests: ["food"], by: "sample" } });
  await page.reload();
  await openTrip(page, "Across the Pacific");
  await expect(title(page)).toHaveText("9 days, planned");
  await expect(daysIn(page, "Mexico City").getByText(/^Day \d$/)).toHaveText(["Day 5", "Day 6", "Day 7"]);
});

test("shows what there is to do in a day, and the globe where that is", async ({ page, isMobile }) => {
  await openAtlas(page);
  await planDays(page, 8);
  const isAtTokyo = async () => (await look(page, { at: await middleOfFreeSpace(page) })).isChosen;
  expect(await isAtTokyo()).toBe(false);
  const day = daysIn(page, "Tokyo").getByRole("group").first();
  await expect(day.getByRole("link")).toHaveCount(0);
  await day.getByText("Day 3").click();
  await expect(day.getByRole("listitem").first()).toContainText(/^(Morning|Afternoon): /);
  // Every place leads to the map.
  const place = day.getByRole("link").first();
  await expect(place).toHaveAttribute("href", /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=.+Tokyo/);
  await expect(place).toHaveAttribute("target", "_blank");
  // On a phone, whoever reads that far down has more of the panel and less of the globe.
  if (isMobile) await button(page, "Full height").click();
  await expect.poll(isAtTokyo).toBe(true);
  // Without the plan, there is the whole trip again.
  await button(page, "Discard").click();
  await expect(architect(page)).toHaveCount(0);
  await expect(daysIn(page, "Tokyo")).toHaveCount(0);
  await expect.poll(isAtTokyo).toBe(false);
});

test("lets someone change their wishes, or think better of it", async ({ page }) => {
  await openAtlas(page);
  await openTrip(page, "Across the Pacific");
  await button(page, "Plan the days").click();
  await button(page, "Art").click();
  await button(page, "The order may change Seoul stays the first stop").click();
  // The key that comes next lies in the same place. The second half of a double click must not press it.
  const { x, y } = (await button(page, "Plan 12 days").boundingBox()) as { x: number; y: number };
  await page.mouse.click(x + 20, y + 20);
  await expect(button(page, "Keep the plan")).toBeVisible();
  await page.mouse.down({ clickCount: 2 });
  await page.mouse.up({ clickCount: 2 });
  await expect(button(page, "Keep the plan")).toBeVisible();
  await button(page, "Adjust").click();
  await expect(architect(page)).toBeFocused();
  await expect(button(page, "Art")).toHaveAttribute("aria-pressed", "true");
  await expect(plate(page).getByRole("button", { name: /^The order may change/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(page, "Cancel").click();
  await expect(architect(page)).toHaveCount(0);
  await expect(button(page, "Plan the days")).toBeFocused();

  // Whoever turns away from the questions does not find them there when they come back.
  await page.keyboard.press("Enter");
  await expect(architect(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(plate(page)).toHaveCount(0);
  await openTrip(page, "Across the Pacific");
  await expect(architect(page)).toHaveCount(0);
  expect(await tripNamed(page, "Across the Pacific")).toMatchObject({ plan: null });
});

test("removes a plan, and brings it back unharmed", async ({ page }) => {
  await openAtlas(page);
  await planDays(page, 4);
  await button(page, "Keep the plan").click();
  await expect(button(page, "Plan again")).toBeVisible();
  const before = await tripNamed(page, "Across the Pacific");
  await button(page, "Remove").click();
  await expect(plate(page).getByRole("status").filter({ hasText: "The plan is gone." })).toBeVisible();
  await expect(daysIn(page, "Seoul")).toHaveCount(0);
  await expect(button(page, "Undo")).toBeFocused();
  await expect.poll(() => tripNamed(page, "Across the Pacific")).toMatchObject({ plan: null });
  await page.keyboard.press("Enter");
  await expect(title(page)).toHaveText("4 days, planned");
  await expect(architect(page)).toBeFocused();
  await expect
    .poll(async () => ({ ...(await tripNamed(page, "Across the Pacific")), updatedAt: null }))
    .toEqual({ ...before, updatedAt: null });
});

test("moves the days along with their stops", async ({ page }) => {
  await openAtlas(page);
  await planDays(page, 9);
  await button(page, "Keep the plan").click();
  await button(page, "Edit").click();
  await button(page, "Move Tokyo up").click();
  await button(page, "Remove Mexico City").click();
  await button(page, "Done").click();
  await expect(title(page)).toHaveText("6 days, planned");
  await expect(stops(page)).toHaveText([/^1Tokyo\s*Days 1–2/, /^2Seoul\s*Days 3–4/, /^3Buenos Aires\s*Days 5–6/]);
});

test("tells the story of a trip, to read, to save and to copy", async ({ page, context }) => {
  await openAtlas(page);
  await openTrip(page, "London to Cairo");
  await button(page, "Write the story").click();
  await expect(historian(page)).toBeFocused();
  await expect(historian(page)).toContainText("You get a sample. The app strings your own words together, without AI.");
  await button(page, "Write the story").click();
  await expect(button(page, "Keep the story")).toBeVisible();
  await expect(historian(page)).toBeFocused();
  await expect(historian(page).getByRole("heading", { level: 4 })).toHaveText([
    ...["London", "Paris", "Istanbul", "Cairo", "Highlights"],
  ]);
  await expect(historian(page)).toContainText("Took the ferry to Kadıköy for lunch");
  expect(await tripNamed(page, "London to Cairo")).toMatchObject({ story: null });
  await button(page, "Keep the story").click();
  await expect(button(page, "Write it again")).toBeFocused();
  await expect.poll(() => tripNamed(page, "London to Cairo")).toMatchObject({ story: { by: "sample" } });
  await page.reload();
  await openTrip(page, "London to Cairo");

  const saving = page.waitForEvent("download");
  await button(page, "Save as Markdown").click();
  const file = await saving;
  expect(file.suggestedFilename()).toMatch(/^[a-z-]+\.md$/);
  const text = await readFile(await file.path(), "utf8");
  expect(text).toMatch(/^# .+\n\n/);
  expect(text).toContain("\n## Istanbul\n\n");
  expect(text).toContain("\n1. **London**: 4 – 7 October 2024, 4 of 5 stars\n");
  expect(text).toMatch(/\n\*A sample that Memory Globe has put together from the notes, without AI\.\*\n$/);

  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await button(page, "Copy").click();
  await expect(button(page, "Copied")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text);
});

test("says so when the browser does not let it copy", async ({ page }) => {
  await openAtlas(page);
  await openTrip(page, "London to Cairo");
  await button(page, "Write the story").click();
  await button(page, "Write the story").click();
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("not allowed"));
  });
  await button(page, "Copy").click();
  await expect(
    historian(page).getByText("The browser did not allow it. You can save the story instead."),
  ).toBeVisible();
  await expect(button(page, "Copy")).toBeVisible();
});

test("does not make up a story from nothing", async ({ page }) => {
  await openAtlas(page);
  const stopsThere = ["Q84", "Q90"].map((cityId, i) => ({ id: `stop-quiet-${i}`, cityId }));
  const quiet = { id: "trip-quiet", name: "Quiet", status: "completed", start: "2020", end: null, notes: "" };
  const times = { createdAt: "2026-01-02T03:04:05.000Z", updatedAt: "2026-01-02T03:04:05.000Z" };
  await withDatabase(page, { trips: [{ ...quiet, stops: stopsThere, origin: "user", ...times }] });
  await openAtlas(page);
  await openTrip(page, "Quiet");
  await button(page, "Write the story").click();
  await expect(historian(page)).toContainText("There is nothing to tell from yet.");
  await expect(button(page, "Write the story")).toHaveCount(0);
  await button(page, "Cancel").click();
  await expect(historian(page)).toHaveCount(0);
});

test("suggests what the assistants could do next", async ({ page }) => {
  await openAtlas(page);
  await openView(page, "Trips");
  const hints = page.getByRole("region", { name: "What next?" });
  await expect(hints.getByRole("button")).toHaveText([
    /^Plan the days of Across the Pacific\s*Trip Architect$/,
    /^Write the story of London to Cairo\s*Trip Historian$/,
  ]);
  await hints.getByRole("button", { name: /^Write the story/ }).click();
  await expect(plate(page).getByRole("heading", { level: 2 })).toHaveText("London to Cairo");
  await button(page, "Write the story").click();
  await button(page, "Keep the story").click();
  await expect(button(page, "Write it again")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(hints.getByRole("button")).toHaveText([/^Plan the days/]);
  await openView(page, "Cities");
  await page.getByRole("button", { name: "Remove the samples" }).click();
  await openView(page, "Trips");
  await expect(hints).toHaveCount(0);
});

test("has room for everything, down to the narrowest phones and the lowest windows", async ({ page }) => {
  await openAtlas(page);
  for (const [width, height] of [
    ...[
      [320, 568],
      [390, 844],
      [568, 320],
      [844, 390],
    ],
    ...[
      [1024, 700],
      [1280, 300],
      [1440, 900],
    ],
  ] as const) {
    const size = `at ${width} × ${height}`;
    const expectRoom = async (step: string, keys: string[]) => {
      // Each step begins where someone can see what it is about, even if they have read on in the one before.
      await expect(title(page), `${step} ${size}`).toBeInViewport({ ratio: 1 });
      expect(await tooWide(page), `${step} ${size}`).toEqual([]);
      const boxes = await Promise.all(keys.map((key) => button(page, key).boundingBox()));
      for (const [i, box] of boxes.entries()) {
        const { x, y, width: wide, height: high } = box as NonNullable<typeof box>;
        expect(high, `${keys[i]} ${size}`).toBeGreaterThanOrEqual(width < 1024 ? 40 : 36);
        expect(Math.min(x, y, width - x - wide, height - y - high), `${keys[i]} ${size}`).toBeGreaterThanOrEqual(0);
      }
    };
    await page.setViewportSize({ width, height });
    await openAtlas(page);
    await openTrip(page, "Across the Pacific");
    await button(page, "Plan the days").click();
    await expectRoom("the wishes", ["Plan 12 days", "Cancel"]);
    await plate(page).evaluate((panel) => panel.scrollTo(0, panel.scrollHeight));
    await button(page, "Plan 12 days").click();
    await expectRoom("the plan", ["Keep the plan", "Adjust", "Discard"]);
    // Whatever is last can be read above the keys.
    await plate(page).evaluate((panel) => panel.scrollTo(0, panel.scrollHeight));
    const [notes, keep] = [plate(page).locator("article p").last(), button(page, "Keep the plan")];
    const [end, start] = await Promise.all([notes.boundingBox(), keep.boundingBox()]);
    expect((end?.y ?? 0) + (end?.height ?? 0), `the end ${size}`).toBeLessThanOrEqual(start?.y ?? 0);
  }
});

test("has no accessibility violations at any step", async ({ page }) => {
  const violations = async () => (await new AxeBuilder({ page }).analyze()).violations;
  await openAtlas(page);
  await openTrip(page, "Across the Pacific");
  await button(page, "Plan the days").click();
  await button(page, "Food").click();
  expect(await violations()).toEqual([]);
  await button(page, "Plan 12 days").click();
  await daysIn(page, "Seoul").getByText("Day 1", { exact: true }).click();
  expect(await violations()).toEqual([]);
  await button(page, "Keep the plan").click();
  expect(await violations()).toEqual([]);
  await page.keyboard.press("Escape");
  await openTrip(page, "London to Cairo");
  await button(page, "Write the story").click();
  expect(await violations()).toEqual([]);
  await button(page, "Write the story").click();
  await expect(button(page, "Keep the story")).toBeVisible();
  expect(await violations()).toEqual([]);
});

const PLAN = {
  days: ["Palaces", "Temples", "Murals", "Tango"].map((name, i) => ({
    ...{ day: i + 1, stop: i + 1, title: name },
    activities: [{ time: "morning", text: `Spend the morning with ${name.toLowerCase()}.`, place: null }],
  })),
  ...{ title: "Four cities", summary: "A day for each city, and no hurry." },
};

test.describe("with access to Claude", () => {
  test.beforeEach(({ baseURL }) => {
    test.skip(!hasServer(baseURL), "the published site cannot ask Claude");
  });

  test("tells Claude about the trip and nothing else, and says how far it is", async ({ page, claude, isMobile }) => {
    // In the evening, when the next day has already begun in Europe.
    await page.clock.install({ time: new Date("2027-01-31T21:00:00-08:00") });
    await openAtlas(page);
    await openTrip(page, "Across the Pacific");
    await button(page, "Plan the days").click();
    await expect(title(page)).toHaveText(/^Trip Architect\s*Claude$/);
    await expect(architect(page)).toContainText(
      "Claude does this. It gets the stops, the first day, these wishes and the notes of the trip, and nothing else",
    );
    await architect(page).getByLabel("Days", { exact: true }).fill("4");
    await button(page, "Plan 4 days").click();
    await expect(architect(page)).toContainText("Claude is thinking it through");
    await expect.poll(() => claude.asked.length).toBe(1);
    const { path, request } = claude.asked[0] as Question;
    expect(path).toBe("/api/architect");
    const { stops: cities, notes, ...rest } = request;
    expect(rest).toEqual({ days: 4, pace: "steady", interests: [], mayReorder: false, start: "2027-04" });
    expect((cities as { name: string }[]).map(({ name }) => name)).toEqual([
      ...["Seoul", "Tokyo", "Mexico City", "Buenos Aires"],
    ]);
    expect(notes).toBe((await tripNamed(page, "Across the Pacific"))?.notes);

    claude.say({ done: 3 });
    await expect(architect(page)).toContainText("Day 3 of 4");
    await expect(architect(page).getByRole("progressbar")).toHaveAttribute("aria-valuetext", "Day 3 of 4");
    // It goes on while someone looks at something else, and leads back when it is done.
    await page.keyboard.press("Escape");
    await expect(rowOf(page, "Across the Pacific")).toContainText("Planning…");
    await openView(page, "Cities");
    await choose(page, "Paris");
    claude.say({ draft: PLAN });
    const news = page.getByRole("button", { name: /^Your plan is ready\s*Across the Pacific$/ });
    await expect(news).toBeInViewport({ ratio: 1 });
    if (isMobile) expect((await news.boundingBox())?.height).toBeLessThan(72);
    await news.click();
    await expect(news).toHaveCount(0);
    await expect(title(page)).toHaveText("4 days, planned");
    await expect(architect(page)).toContainText("A day for each city, and no hurry.");
    await expect(architect(page)).toContainText(
      "Planned by Claude on 31 January 2027. AI can be wrong, so check what matters.",
    );
    await expect(stops(page).last()).toHaveText(/^4Buenos Aires\s*Day 4.*Tango/);
    await button(page, "Keep the plan").click();
    await expect.poll(() => tripNamed(page, "Across the Pacific")).toMatchObject({ plan: { by: "claude" } });
  });

  test("goes on telling in the list what is ready, and that the story has failed", async ({ page, claude }) => {
    await page.clock.install();
    await openAtlas(page);
    await openTrip(page, "London to Cairo");
    await button(page, "Write the story").click();
    await expect(historian(page)).toContainText("It gets the name, dates, stops, stars and notes of this trip");
    await button(page, "Write the story").click();
    await expect.poll(() => claude.asked.map(({ path }) => path)).toEqual(["/api/historian"]);
    await page.keyboard.press("Escape");
    await expect(rowOf(page, "London to Cairo")).toContainText("Writing…");
    await stopClock(page);
    claude.say({ problem: "declined", explanation: null });
    const news = page.getByRole("button", { name: /^The story has failed\s*London to Cairo$/ });
    await expect(news).toBeVisible();
    await page.clock.fastForward(13_000);
    await expect(news).toHaveCount(0);
    await expect(rowOf(page, "London to Cairo")).toContainText("Story failed");
    await rowOf(page, "London to Cairo").click();
    await expect(historian(page).getByRole("alert")).toHaveText(/^Claude did not want to answer this\./);
    await button(page, "Cancel").click();
    await expect(historian(page)).toHaveCount(0);
  });

  test("ends the work of Claude as soon as nobody wants it any more", async ({ page, claude }) => {
    await openAtlas(page);
    await openTrip(page, "Across the Pacific");
    await button(page, "Plan the days").click();
    await button(page, "Food").click();
    await button(page, "Plan 12 days").click();
    await expect.poll(() => claude.asked.length).toBe(1);
    await button(page, "Cancel").click();
    await expect.poll(() => claude.asked[0]?.isLeft).toBe(true);
    // The wishes are still there.
    await expect(button(page, "Food")).toHaveAttribute("aria-pressed", "true");
    await button(page, "Plan 12 days").click();
    await expect.poll(() => claude.asked.length).toBe(2);
    expect(claude.asked[1]?.isLeft).toBe(false);
    await page.keyboard.press("Escape");
    await openView(page, "Cities");
    await page.getByRole("button", { name: "Remove the samples" }).click();
    await expect.poll(() => claude.asked[1]?.isLeft).toBe(true);
  });

  test.describe("that fails", () => {
    test.use({ expectedConsole: [/ERR_INCOMPLETE_CHUNKED_ENCODING/] });

    test("says what went wrong, and never passes off a sample as an answer", async ({ page, claude }) => {
      await openAtlas(page);
      await openTrip(page, "Across the Pacific");
      await button(page, "Plan the days").click();
      await button(page, "Plan 12 days").click();
      const alert = architect(page).getByRole("alert");
      await expect.poll(() => claude.asked.length).toBe(1);
      claude.say({ problem: "unknown", explanation: "The model is only there for accounts with data retention." });
      await expect(alert).toHaveText(
        /^Something unexpected went wrong\.\s*“The model is only there for accounts with data retention\.”$/,
      );
      await expect(architect(page)).toBeFocused();
      await button(page, "Try again").click();
      await expect.poll(() => claude.asked.length).toBe(2);
      claude.say({ done: 5 });
      await expect(architect(page)).toContainText("Day 5 of 12");
      claude.hangUp();
      await expect(alert).toHaveText("The app's own server does not answer. Is it still running?");
      await expect(architect(page).getByText("Sample")).toHaveCount(0);
      await expect(daysIn(page, "Seoul")).toHaveCount(0);
      await expect(new AxeBuilder({ page }).analyze()).resolves.toMatchObject({ violations: [] });
      await button(page, "Adjust").click();
      await expect(architect(page).getByLabel("Days", { exact: true })).toHaveValue("12");
      expect(claude.asked).toHaveLength(2);
      expect(await tripNamed(page, "Across the Pacific")).toMatchObject({ plan: null });
    });
  });

  test("lets no other site ask Claude through the app", async ({ request, baseURL }) => {
    const origin = new URL(baseURL as string).origin;
    const answerTo = async (from: string | undefined) => {
      const headers = { "Content-Type": "application/json", ...(from && { Origin: from }) };
      return (await request.post("api/architect", { data: { nonsense: true }, headers })).status();
    };
    expect(await answerTo("https://example.com")).toBe(403);
    expect(await answerTo(undefined)).toBe(403);
    // The app itself gets as far as the question, which makes no sense.
    expect(await answerTo(origin)).toBe(400);
    expect(await (await request.get("api/assistant")).json()).toEqual({ isLive: expect.any(Boolean) });
  });
});
