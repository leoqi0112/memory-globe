import type { StyleSpecification } from "maplibre-gl";
import { besideToken, FONT, LETTERS, LINE_HEIGHT, SECOND_LINE } from "./names";
import { readColour } from "./shader-layer";

/**
 * The tokens of the cities and their names. The Earth and the routes below them are layers of our own. `colour` looks up
 * one of the app's colours.
 */
export function mapStyle(colour: (name: string) => string): StyleSpecification {
  const [red, green, blue] = readColour(colour("ink")).map((part) => 255 * part) as [number, number, number];
  return {
    version: 8,
    projection: { type: "globe" },
    sources: { cities: { type: "geojson", data: { type: "FeatureCollection", features: [] } } },
    layers: [
      {
        id: "chosen",
        type: "symbol",
        source: "cities",
        filter: ["get", "chosen"],
        layout: { "icon-image": "chosen", "icon-allow-overlap": true, "icon-ignore-placement": true },
      },
      {
        id: "tokens",
        type: "symbol",
        source: "cities",
        layout: {
          "icon-image": ["get", "token"],
          // On the small globe of a phone they would otherwise cover whole countries.
          "icon-size": ["interpolate", ["linear"], ["zoom"], 1.2, 0.8, 2.5, 1, 3.6, 1.15],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
          // The most important ones lie on top.
          "symbol-sort-key": ["-", ["get", "rank"]],
        },
      },
      {
        id: "names",
        type: "symbol",
        source: "cities",
        layout: {
          "text-field": ["format", ["get", "name"], {}, ["get", "below"], { "font-scale": SECOND_LINE }],
          "text-font": FONT,
          "text-size": LETTERS,
          // A name that fits nowhere is left out.
          "text-variable-anchor-offset": besideToken(),
          "text-justify": "auto",
          "text-line-height": LINE_HEIGHT,
          // However long a name is, it stays in one line.
          "text-max-width": 1000,
          "text-padding": 1,
          "symbol-sort-key": ["get", "rank"],
        },
        // Soft enough to go with the light letters, and dark enough for the brightest land.
        paint: {
          ...{ "text-color": colour("paper"), "text-halo-color": ["rgba", red, green, blue, 0.8] },
          ...{ "text-halo-width": 1.75, "text-halo-blur": 0.75 },
        },
      },
      // Invisible, but the names keep clear of it, so that none covers another city's token.
      {
        id: "obstacles",
        type: "symbol",
        source: "cities",
        layout: { "icon-image": "transparent", "icon-allow-overlap": true, "icon-padding": 0 },
      },
    ],
  };
}
