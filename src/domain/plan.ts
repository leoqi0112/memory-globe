import { z } from "zod";
import type { CityId } from "./ids";
import type { Stop } from "./trip";
import { LONGEST_NOTE } from "./visit";

/** Who has written something: Claude, or the app itself by a few fixed rules, which is only a sample. */
export const Author = z.enum(["claude", "sample"]);
export type Author = z.infer<typeof Author>;

/** The parts of a day, in their order. */
export const TIMES = ["morning", "afternoon", "evening"] as const;
export type Time = (typeof TIMES)[number];

/** How much there is to do in a day: two things, three or four. */
export const PACES = ["slow", "steady", "full"] as const;
export type Pace = (typeof PACES)[number];

export const INTERESTS = ["food", "history", "art", "buildings", "nature", "markets", "nights", "stories"] as const;
export type Interest = (typeof INTERESTS)[number];

/** The most days that a plan can have. It leaves one for each stop of the longest trip. */
export const LONGEST_PLAN = 60;

const Line = z.string().trim().min(1).max(300);
/** Has room for the longest note, even if the app adds a full stop and an empty line to every line of it. */
export const Text = z
  .string()
  .trim()
  .max(3 * LONGEST_NOTE);

export const Activity = z.object({
  time: z.enum(TIMES),
  text: Text.min(1),
  /** Where it is, by the name that a map knows. Null when it is nowhere in particular. */
  place: Line.nullable(),
});
export type Activity = z.infer<typeof Activity>;

export const Day = z.object({ title: Line, activities: z.array(Activity).min(1).max(20) });
export type Day = z.infer<typeof Day>;

/** How the days of a trip came about. The days themselves belong to its stops, so that they move along with them. */
export const Plan = z.object({
  summary: Text,
  pace: z.enum(PACES),
  interests: z.array(z.enum(INTERESTS)),
  by: Author,
  madeAt: z.iso.datetime(),
});
export type Plan = z.infer<typeof Plan>;

export const countDays = (stops: Stop[]) => stops.reduce((sum, { days }) => sum + days.length, 0);

/** The days before a stop begins, so that its own can be counted on from there. */
export const daysBefore = (stops: Stop[], index: number) => countDays(stops.slice(0, index));

/** The first and the last of the days at a stop, such as "1–3" or "9". Null when none is planned. */
function spanOf(stops: Stop[], index: number): string | null {
  const count = stops[index]?.days.length ?? 0;
  const first = daysBefore(stops, index) + 1;
  return count === 0 ? null : count === 1 ? `${first}` : `${first}–${first + count - 1}`;
}

const inWords = (spans: string) => `${/\D/.test(spans) ? "Days" : "Day"} ${spans}`;

/** On which days a trip is at one of its stops, such as "Days 1–3". */
export function daysAt(stops: Stop[], index: number): string | null {
  const span = spanOf(stops, index);
  return span && inWords(span);
}

/** The same for each of its cities. Where it comes back to one, that is "Days 1–3, 9". */
export function daysInCities(stops: Stop[]): Map<CityId, string> {
  const spans = new Map<CityId, string>();
  for (const [i, { cityId }] of stops.entries()) {
    const span = spanOf(stops, i);
    if (span) spans.set(cityId, [spans.get(cityId), span].filter(Boolean).join(", "));
  }
  return new Map([...spans].map(([city, those]) => [city, inWords(those)]));
}
