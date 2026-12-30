import type { StyleSpecification } from "maplibre-gl";

/**
 * The marks of the cities and their names. The Earth and the routes below them are layers of our own. `colour` looks up
 * one of the app's colours.
 */
export function mapStyle(colour: (name: string) => string): StyleSpecification {
  return {
    version: 8,
    projection: { type: "globe" },
    sources: { cities: { type: "geojson", data: { type: "FeatureCollection", features: [] } } },
    layers: [
      // The same marks as in the list: a dot for visited, a ring for the wishlist, both together, a dashed ring for a
      // stop on a planned trip, or a speck. All have a dark edge, because the ground below them can be bright.
      {
        id: "specks",
        type: "circle",
        source: "cities",
        filter: ["!", ["any", ["get", "visited"], ["get", "wished"], ["get", "planned"]]],
        paint: {
          "circle-radius": 2.25,
          "circle-color": colour("paper"),
          "circle-stroke-color": colour("ink"),
          "circle-stroke-width": 1.25,
        },
      },
      {
        id: "chosen",
        type: "symbol",
        source: "cities",
        filter: ["get", "chosen"],
        layout: { "icon-image": "chosen", "icon-allow-overlap": true, "icon-ignore-placement": true },
      },
      {
        id: "plans",
        type: "symbol",
        source: "cities",
        filter: ["all", ["get", "planned"], ["!", ["any", ["get", "visited"], ["get", "wished"]]]],
        layout: { "icon-image": "planned", "icon-allow-overlap": true, "icon-ignore-placement": true },
      },
      {
        id: "rings",
        type: "symbol",
        source: "cities",
        filter: ["get", "wished"],
        layout: {
          "icon-image": ["case", ["get", "visited"], "wished-and-visited", "wished"],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
        },
      },
      {
        id: "dots",
        type: "circle",
        source: "cities",
        filter: ["get", "visited"],
        paint: {
          "circle-radius": ["case", ["get", "wished"], 4, 5],
          "circle-color": colour("visited"),
          "circle-stroke-color": colour("ink"),
          "circle-stroke-width": ["case", ["get", "wished"], 0, 1.5],
        },
      },
      {
        id: "names",
        type: "symbol",
        source: "cities",
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Newsreader"],
          "text-size": 15,
          // To the right of the dot if there is room, or else on another side. A name that fits nowhere is left out.
          "text-variable-anchor": ["left", "right", "top", "bottom"],
          "text-radial-offset": ["case", ["get", "chosen"], 1.25, 0.8],
          "text-justify": "auto",
          "text-line-height": 1,
          "text-padding": 1,
          "symbol-sort-key": [
            "case",
            ["get", "chosen"],
            0,
            ["get", "visited"],
            1,
            ["any", ["get", "wished"], ["get", "planned"]],
            2,
            3,
          ],
        },
        paint: {
          "text-color": colour("paper"),
          "text-halo-color": colour("ink"),
          "text-halo-width": 1.5,
          "text-halo-blur": 0.5,
        },
      },
      // Invisible, but the names keep clear of it, so that none covers another city's dot.
      {
        id: "obstacles",
        type: "symbol",
        source: "cities",
        layout: { "icon-image": "transparent", "icon-allow-overlap": true, "icon-padding": 0 },
      },
    ],
  };
}
