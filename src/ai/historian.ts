import { z } from "zod";
import type { CityEntry } from "@/domain/atlas";
import { City } from "@/domain/city";
import { PartialDate } from "@/domain/dates";
import { Story } from "@/domain/story";
import { LONGEST_NAME, LONGEST_NOTES, MOST_STOPS, type Trip } from "@/domain/trip";
import { LONGEST_NOTE } from "@/domain/visit";
import { AssistantProblem } from "./assistant";

const Dates = { start: PartialDate.nullable(), end: PartialDate.nullable() };

/** What the Trip Historian is given: what someone has recorded about a trip, and nothing else. */
export const StoryRequest = z.object({
  name: z.string().max(LONGEST_NAME),
  ...Dates,
  notes: z.string().max(LONGEST_NOTES),
  stops: z
    .array(
      z.object({
        city: City,
        ...Dates,
        rating: z.int().min(1).max(5).nullable(),
        note: z.string().max(LONGEST_NOTE),
      }),
    )
    .min(1)
    .max(MOST_STOPS),
});
export type StoryRequest = z.infer<typeof StoryRequest>;

/** What it gives back. The descriptions are meant for Claude, which has to answer in exactly this form. */
export const StoryDraft = z.object({
  title: z.string().describe("The title of the story, without a full stop"),
  opening: z.string().describe("A first paragraph that says what kind of trip it was"),
  chapters: z
    .array(
      z.object({
        text: z.string().describe("One or two paragraphs about the time at this stop, with an empty line between them"),
        stop: z.int().min(1).max(MOST_STOPS).describe("The number of the stop"),
      }),
    )
    .describe("One chapter for every stop that has a note, in the order of the stops"),
  closing: z.string().describe("A last paragraph"),
  highlights: z
    .array(
      z.object({
        text: z.string().describe("One moment that stands out in the notes, in one sentence"),
        stop: z.int().min(1).max(MOST_STOPS).describe("The number of the stop where it was"),
      }),
    )
    .describe("Three to six highlights, or fewer if the notes do not tell of so many"),
});
export type StoryDraft = z.infer<typeof StoryDraft>;

const isWritten = (text: string) => text.trim() !== "";

/** How many chapters the story will have: one for each stop with a note. */
export const countChapters = ({ stops }: StoryRequest) => stops.filter(({ note }) => isWritten(note)).length;

/** Whether there is anything to tell a story from. */
export const hasNotes = (request: StoryRequest) => isWritten(request.notes) || countChapters(request) > 0;

/** The story, tidied up. It is refused when it is not what was asked for. */
export function checkedStory(draft: StoryDraft, request: StoryRequest): StoryDraft {
  const fault = faultIn(draft, request);
  if (fault) throw new AssistantProblem("unusable", `The story ${fault}`);
  const { title, opening, chapters, closing, highlights } = draft;
  const tidy = <Part extends { text: string }>(part: Part) => ({ ...part, text: part.text.trim() });
  return {
    ...{ title: title.trim(), opening: opening.trim(), closing: closing.trim() },
    ...{ chapters: chapters.map(tidy), highlights: highlights.map(tidy) },
  };
}

function faultIn(draft: StoryDraft, request: StoryRequest): string | null {
  const { stops } = request;
  const told = draft.chapters.map(({ stop }) => stop);
  if ([...told, ...draft.highlights.map(({ stop }) => stop)].some((stop) => stop < 1 || stop > stops.length))
    return "tells of a stop that the trip does not have";
  if (told.some((stop, i) => stop <= (told[i - 1] ?? 0))) return "does not keep to the order of the stops";
  if (stops.some(({ note }, i) => isWritten(note) && !told.includes(i + 1))) return "leaves out a stop that has a note";
  if (!StoryText.safeParse(namingCities(draft, request)).success) return "has a part that is empty or too long";
  return null;
}

/** Asks for the story of this trip. A stop in a city that nobody knows is left out. */
export function askForStory(trip: Trip, entries: CityEntry[]): StoryRequest {
  const { name, start, end, notes } = trip;
  const stops = trip.stops.flatMap(({ id, cityId }) => {
    const entry = entries.find(({ city }) => city.id === cityId);
    const visit = entry?.visits.find(({ stopId }) => stopId === id);
    if (!entry) return [];
    const told = { start: visit?.start ?? null, end: visit?.end ?? null, rating: visit?.rating ?? null };
    return [{ city: entry.city, ...told, note: visit?.note ?? "" }];
  });
  return { name, start, end, notes, stops };
}

const StoryText = Story.omit({ by: true, madeAt: true });

/** A story in a trip names its cities instead of counting the stops. */
function namingCities(
  { chapters, highlights, ...rest }: StoryDraft,
  { stops }: StoryRequest,
): z.input<typeof StoryText> {
  const named = ({ stop, text }: StoryDraft["highlights"][number]) => ({
    city: stops[stop - 1]?.city.name ?? "",
    text,
  });
  return { ...rest, chapters: chapters.map(named), highlights: highlights.map(named) };
}

type Told = { draft: StoryDraft; request: StoryRequest; made: Pick<Story, "by" | "madeAt"> };

/** The story as a trip keeps it. */
export const storyFrom = ({ draft, request, made }: Told): Story =>
  Story.parse({ ...namingCities(draft, request), ...made });
