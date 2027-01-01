import { type City, distanceBetween } from "@/domain/city";
import { daysIn, formatDate } from "@/domain/dates";
import { nameFor } from "@/domain/trip";
import type { StoryDraft, StoryRequest } from "./historian";
import { capitalised, counted, inARow, kilometres } from "./wording";

type Stop = StoryRequest["stops"][number];

/**
 * A story that consists of the person's own sentences, joined by others that follow from their dates, distances and
 * stars. It takes the place of the one by Claude where there is no access to it, and it is always called a sample.
 */
export function sampleStory({ name, start, end, notes, stops }: StoryRequest): StoryDraft {
  const cities = stops.map(({ city }) => city);
  const length = daysIn({ start, end });
  const sentences = sentencesIn(notes);
  // What someone notes last about a whole trip is usually what they take home from it.
  const last = sentences.length > 1 ? sentences.at(-1) : undefined;
  const best = mostStars(stops);
  const [only] = best;

  return {
    title: name === nameFor(cities.map((city) => city.name)) ? titleFor(cities, length) : name,
    opening: [firstWords(cities, start, length), ...(last ? sentences.slice(0, -1) : sentences)].join(" "),
    chapters: stops.map((stop, i) => ({
      text: [
        leadTo(stop, stops[i - 1], i, stops.length),
        paragraphsOf(stop.note),
        best.length === 1 && stop === only && "No other stop got as many stars.",
      ]
        .filter(Boolean)
        .join(" "),
      stop: i + 1,
    })),
    closing: [
      `${capitalised(counted(cities.length, "stop"))}${length ? `, ${counted(length, "day")}` : ""}, and home again.`,
      best.length > 1 && `The most stars went to ${inARow(best.map(({ city }) => city.name))}.`,
      last && `The last word belongs to the notes: “${last}”`,
    ]
      .filter(Boolean)
      .join(" "),
    highlights: stops
      .map(({ note, rating }, i) => ({ text: sentencesIn(note).at(-1) ?? "", stop: i + 1, rating: rating ?? 0 }))
      .filter(({ text }) => text !== "")
      .toSorted((a, b) => b.rating - a.rating)
      .slice(0, 5)
      .map(({ text, stop }) => ({ text, stop })),
  };
}

function titleFor(cities: City[], length: number | null): string {
  const [first, last] = [cities[0], cities.at(-1)];
  const way =
    cities.length === 1
      ? `in ${first?.name}`
      : first?.id === last?.id
        ? `from ${first?.name} and back`
        : `from ${first?.name} to ${last?.name}`;
  return capitalised(length ? `${counted(length, "day")} ${way}` : way);
}

/** Where the trip led, and when. */
function firstWords(cities: City[], start: string | null, length: number | null): string {
  const when = start ? `In ${formatDate(start.slice(0, 7))}, this` : "This";
  const countries = new Set(cities.flatMap(({ country }) => country ?? []));
  const names = inARow([...new Set(cities.map(({ name }) => name))]);
  const where =
    cities.length === 1
      ? `to ${names}`
      : `through ${counted(cities.length, "city", "cities")}${countries.size > 1 ? ` in ${counted(countries.size, "country", "countries")}` : ""}: ${names}`;
  const way = cities.slice(1).reduce((sum, city, i) => sum + distanceBetween(cities[i] as City, city), 0);
  const facts = [length && counted(length, "day"), way > 0 && `about ${kilometres(way)}`].filter(Boolean);
  return `${when} trip led ${where}.${facts.length > 0 ? ` It took ${inARow(facts as string[])}.` : ""}`;
}

/** The sentence that begins a chapter. */
function leadTo({ city, start, end }: Stop, before: Stop | undefined, i: number, count: number): string {
  const days = daysIn({ start, end });
  const nights = days && days > 1 ? `, for ${counted(days - 1, "night")}` : "";
  if (!before) {
    const when = start ? ` ${start.length === 10 ? "on" : "in"} ${formatDate(start)}` : "";
    return `It began in ${city.name}${when}${nights}.`;
  }
  const way = distanceBetween(before.city, city);
  // Nobody has gone anywhere.
  if (way < 1) return `It stayed in ${city.name}${nights}.`;
  if (i === count - 1) return `The last stop was ${city.name}, ${kilometres(way)} from ${before.city.name}${nights}.`;
  const [further, then, next] = [
    `${kilometres(way)} further on came ${city.name}${nights}.`,
    `Then came ${city.name}, another ${kilometres(way)} away${nights}.`,
    `The next stop was ${city.name}, after ${kilometres(way)}${nights}.`,
  ];
  return [further, then, next][(i - 1) % 3] as string;
}

/** The stops with the most stars, unless they all have as many or nobody has given any. */
function mostStars(stops: Stop[]): Stop[] {
  const most = Math.max(...stops.map(({ rating }) => rating ?? 0));
  const best = stops.filter(({ rating }) => rating === most);
  return best.length < stops.length ? best : [];
}

const SENTENCES = new Intl.Segmenter("en", { granularity: "sentence" });
/** So that another sentence can follow. Every script has its own full stops, and an emoji does without. */
const ended = (text: string) =>
  /(?:[\p{Sentence_Terminal}\p{Pe}\p{Pf}\p{Emoji_Presentation}…:;"']|\uFE0F)$/u.test(text) ? text : `${text}.`;

function sentencesIn(text: string): string[] {
  return [...SENTENCES.segment(text)]
    .map(({ segment }) => segment.trim())
    .filter(Boolean)
    .map(ended);
}

const paragraphsOf = (note: string) =>
  note
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map(ended)
    .join("\n\n");
