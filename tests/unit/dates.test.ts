import { describe, expect, it, test } from "vitest";
import { datesInOrder, formatDate, formatDateRange, PartialDate, yearOf } from "@/domain/dates";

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
