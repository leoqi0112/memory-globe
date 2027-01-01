import { describe, expect, it } from "vitest";
import { AssistantProblem } from "@/ai/assistant";
import { askForStory, checkedStory, hasNotes, StoryDraft, StoryRequest, storyFrom } from "@/ai/historian";
import { sampleAssistant } from "@/ai/sample";
import { sampleStory } from "@/ai/sample-historian";
import { CURATED_CITIES } from "@/data/cities";
import { SAMPLE_ATLAS } from "@/data/samples";
import { buildIndex } from "@/domain/atlas";
import type { CityId } from "@/domain/ids";
import { fileNameFor, type Story, toMarkdown } from "@/domain/story";
import { LONGEST_NAME, LONGEST_NOTES, MOST_STOPS, Trip } from "@/domain/trip";
import { LONGEST_NOTE } from "@/domain/visit";
import { aTrip, aVisit, EMPTY, stopsAt } from "./records";

const [LONDON, PARIS, ISTANBUL] = ["Q84", "Q90", "Q406"] as const;
const city = (id: CityId) => CURATED_CITIES.find((it) => it.id === id) ?? expect.fail(`no city ${id}`);
type Stop = StoryRequest["stops"][number];
const stop = (id: CityId, change: Partial<Stop> = {}): Stop => ({
  ...{ city: city(id), start: null, end: null, rating: null, note: "", ...change },
});

const aRequest = (change: Partial<StoryRequest> = {}): StoryRequest => ({
  ...{ name: "Two rivers", start: null, end: null, notes: "" },
  stops: [stop(LONDON, { note: "Fog." }), stop(PARIS, { note: "Rain." })],
  ...change,
});

const aDraft = (change: Partial<StoryDraft> = {}): StoryDraft => ({
  ...{ title: "Two rivers", opening: "It began in fog.", closing: "It ended in rain." },
  chapters: [
    { text: "Fog.", stop: 1 },
    { text: "Rain.", stop: 2 },
  ],
  highlights: [{ text: "The fog.", stop: 1 }],
  ...change,
});

const made = { by: "sample" as const, madeAt: "2026-12-30T12:00:00.000Z" };

describe("a request for a story", () => {
  const stops = stopsAt(LONDON, "Q404", PARIS);
  const visits = [
    aVisit({ stopId: "stop-0", cityId: LONDON, start: "2024-10-04", end: "2024-10-07", rating: 5, note: "Fog." }),
    // Another time in Paris, which has nothing to do with this trip.
    aVisit({ id: "visit-2", cityId: PARIS, start: "2019-05", note: "Not on this trip." }),
  ];
  const trip = aTrip({ stops, status: "completed", start: "2024-10", notes: "By train." });
  const request = askForStory(trip, buildIndex(CURATED_CITIES, { ...EMPTY, visits, trips: [trip] }));

  it("holds what has been recorded about the trip, and nothing else", () => {
    expect(request).toEqual({
      ...{ name: "Two weeks north", start: "2024-10", end: null, notes: "By train." },
      stops: [stop(LONDON, { start: "2024-10-04", end: "2024-10-07", rating: 5, note: "Fog." }), stop(PARIS)],
    });
    expect(StoryRequest.safeParse(request).success).toBe(true);
  });

  it("is only worth making when there are notes to tell from", () => {
    expect(hasNotes(request)).toBe(true);
    expect(hasNotes(aRequest())).toBe(true);
    expect(hasNotes(aRequest({ stops: [stop(LONDON, { note: " \n" })], notes: " " }))).toBe(false);
    expect(hasNotes(aRequest({ stops: [stop(LONDON)], notes: "Fog." }))).toBe(true);
  });
});

describe("a story", () => {
  const chapter = (at: number, text = "Text.") => ({ text, stop: at });

  it.each([
    ["tells of a stop that does not exist", { chapters: [chapter(1), chapter(2), chapter(3)] }],
    ["has a highlight that belongs to no stop", { highlights: [chapter(0)] }],
    ["goes backwards", { chapters: [chapter(2), chapter(1)] }],
    ["tells of a stop twice", { chapters: [chapter(1), chapter(1), chapter(2)] }],
    ["leaves out a stop with a note", { chapters: [chapter(2)] }],
    ["has no title", { title: " " }],
    ["has an empty chapter", { chapters: [chapter(1), chapter(2, "\n")] }],
    ["has a title that does not end", { title: "On and on ".repeat(40) }],
    ["finds everything a highlight", { highlights: Array.from({ length: 21 }, () => chapter(1)) }],
  ])("is refused when it %s", (_, change) => {
    const check = () => checkedStory(aDraft(change), aRequest());
    expect(check).toThrow(AssistantProblem);
    expect(check).toThrow(expect.objectContaining({ kind: "unusable" }));
  });

  it("does not have to tell of a stop without a note", () => {
    const request = aRequest({
      stops: [stop(LONDON, { note: "Fog." }), stop(PARIS), stop(ISTANBUL, { note: "Tea." })],
    });
    const draft = aDraft({ chapters: [chapter(1), chapter(3)], closing: "", highlights: [] });
    expect(checkedStory(draft, request)).toEqual(draft);
  });

  it("is tidied up, and kept with the names of its cities", () => {
    const draft = checkedStory(
      aDraft({ title: " Two rivers\n", chapters: [chapter(1, " Fog. "), chapter(2)] }),
      aRequest(),
    );
    const story = storyFrom({ draft, request: aRequest(), made });
    expect(story).toEqual({
      ...{ title: "Two rivers", opening: "It began in fog.", closing: "It ended in rain.", ...made },
      chapters: [
        { city: "London", text: "Fog." },
        { city: "Paris", text: "Text." },
      ],
      highlights: [{ city: "London", text: "The fog." }],
    });
    const trip = aTrip({ stops: stopsAt(LONDON, PARIS), story });
    expect(Trip.parse(trip)).toEqual(trip);
  });
});

describe("a sample story", () => {
  const tell = (change: Partial<StoryRequest>) => checkedStory(sampleStory(aRequest(change)), aRequest(change));

  it("keeps to every rule and loses none of the notes, whatever there is to tell from", () => {
    const notes = [
      "",
      "Fog",
      "Rain on the roof. All night!\n\nThen the sun\nand coffee?",
      "«Merci», 1. a 100% sure thing…",
    ];
    const dates = [
      { start: null, end: null },
      { start: "2024", end: null },
      { start: "2024-10", end: "2024-11" },
      { start: "2024-10-04", end: "2024-10-04" },
      { start: "2024-10-04", end: "2024-10-29" },
    ];
    const routes = [[LONDON], [LONDON, LONDON], [LONDON, PARIS, LONDON], CURATED_CITIES.map(({ id }) => id)];
    for (const ids of routes)
      for (const [i, note] of notes.entries())
        for (const [j, stay] of dates.entries()) {
          const stops = ids.map((id, k) =>
            stop(id, { note: notes[(i + k) % notes.length], rating: [null, 3, 5][(j + k) % 3], ...stay }),
          );
          const request = StoryRequest.parse({ ...aRequest(), notes: note, stops, ...stay });
          const story = sampleStory(request);
          expect(checkedStory(story, request)).toEqual(StoryDraft.parse(story));
          const text = [story.opening, ...story.chapters.map((it) => it.text), story.closing].join(" ");
          for (const word of [note, ...stops.map((it) => it.note)].join(" ").split(/\s+/)) expect(text).toContain(word);
          expect(text).not.toMatch(/undefined|null|NaN|\bnone\b/);
        }
  });

  it("has room for the longest notes that anyone can write", () => {
    // Every line gets a full stop and becomes a paragraph, so with one letter each the text grows to twice its length.
    const [lines, sentence] = ["a\n".repeat(LONGEST_NOTE / 2), "a".repeat(LONGEST_NOTE)];
    const far = { ...city(LONDON), name: "L".repeat(120), country: "C".repeat(120) };
    const stops = Array.from({ length: MOST_STOPS }, (_, i) =>
      stop(LONDON, { city: far, note: [lines, sentence][i] ?? "" }),
    );
    for (const notes of [lines, sentence, `Tea. ${"a".repeat(LONGEST_NOTES - 5)}`]) {
      const request = StoryRequest.parse(aRequest({ name: "x".repeat(LONGEST_NAME), notes, stops }));
      const story = storyFrom({ draft: checkedStory(sampleStory(request), request), request, made });
      expect(story.chapters[0]?.text.match(/\ba\./g)).toHaveLength(LONGEST_NOTE / 2);
      expect(story.chapters[1]?.text).toContain(sentence);
    }
  });

  it.each([
    ["Tea by the river", "Tea by the river."],
    ["Tea by the river!", "Tea by the river!"],
    ["(Tea by the river)", "(Tea by the river)"],
    ["渋谷で夕食。", "渋谷で夕食。"],
    ["Tea by the river 🌅", "Tea by the river 🌅"],
    ["Tea by the river ❤️", "Tea by the river ❤️"],
  ])("ends “%s” so that another sentence can follow", (note, ended) => {
    const [first] = tell({ stops: [stop(LONDON, { note, rating: 5 }), stop(PARIS)] }).chapters;
    expect(first?.text).toBe(`It began in London. ${ended} No other stop got as many stars.`);
  });

  it("is made of the notes, joined by what follows from the dates, the distances and the stars", () => {
    const [trip] = SAMPLE_ATLAS.trips;
    if (!trip) throw new Error("There is no sample trip");
    const story = sampleStory(askForStory(trip, buildIndex(CURATED_CITIES, SAMPLE_ATLAS)));
    expect(story.title).toBe("Eighteen days from London to Cairo");
    expect(story.opening).toBe(
      "In October 2024, this trip led through four cities in four countries: London, Paris, Istanbul and Cairo. " +
        "It took eighteen days and about 3,850 km. Train under the Channel, then two flights.",
    );
    expect(story.chapters.map(({ text }) => text)[2]).toBe(
      "Then came Istanbul, another 2,250 km away, for five nights. Took the ferry to Kadıköy for lunch and stayed until " +
        "the lights came on across the water. No other stop got as many stars.",
    );
    expect(story.closing).toBe(
      "Four stops, eighteen days, and home again. " +
        "The last word belongs to the notes: “Next time fewer museums and more time near the water.”",
    );
    // The best one comes first.
    expect(story.highlights.map((it) => it.stop)).toEqual([3, 1, 2, 4]);
  });

  it("takes its title from the trip, if someone has given it a name", () => {
    expect(tell({ name: "Two rivers" }).title).toBe("Two rivers");
    expect(tell({ name: "London to Paris" }).title).toBe("From London to Paris");
    expect(tell({ name: "London", stops: [stop(LONDON, { note: "Fog." })] }).title).toBe("In London");
    const round = [stop(LONDON, { note: "Fog." }), stop(PARIS), stop(LONDON)];
    const dates = { start: "2024-10-04", end: "2024-10-06" };
    expect(tell({ name: "Round trip from London", stops: round, ...dates }).title).toBe(
      "Three days from London and back",
    );
  });

  it("only speaks of the best stop when there is one", () => {
    const rated = (...ratings: (number | null)[]) => {
      const { chapters, closing } = tell({ stops: ratings.map((rating) => stop(LONDON, { rating, note: "Fog." })) });
      return [...chapters.map(({ text }) => text), closing].join(" ");
    };
    expect(rated(5, 4, null)).toContain("No other stop got as many stars.");
    for (const text of [rated(4, 4), rated(null, null), rated(3)]) expect(text).not.toContain("stars");
    expect(rated(5, 5, 2)).toContain("The most stars went to London and London.");
  });

  it("is what the app gives where there is no Claude", async () => {
    const call = { signal: new AbortController().signal, onProgress: () => {} };
    expect(await sampleAssistant.tell(aRequest(), call)).toEqual(sampleStory(aRequest()));
  });
});

describe("the Markdown of a story", () => {
  const story: Story = {
    ...{ title: "Two rivers", opening: "It began in fog.\n\nAnd then?", closing: "It ended in rain." },
    chapters: [{ city: "London", text: "Fog." }],
    highlights: [{ city: "Paris", text: "The rain." }],
    ...made,
  };
  const trip = { name: "London to Paris", start: "2024-10-04", end: "2024-10-11" };
  const stops = [
    { city: "London", stay: { start: "2024-10-04", end: "2024-10-07" }, rating: 4 },
    { city: "Paris", stay: { start: null, end: null }, rating: null },
  ];

  it("holds all of it, with the dates and the stars, and says who has written it", () => {
    expect(toMarkdown(story, trip, stops)).toBe(
      [
        ...["# Two rivers", "*London to Paris, 4 – 11 October 2024*", "It began in fog.", "And then?"],
        ...["## London", "Fog.", "---", "It ended in rain.", "## Highlights", "- **Paris:** The rain.", "## The way"],
        "1. **London**: 4 – 7 October 2024, 4 of 5 stars\n2. **Paris**",
        "*A sample that Memory Globe has put together from the notes, without AI.*\n",
      ].join("\n\n"),
    );
    expect(toMarkdown({ ...story, by: "claude" }, trip, stops)).toContain("*Written by Claude from the notes");
  });

  it("leaves out what there is not", () => {
    const short = { ...story, closing: "", highlights: [], chapters: [] };
    const text = toMarkdown(short, { name: "Two rivers", start: null, end: null }, stops.slice(1));
    expect(text).toMatch(
      /^# Two rivers\n\nIt began in fog\.\n\nAnd then\?\n\n## The way\n\n1\. \*\*Paris\*\*\n\n\*A sample/,
    );
  });

  it.each([
    ["# not a heading", "\\# not a heading"],
    ["1. not a list", "1\\. not a list"],
    ["- neither", "\\- neither"],
    ["2 * 3 * 4 _is_ [24](x)", "2 \\* 3 \\* 4 \\_is\\_ \\[24\\](x)"],
    ["<b>AT&T</b> &copy; A | B", "\\<b\\>AT&T\\</b\\> \\&copy; A \\| B"],
    ["one\nline", "one line"],
  ])("shows %j just as it is written", (text, expected) => {
    expect(toMarkdown({ ...story, opening: text }, trip, stops)).toContain(`\n\n${expected}\n\n`);
  });

  it.each([
    ["London to Cairo", "london-to-cairo.md"],
    ["  Été à Zürich & São Paulo! ", "ete-a-zurich-sao-paulo.md"],
    ["東京の旅", "東京の旅.md"],
    ["../../etc", "etc.md"],
    ["???", "trip.md"],
    ["x".repeat(200), `${"x".repeat(60)}.md`],
  ])("gets a name that every computer accepts from %j", (title, name) => {
    expect(fileNameFor(title)).toBe(name);
  });
});
