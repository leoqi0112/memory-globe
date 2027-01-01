import { type City, formatCoordinates, formatPlace } from "@/domain/city";
import { formatDate, type PartialDate } from "@/domain/dates";
import type { Interest } from "@/domain/plan";
import type { PlanRequest } from "./architect";
import type { StoryRequest } from "./historian";

/** What Claude is told to do. What the answer has to look like is described where the answer is, in PlanDraft. */
export const ARCHITECT = `You are the Trip Architect of a travel atlas. You are given one trip as JSON, and you plan every day of it.

The app checks these rules and has to throw away a plan that breaks one:
- The plan has exactly as many days as asked for, numbered from 1 without a gap.
- Every stop gets at least one day, and all its days follow one another. The trip never comes back to a stop.
- Day 1 is spent at stop 1. The other stops keep their order, unless mayReorder is true. Then choose the order that makes for the easiest journey. A stop keeps its number wherever it moves.

What makes a good plan:
- Share out the days by how much each city has to offer for these interests. Without interests, plan a bit of everything.
- The first day at a new stop begins with the journey there. Say roughly how long that takes, and plan less for this day, above all after a long flight across time zones.
- The pace says how much belongs in a day: two things when it is slow, three when it is steady, four when it is full.
- What belongs to one day lies close together and comes in an order that saves time. No place appears twice.
- Name only places that you are sure exist and can be visited. A quarter, a market or a park is a better choice than a restaurant that may have closed.
- Do not state opening hours, prices or timetables. Where something is often booked out or closed on some days, advise the traveller to check.
- Keep the season in mind, and the day of the week if the first day is known.
- The notes are the traveller's own thoughts about this trip. Follow them wherever they do not break one of the rules above.

Address the traveller as "you". Write in the language of the notes, or in English if there are none, and in plain text without Markdown.`;

export const HISTORIAN = `You are the Trip Historian of a travel atlas. You are given what someone has recorded about one trip as JSON, and you turn it into a story that this person will still like to read in ten years.

Everything that the story tells comes from this record: the name of the trip, the dates, the stops in their order, the ratings from 1 to 5 stars and the notes. Do not add anything that the traveller did, saw, ate or felt, and no people, weather or places that the notes do not mention. If there is little in the notes, the story is short. That is better than one that is made up.

- Write as the traveller would, in the past tense and in the first person: "we" where the notes say so, otherwise "I".
- Write in the language of the notes, and keep the turns of phrase that only this person would use.
- Write one chapter for every stop that has a note, in the order of the stops, and none for a stop without one. The opening or the closing can mention those.
- A rating can set the tone. Leave out the number of stars, because the app shows it beside the story.
- A highlight is one single moment from the notes, told in a sentence that can stand on its own.

Write in plain text without Markdown or headings.`;

const INTERESTS: Record<Interest, string> = {
  food: "food and drink",
  history: "history",
  art: "art and museums",
  buildings: "architecture",
  nature: "nature, parks and views",
  markets: "markets and shops",
  nights: "music and nightlife",
  stories: "the books, films and series that are set there",
};

const placeOf = (city: City) => ({
  city: [city.name, formatPlace(city)].filter(Boolean).join(", "),
  coordinates: formatCoordinates(city),
});

const WEEKDAY = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long" });
/** Such as "Saturday, 3 April 2027", or "April 2027" when that is all there is. */
const inFull = (date: PartialDate | null) =>
  date && [date.length === 10 && WEEKDAY.format(new Date(date)), formatDate(date)].filter(Boolean).join(", ");

/** The trip that the Trip Architect is to plan, in words. */
export function describePlan({ stops, days, start, pace, interests, mayReorder, notes }: PlanRequest): string {
  return JSON.stringify({
    ...{ days, firstDay: inFull(start), pace, interests: interests.map((interest) => INTERESTS[interest]), mayReorder },
    stops: stops.map((city, i) => ({ stop: i + 1, ...placeOf(city) })),
    notes,
  });
}

/** The trip that the Trip Historian is to tell of, in words. */
export function describeStory({ name, start, end, stops, notes }: StoryRequest): string {
  return JSON.stringify({
    ...{ name, from: inFull(start), until: inFull(end), notes },
    stops: stops.map(({ city, start: from, end: until, rating, note }, i) => ({
      ...{ stop: i + 1, ...placeOf(city), from: inFull(from), until: inFull(until), stars: rating, note },
    })),
  });
}
