import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { StatusMark, TokenPaints } from "@/features/atlas/status-mark";
import { type Shape, TOKENS, tokenOf } from "@/features/globe/marks";

const theme = new Set(
  [...readFileSync("app/globals.css", "utf8").matchAll(/--color-([a-z-]+): #/g)].map(([, name]) => name),
);
const all = [false, true].flatMap((visited) =>
  [false, true].flatMap((wished) => [false, true].map((planned) => ({ visited, wished, planned }))),
);

describe("the token of a city", () => {
  it("only has colours of the app", () => {
    const paints = (Object.values(TOKENS) as Shape[][]).flat().flatMap(({ fill, stroke }) => [fill, stroke]);
    const colours = paints.flatMap((paint) => paint ?? []).flat();
    expect(colours.length).toBeGreaterThan(30);
    expect(colours.filter((colour) => !theme.has(colour))).toEqual([]);
  });

  it("tells what has happened there", () => {
    expect(all.map(tokenOf)).toEqual([
      ...["blank", "planned", "wished", "wished"],
      ...["visited", "visited", "wished-and-visited", "wished-and-visited"],
    ]);
  });

  it("finds everything on the page that it is painted with", () => {
    const paints = renderToStaticMarkup(<TokenPaints />);
    const defined = new Set([...paints.matchAll(/id="([^"]+)"/g)].map(([, id]) => id));
    for (const status of all) {
      const token = renderToStaticMarkup(<StatusMark {...status} />);
      const used = [...token.matchAll(/url\(#([^)]+)\)/g)].map(([, id]) => id);
      expect(used.length, JSON.stringify(status)).toBeGreaterThan(0);
      expect(used.filter((id) => !defined.has(id))).toEqual([]);
    }
  });

  it("is the same on the server and in every browser, because its shapes and its light are rounded", () => {
    for (const status of all) {
      const token = renderToStaticMarkup(<StatusMark {...status} />);
      const numbers = [...token.matchAll(/ (?:d|opacity)="([^"]+)"/g)].flatMap(
        ([, value]) => value?.match(/\.\d+/g) ?? [],
      );
      expect(numbers.length).toBeGreaterThan(5);
      expect(numbers.filter((number) => number.length > 4)).toEqual([]);
    }
  });
});
