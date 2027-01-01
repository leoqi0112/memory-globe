import { z } from "zod";

/**
 * A calendar date known to the year, month or day: "2024", "2024-10" or "2024-10-17".
 *
 * Kept as text on purpose. Passing "2024-01-01" through a JavaScript Date moves it to 2023 in American time zones,
 * which would put a visit in the wrong year.
 */
export const PartialDate = z.string().refine(isPartialDate, "Not a date such as 2024, 2024-10 or 2024-10-17");
export type PartialDate = z.infer<typeof PartialDate>;

const FIRST_YEAR = 1900;
const LAST_YEAR = 2100;
const LOCALE = "en-GB";

function isPartialDate(value: string): boolean {
  const match = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2] ?? 1), Number(match[3] ?? 1)];
  if (year < FIRST_YEAR || year > LAST_YEAR || month < 1 || month > 12) return false;
  return day >= 1 && day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function yearOf(date: PartialDate): number {
  return Number(date.slice(0, 4));
}

/** When someone was somewhere, as far as it is known. */
export type Stay = { start: PartialDate | null; end: PartialDate | null };

/** Whether a date is certainly before another one. */
function isBefore(date: PartialDate, other: PartialDate): boolean {
  const known = Math.min(date.length, other.length);
  return date.slice(0, known) < other.slice(0, known);
}

/** False when there is an end without a start, or an end that is certainly before the start. */
export function datesInOrder({ start, end }: Stay): boolean {
  if (end === null) return true;
  return start !== null && !isBefore(end, start);
}

/** Whether two stays can have been at the same time. Nobody can tell when one of them has no date. */
export function canOverlap(a: Stay, b: Stay): boolean {
  if (a.start === null || b.start === null) return false;
  return !isBefore(a.end ?? a.start, b.start) && !isBefore(b.end ?? b.start, a.start);
}

/** Every year in which a stay fell, so both of them when it lasted over New Year. */
export function yearsOf({ start, end }: Stay): number[] {
  if (start === null) return [];
  const first = yearOf(start);
  return Array.from({ length: yearOf(end ?? start) - first + 1 }, (_, i) => first + i);
}

export const DATES_OUT_OF_ORDER = { path: ["end"], message: "The end needs a start and must not come before it" };

const FORMATS: Record<number, Intl.DateTimeFormat> = {
  4: new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", year: "numeric" }),
  7: new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", year: "numeric", month: "long" }),
  10: new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" }),
};

function toUtc(date: PartialDate): number {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

const DAY = 24 * 60 * 60 * 1000;

/** The date so many days later. Null when it is not known to the day, or when that is beyond the last year. */
export function daysLater(date: PartialDate, days: number): PartialDate | null {
  if (date.length !== 10) return null;
  const later = new Date(toUtc(date) + days * DAY).toISOString().slice(0, 10);
  return isPartialDate(later) ? later : null;
}

/** How many days a stay lasts, with its first and its last. Null when it is not known to the day. */
export function daysIn({ start, end }: Stay): number | null {
  if (start?.length !== 10 || end?.length !== 10) return null;
  return Math.round((toUtc(end) - toUtc(start)) / DAY) + 1;
}

/** The day it is where the person is, which may differ from the one in Greenwich. */
export function today(now = new Date()): PartialDate {
  const [year, month, day] = [now.getFullYear(), now.getMonth() + 1, now.getDate()];
  return [year, month, day].map((part) => String(part).padStart(2, "0")).join("-");
}

/** A date the way someone fills it in. The month is "01" to "12", and any field can be empty. */
export type DateFields = { day: string; month: string; year: string };

export function toFields(date: PartialDate | null): DateFields {
  const [year = "", month = "", day = ""] = (date ?? "").split("-");
  return { day: day.replace(/^0/, ""), month, year };
}

export type Problem = { problem: string; at: "from" | "until" };

/** The dates of a visit or a trip from what someone has filled in, or what is still wrong with it. */
export function readStay(from: DateFields, until: DateFields, latest = today()): Stay | Problem {
  const [start, end] = [readFields(from), readFields(until)];
  if (start.problem) return { problem: start.problem, at: "from" };
  if (start.date && start.date > latest) return { problem: "This date is still to come.", at: "from" };
  if (end.problem) return { problem: end.problem, at: "until" };
  if (end.date && !start.date) return { problem: "Fill in when it began, too.", at: "from" };
  const stay = { start: start.date, end: end.date };
  return datesInOrder(stay) ? stay : { problem: "It cannot end before it began.", at: "until" };
}

/** Neither a date nor a problem when all fields are empty. */
function readFields({ day, month, year }: DateFields): { date: PartialDate | null; problem: string | null } {
  const wrong = (problem: string) => ({ date: null, problem });
  if (!day && !month && !year) return { date: null, problem: null };
  if (day && !month) return wrong("Choose the month as well, or leave out the day.");
  if (!year) return wrong("Add the year.");
  if (!/^\d{4}$/.test(year)) return wrong("Write the year with four digits.");
  if (Number(year) < FIRST_YEAR || Number(year) > LAST_YEAR)
    return wrong(`The year has to be between ${FIRST_YEAR} and ${LAST_YEAR}.`);
  const date = [year, month, day ? day.padStart(2, "0") : ""].filter(Boolean).join("-");
  return isPartialDate(date)
    ? { date, problem: null }
    : wrong(`${formatDate(`${year}-${month}`)} has no day ${Number(day)}.`);
}

export function formatDate(date: PartialDate): string {
  return FORMATS[date.length]?.format(toUtc(date)) ?? date;
}

export function formatDateRange(start: PartialDate, end: PartialDate | null): string {
  if (end === null || end === start) return formatDate(start);
  if (end.length !== start.length) return `${formatDate(start)} – ${formatDate(end)}`;
  return FORMATS[start.length]?.formatRange(toUtc(start), toUtc(end)) ?? `${start} – ${end}`;
}
