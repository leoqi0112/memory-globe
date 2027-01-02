import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { StatusMark } from "@/features/atlas/status-mark";
import { MARKS, PICTURES, type Shape, tokenOf } from "@/features/globe/marks";

/** The colours of the app, and after them those that are different for someone who has asked for more contrast. */
const [usual, stronger] = readFileSync("app/globals.css", "utf8")
  .split("@media (prefers-contrast: more)")
  .map((css) => [...css.matchAll(/--color-([a-z-]+): #([0-9a-f]{6});/g)].map(([, name = "", hex = ""]) => [name, hex]));
const theme = new Map(usual as [string, string][]);
const strongTheme = new Map([...theme, ...(stronger as [string, string][])]);
const all = [false, true].flatMap((visited) =>
  [false, true].flatMap((wished) => [false, true].map((planned) => ({ visited, wished, planned }))),
);

/** How light one of the app's colours is, from 0 to 1, the way the eye takes it. */
function lightness(name: string, colours: typeof theme) {
  const hex = colours.get(name);
  if (!hex) throw new Error(`The app has no colour called ${name}.`);
  const [red = 0, green = 0, blue = 0] = [0, 2, 4].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
/** From 1, where nothing can be told apart, to 21 for black and white. */
function contrast(one: string, other: string, colours = theme) {
  const [dark = 0, light = 0] = [lightness(one, colours), lightness(other, colours)].toSorted((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

describe("the mark of a city", () => {
  it("only has colours of the app", () => {
    const shapes: Shape[] = [...Object.values(PICTURES), ...Object.values(MARKS)].flat();
    const colours = shapes.flatMap(({ fill, stroke }) => [fill ?? [], stroke ?? []].flat());
    expect(colours.length).toBeGreaterThan(30);
    expect(colours.filter((colour) => !theme.has(colour))).toEqual([]);
  });

  it("tells what has happened there", () => {
    expect(all.map(tokenOf)).toEqual([
      ...["blank", "planned", "wished", "wished"],
      ...["visited", "visited", "wished-and-visited", "wished-and-visited"],
    ]);
  });

  it("has another shape for each of them, so that nobody has to tell the colours apart", () => {
    for (const pictures of [MARKS, PICTURES]) {
      const { visited, wished, planned, blank, ...others } = pictures;
      const marks: Shape[][] = [visited, wished, planned, blank, others["wished-and-visited"]];
      const shapeOf = ({ path, fill, stroke }: Shape) => [path, fill && "full", stroke && "open"].join();
      expect(new Set(marks.map((mark) => mark.map(shapeOf).join("; "))).size).toBe(5);
    }
  });

  it("is the same on the server and in every browser, because its numbers are short", () => {
    for (const status of all) {
      const token = renderToStaticMarkup(<StatusMark {...status} />);
      const numbers = [...token.matchAll(/ d="([^"]+)"/g)].flatMap(([, value]) => value?.match(/[\d.]+/g) ?? []);
      expect(numbers.length).toBeGreaterThan(5);
      expect(numbers.filter((number) => number.length > 5)).toEqual([]);
    }
  });
});

describe("the colours of the app", () => {
  it("let everyone read what stands on the windows, the buttons and the chosen rows", () => {
    for (const ground of ["ink", "panel", "raised"])
      for (const letters of ["paper", "muted", "faint", "route", "notice"])
        expect(contrast(letters, ground), `${letters} on ${ground}`).toBeGreaterThan(4.5);
    expect(contrast("ink", "paper")).toBeGreaterThan(4.5);
  });

  it("let everyone see the marks, on a dark window as well as on a white switch", () => {
    for (const ground of ["panel", "raised", "paper"]) expect(contrast("visited", ground), ground).toBeGreaterThan(3);
  });

  it("stand out more for someone who has asked for that, and so do the lines", () => {
    for (const ground of ["ink", "panel", "raised"]) {
      for (const letters of ["paper", "muted", "faint"])
        expect(contrast(letters, ground, strongTheme), `${letters} on ${ground}`).toBeGreaterThan(7);
      expect(contrast("line", ground, strongTheme), ground).toBeGreaterThan(3);
    }
  });
});
