import { describe, expect, it, test } from "vitest";
import {
  canOverlap,
  type DateFields,
  datesInOrder,
  daysIn,
  daysLater,
  formatDate,
  formatDateRange,
  PartialDate,
  readStay,
  today,
  toFields,
  yearOf,
  yearsOf,
} from "@/domain/dates";

test("the suite runs behind UTC, where naive date handling breaks", () => {
  expect(new Date(2024, 0, 1).getTimezoneOffset()).toBe(480);
  expect(new Date("2024-01-01").getFullYear()).toBe(2023);
});

describe("PartialDate", () => {
  it.each(["2024", "2024-10", "2024-10-17", "2024-02-29", "1900", "2100-12-31"])("accepts %s", (value) => {
    expect(PartialDate.safeParse(value).success).toBe(true);
  });

  it.each([
    "",
    "24",
    "0204",
    "20204",
    "2024-13",
    "2024-00",
    "2024-1",
    "2023-02-29",
    "2024-04-31",
    "2024-10-00",
    "2024-10-17T00:00:00Z",
    "17-10-2024",
    " 2024",
    "2024\n",
    "2101",
  ])("rejects %j", (value) => {
    expect(PartialDate.safeParse(value).success).toBe(false);
  });
});

test("the year comes from the text, whatever the time zone", () => {
  expect(yearOf("2024-01-01")).toBe(2024);
  expect(yearOf("2024-12-31")).toBe(2024);
  expect(yearOf("2024")).toBe(2024);
});

describe("datesInOrder", () => {
  it.each([
    ["2024-10-04", "2024-10-07", true],
    ["2024-10-04", "2024-10-04", true],
    ["2023-12-29", "2024-01-03", true],
    ["2024-10-17", "2024-10", true],
    ["2024-10", "2024-10-01", true],
    ["2024-10", "2024", true],
    ["2024-10-07", "2024-10-04", false],
    ["2024-10", "2024-09-30", false],
    ["2024", "2023-12-31", false],
    ["2024", null, true],
    [null, null, true],
    [null, "2024", false],
  ])("%s to %s: %s", (start, end, expected) => {
    expect(datesInOrder({ start, end })).toBe(expected);
  });
});

describe("two stays", () => {
  const stay = (start: string | null, end: string | null = null) => ({ start, end });
  it.each([
    ["one within the other", stay("2024-10-04", "2024-10-21"), stay("2024-10-07", "2024-10-11"), true],
    ["the end of one on the first day of the other", stay("2024-10-04", "2024-10-07"), stay("2024-10-07"), true],
    ["one after the other", stay("2024-10-04", "2024-10-06"), stay("2024-10-07"), false],
    ["only the month known", stay("2024-10-04", "2024-10-21"), stay("2024-10"), true],
    ["only another month known", stay("2024-10-04", "2024-10-21"), stay("2024-11"), false],
    ["over New Year", stay("2023-12-29", "2024-01-03"), stay("2024"), true],
    ["one without a date", stay(null), stay("2024"), false],
  ])("can have been at the same time or not: %s", (_, a, b, expected) => {
    expect(canOverlap(a, b)).toBe(expected);
    expect(canOverlap(b, a)).toBe(expected);
  });

  it("belong to every year that they touch", () => {
    expect(yearsOf(stay("2024-10"))).toEqual([2024]);
    expect(yearsOf(stay("2023-12-29", "2024-01-03"))).toEqual([2023, 2024]);
    expect(yearsOf(stay("2015", "2018-02"))).toEqual([2015, 2016, 2017, 2018]);
    expect(yearsOf(stay(null))).toEqual([]);
  });
});

describe("formatting", () => {
  it.each([
    ["2024", "2024"],
    ["2024-10", "October 2024"],
    ["2024-01-01", "1 January 2024"],
  ])("writes %s as %s", (date, expected) => {
    expect(formatDate(date)).toBe(expected);
  });

  it.each([
    ["2024-10-04", "2024-10-07", "4–7 October 2024"],
    ["2024-09-28", "2024-10-02", "28 September–2 October 2024"],
    ["2023-12-29", "2024-01-03", "29 December 2023–3 January 2024"],
    ["2027-04", "2027-05", "April–May 2027"],
    ["2024", "2025", "2024–2025"],
    ["2024-10", "2025", "October 2024–2025"],
    ["2024-10-04", "2024-10-04", "4 October 2024"],
    ["2024-10-04", null, "4 October 2024"],
  ])("writes %s to %s as %s", (start, end, expected) => {
    // The space around the dash is the platform's choice and differs between browsers.
    expect(formatDateRange(start, end).replace(/\s*–\s*/g, "–")).toBe(expected);
  });
});

test("today is the day where the person is, not the one in Greenwich", () => {
  expect(today(new Date("2026-12-31T05:00:00Z"))).toBe("2026-12-30");
  expect(today(new Date("2026-03-02T20:00:00Z"))).toBe("2026-03-02");
});

describe("dates that someone fills in", () => {
  const TODAY = "2026-12-30";
  /** Written as day/month/year, where each part can be missing. */
  const fields = (text: string): DateFields => {
    const [day = "", month = "", year = ""] = text.split("/");
    return { day, month, year };
  };

  it.each([
    ["//", "//", null, null],
    ["//2024", "//", "2024", null],
    ["/10/2024", "//", "2024-10", null],
    ["5/10/2024", "07/10/2024", "2024-10-05", "2024-10-07"],
    ["29/02/2024", "//2024", "2024-02-29", "2024"],
    ["30/12/2026", "//", "2026-12-30", null],
    ["/12/2026", "//", "2026-12", null],
    ["29/12/2026", "3/01/2027", "2026-12-29", "2027-01-03"],
  ])("reads %s to %s", (from, until, start, end) => {
    expect(readStay(fields(from), fields(until), TODAY)).toEqual({ start, end });
  });

  it.each([
    ["5//2024", "//", "from", "Choose the month as well, or leave out the day."],
    ["5//", "//", "from", "Choose the month as well, or leave out the day."],
    ["/10/", "//", "from", "Add the year."],
    ["//24", "//", "from", "Write the year with four digits."],
    ["//1850", "//", "from", "The year has to be between 1900 and 2100."],
    ["31/04/2024", "//", "from", "April 2024 has no day 31."],
    ["0/04/2024", "//", "from", "April 2024 has no day 0."],
    ["29/02/2023", "//", "from", "February 2023 has no day 29."],
    ["31/12/2026", "//", "from", "This date is still to come."],
    ["//2027", "//", "from", "This date is still to come."],
    ["//", "//2024", "from", "Fill in when it began, too."],
    ["//2024", "5//2024", "until", "Choose the month as well, or leave out the day."],
    ["//2024", "//2023", "until", "It cannot end before it began."],
    ["7/10/2024", "5/10/2024", "until", "It cannot end before it began."],
  ])("says what is wrong with %s to %s", (from, until, at, problem) => {
    expect(readStay(fields(from), fields(until), TODAY)).toEqual({ at, problem });
  });

  it.each([null, "2024", "2024-10", "2024-10-05"])("shows %s in the fields it came from", (date) => {
    expect(readStay(toFields(date), toFields(null), TODAY)).toEqual({ start: date, end: null });
  });
});

test("days are counted across months, leap years and the change to summer time", () => {
  expect(daysLater("2024-02-28", 2)).toBe("2024-03-01");
  expect(daysLater("2026-03-07", 2)).toBe("2026-03-09");
  expect(daysLater("2024-12-31", 0)).toBe("2024-12-31");
  expect(daysIn({ start: "2024-10-04", end: "2024-10-21" })).toBe(18);
  expect(daysIn({ start: "2026-03-07", end: "2026-03-09" })).toBe(3);
  expect(daysIn({ start: "2024-10-04", end: "2024-10-04" })).toBe(1);
});

test("days cannot be counted from a date that is not known to the day, nor beyond the last year", () => {
  expect(daysLater("2024-02", 2)).toBeNull();
  expect(daysLater("2100-12-31", 1)).toBeNull();
  for (const stay of [
    { start: "2024-10-04", end: null },
    { start: "2024-10", end: "2024-10-21" },
    { start: null, end: null },
  ])
    expect(daysIn(stay)).toBeNull();
});
