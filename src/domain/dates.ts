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

/** False when there is an end without a start, or an end that is certainly before the start. */
export function datesInOrder({ start, end }: { start: PartialDate | null; end: PartialDate | null }): boolean {
  if (end === null) return true;
  if (start === null) return false;
  const known = Math.min(start.length, end.length);
  return start.slice(0, known) <= end.slice(0, known);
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

export function formatDate(date: PartialDate): string {
  return FORMATS[date.length]?.format(toUtc(date)) ?? date;
}

export function formatDateRange(start: PartialDate, end: PartialDate | null): string {
  if (end === null || end === start) return formatDate(start);
  if (end.length !== start.length) return `${formatDate(start)} – ${formatDate(end)}`;
  return FORMATS[start.length]?.formatRange(toUtc(start), toUtc(end)) ?? `${start} – ${end}`;
}
