import type { Work } from "@/culture/culture-source";
import { DOSSIERS } from "@/data/dossiers";
import { IDEAS, IDEAS_ANYWHERE, type Idea } from "@/data/ideas";
import { type City, distanceBetween } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import { type Activity, INTERESTS, type Interest, type Pace, TIMES, type Time } from "@/domain/plan";
import type { PlanDraft, PlanRequest } from "./architect";
import { capitalised, counted, inARow, kilometres } from "./wording";

/** When there is something to do. Two things, three or four a day. */
const HOURS: Record<Pace, Time[][]> = {
  slow: [["morning", "afternoon"], ["evening"]],
  steady: [["morning"], ["afternoon"], ["evening"]],
  full: [["morning"], ["afternoon"], ["afternoon"], ["evening"]],
};

/** What each interest is called in a sentence. */
const CALLED: Record<Interest, string[]> = {
  ...{ food: ["food"], history: ["history"], art: ["art"], buildings: ["architecture"], nature: ["nature"] },
  ...{ markets: ["markets"], nights: ["nightlife"], stories: ["books", "films"] },
};

/** Up to here, there is time for something else before leaving, and from here on, the way takes the whole day. In km. */
const SHORT_WAY = 400;
const LONG_WAY = 4000;

/**
 * A plan that is put together by a few fixed rules from the ideas in the app. It takes the place of the one by Claude
 * where there is no access to it, and it is always called a sample. It cannot read, so the notes make no difference.
 */
export function samplePlan(request: PlanRequest, worksIn: (city: City) => Work[]): PlanDraft {
  const { stops, days, pace, interests } = request;
  const order = request.mayReorder ? shorterWay(stops) : stops.map((_, i) => i);
  const route = order.map((i) => stops[i] as City);
  const lengths = shareOut(days, route);
  /** One for each city, so that a trip that comes back there does not do the same again. */
  const stocks = new Map<CityId, Stock>();
  const used = new Set<string>();
  const plan: PlanDraft["days"] = [];

  for (const [i, city] of route.entries()) {
    const stock = stocks.get(city.id) ?? { ...stockOf(city, interests.includes("stories") ? worksIn(city) : []), used };
    stocks.set(city.id, stock);
    const before = route[i - 1];
    for (let night = 0; night < (lengths[i] as number); night++) {
      const isArrival = night === 0 && before?.id !== city.id;
      const { title, activities } = isArrival ? arrival(before, city, stock, request) : ordinaryDay(stock, request);
      plan.push({ day: plan.length + 1, stop: (order[i] as number) + 1, title, activities });
    }
  }

  const wanted = INTERESTS.filter((interest) => interests.includes(interest)).flatMap((interest) => CALLED[interest]);
  const eye = wanted.length > 0 ? `, and an eye for ${inARow(wanted)}` : "";
  const saved = lengthOf(stops) - lengthOf(route);
  const summary = [
    `${capitalised(counted(days, "day"))} in ${inARow(route.map(({ name }) => name))}, with ${counted(HOURS[pace].length, "thing")} to do on most of them${eye}.`,
    route.length > 1 && `From the first city to the last it is about ${kilometres(lengthOf(route))}.`,
    saved > 0 && `In the order you had, it would be ${kilometres(saved)} more.`,
  ];
  // Without a title, the trip keeps the name it has.
  return { days: plan, title: "", summary: summary.filter(Boolean).join(" ") };
}

const lengthOf = (route: City[]) =>
  route.slice(1).reduce((sum, city, i) => sum + distanceBetween(route[i] as City, city), 0);

/** Another order with a shorter way, if there is one. It begins at the same city, and a round trip ends there too. */
function shorterWay(stops: City[]): number[] {
  const wayOf = (order: number[]) => lengthOf(order.map((i) => stops[i] as City));
  const isRound = stops.length > 2 && stops[0]?.id === stops.at(-1)?.id;
  const end = isRound ? stops.length - 1 : stops.length;
  let best = stops.map((_, i) => i);
  // Turns one part of the way around after another, for as long as that makes it shorter.
  for (let isBetter = true; isBetter; ) {
    isBetter = false;
    for (let from = 1; from < end; from++)
      for (let to = from + 1; to < end; to++) {
        const next = [...best.slice(0, from), ...best.slice(from, to + 1).reverse(), ...best.slice(to + 1)];
        if (wayOf(next) >= wayOf(best) - 1) continue;
        best = next;
        isBetter = true;
      }
  }
  return best;
}

/** As many days for every stop. Those that are left over go where the way there is the longest, because it takes one. */
function shareOut(days: number, route: City[]): number[] {
  const ways = route.map((city, i) => (i === 0 ? 0 : distanceBetween(route[i - 1] as City, city)));
  const longest = [...ways.keys()].toSorted((a, b) => (ways[b] as number) - (ways[a] as number));
  const extra = new Set(longest.slice(0, days % route.length));
  return route.map((_, i) => Math.floor(days / route.length) + (extra.has(i) ? 1 : 0));
}

/** One of the ideas for a city. A day is not called after something to eat, to read or to watch. */
type Choice = Idea & { kind: "sight" | "other" | "meal" | "work" };
type Stock = {
  city: City;
  /** What is still to do there: what there is only in this city, and what there is anywhere. */
  own: Choice[];
  anywhere: Choice[];
  isKnown: boolean;
  /** The texts of all that the plan already has, in any city. */
  used: Set<string>;
};

function stockOf(city: City, works: Work[]): Omit<Stock, "used"> {
  const known = IDEAS.get(city.id);
  const all = (kind: Choice["kind"], ideas: Idea[] = []) => ideas.map((idea) => ({ ...idea, kind }));
  const own = [
    ...[...all("sight", known?.sights), ...all("other", known?.others)],
    ...[...all("work", fromWorks(works)), ...all("meal", known?.meals)],
  ];
  return { city, own, anywhere: all("other", IDEAS_ANYWHERE), isKnown: known !== undefined };
}

/** A book and a film that belong to the city. */
function fromWorks(works: Work[]): Idea[] {
  const [book, film] = [works.find(({ kind }) => kind === "book"), works.find(({ kind }) => kind === "film")];
  const idea = (time: Time, name: string, text: string): Idea => ({
    ...{ time, interests: ["stories"], name, text, place: null },
  });
  return [
    ...(book ? [idea("afternoon", book.title, `The first chapter of ${book.title} by ${book.maker}, in a café.`)] : []),
    ...(film
      ? [idea("evening", film.title, `${film.title} by ${film.maker} from ${film.year}, before you sleep.`)]
      : []),
  ];
}

/** Takes the best one of these ideas out of the stock. `today` is what the day has already been about. */
function take(stock: Stock, from: Choice[], interests: Interest[], today: Interest[] = []): Choice | null {
  const scoreOf = (idea: Choice) => {
    const matches = idea.interests.filter((interest) => interests.includes(interest)).length;
    const isRepeated = idea.interests.slice(0, 1).some((interest) => today.includes(interest));
    // What nobody should miss counts a little more than something that suits them, but less than what suits them twice.
    const worth = (matches > 0 ? matches + 1 : 0) + (idea.kind === "sight" ? 2.2 : 0) - (isRepeated ? 1 : 0);
    // Only once nothing else is left does another city get the same.
    return stock.used.has(idea.text) ? worth - 100 : worth;
  };
  // The first one of several that are as good.
  const [best] = from.toSorted((a, b) => scoreOf(b) - scoreOf(a));
  if (!best) return null;
  stock.own = stock.own.filter((idea) => idea !== best);
  stock.anywhere = stock.anywhere.filter((idea) => idea !== best);
  stock.used.add(best.text);
  return best;
}

type Planned = { title: string; activities: Activity[] };

const activityOf = ({ time, text, place }: Idea): Activity => ({ time, text, place });

function ordinaryDay(stock: Stock, { pace, interests }: PlanRequest): Planned {
  const ideas: Choice[] = [];
  for (const times of HOURS[pace]) {
    const today = ideas.flatMap((idea) => idea.interests.slice(0, 1));
    const at = (choices: Choice[]) => choices.filter(({ time }) => times.includes(time));
    // Where there is so much of its own, what there is anywhere only comes in when a day would be almost empty.
    const isEnough = stock.isKnown && ideas.length > 1;
    const idea =
      take(stock, at(stock.own), interests, today) ??
      (isEnough ? null : take(stock, at(stock.anywhere), interests, today));
    if (idea) ideas.push(idea);
  }
  if (ideas.length === 0)
    return {
      title: "A day without a plan",
      activities: [
        { time: "morning", text: `Nothing at all. Go back to where ${stock.city.name} was best.`, place: null },
      ],
    };
  // Lunch comes before anything else that there is to do in the afternoon.
  const rank = ({ time, kind }: Choice) => 2 * TIMES.indexOf(time) + (kind === "meal" ? 0 : 1);
  const sorted = ideas.toSorted((a, b) => rank(a) - rank(b));
  const places = sorted.filter(({ kind }) => kind === "sight" || kind === "other");
  return {
    title: capitalised(inARow((places.length > 0 ? places : sorted).slice(0, 2).map(({ name }) => name))),
    activities: sorted.map(activityOf),
  };
}

/** The first day in a city, most of which goes into getting there. */
function arrival(from: City | undefined, city: City, stock: Stock, { pace, interests }: PlanRequest): Planned {
  // Nobody wants to do much more than eat then.
  const isMeal = ({ time, interests: [...about] }: Choice) => time === "evening" && about.includes("food");
  const dinner =
    take(stock, stock.own.filter(isMeal), interests) ?? take(stock, stock.anywhere.filter(isMeal), interests);
  const evening = dinner ? [activityOf(dinner)] : [];
  if (!from) {
    const stay = DOSSIERS.get(city.id)?.stays.at(-1);
    const text = stay ? `Arrive and settle in, for example at ${stay.name}.` : "Arrive and settle in.";
    // Whatever a plan names is looked for in its city anyway.
    const place = stay ? (stay.mapQuery ?? stay.name).replace(`, ${city.name}`, "") : null;
    return { title: `Arrival in ${city.name}`, activities: [{ time: "afternoon", text, place }, ...evening] };
  }
  const way = distanceBetween(from, city);
  const time =
    way < SHORT_WAY
      ? "so there is time for a slow morning first."
      : way < LONG_WAY
        ? "which takes half a day from door to door."
        : "which takes the whole day.";
  const isLeft = way < LONG_WAY && pace !== "slow";
  const idea = isLeft
    ? take(
        stock,
        stock.own.filter((choice) => choice.time === "afternoon"),
        interests,
      )
    : null;
  return {
    title: `From ${from.name} to ${city.name}`,
    activities: [
      { time: "morning", text: `From ${from.name} it is about ${kilometres(way)}, ${time}`, place: null },
      ...(idea ? [activityOf(idea)] : []),
      ...evening,
    ],
  };
}
