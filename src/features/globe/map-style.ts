import type { StyleSpecification } from "maplibre-gl";
import { gridOf, readLand } from "./land";

/** Everything that is drawn on the globe, from the sea up to the names. `colour` looks up one of the app's colours. */
export function mapStyle(colour: (name: string) => string): StyleSpecification {
  const { land, lakes, coast, shores } = readLand();
  return {
    version: 8,
    projection: { type: "globe" },
    sources: {
      grid: { type: "geojson", data: gridOf(15) },
      land: { type: "geojson", data: land },
      lakes: { type: "geojson", data: lakes },
      coast: { type: "geojson", data: coast },
      shores: { type: "geojson", data: shores },
      cities: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    },
    layers: [
      { id: "sea", type: "background", paint: { "background-color": colour("sea") } },
      { id: "grid", type: "line", source: "grid", paint: { "line-color": colour("grid"), "line-width": 1 } },
      { id: "land", type: "fill", source: "land", paint: { "fill-color": colour("land") } },
      { id: "lakes", type: "fill", source: "lakes", paint: { "fill-color": colour("sea") } },
      {
        id: "shores",
        type: "line",
        source: "shores",
        paint: { "line-color": colour("coast"), "line-width": 0.75, "line-opacity": 0.7 },
      },
      { id: "coast", type: "line", source: "coast", paint: { "line-color": colour("coast"), "line-width": 1 } },

      // The same marks as in the list: a dot for visited, a ring for the wishlist, both together, or a speck.
      {
        id: "specks",
        type: "circle",
        source: "cities",
        filter: ["!", ["any", ["get", "visited"], ["get", "wished"]]],
        paint: { "circle-radius": 2, "circle-color": colour("muted") },
      },
      {
        id: "rings",
        type: "circle",
        source: "cities",
        filter: ["get", "wished"],
        paint: {
          "circle-radius": ["case", ["get", "visited"], 7.25, 4.75],
          "circle-color": colour("sea"),
          "circle-stroke-color": colour("wished"),
          "circle-stroke-width": 1.5,
        },
      },
      {
        id: "dots",
        type: "circle",
        source: "cities",
        filter: ["get", "visited"],
        paint: { "circle-radius": ["case", ["get", "wished"], 4, 5], "circle-color": colour("visited") },
      },
      {
        id: "chosen",
        type: "circle",
        source: "cities",
        filter: ["get", "chosen"],
        paint: {
          "circle-radius": 13,
          "circle-color": "transparent",
          "circle-stroke-color": colour("paper"),
          "circle-stroke-width": 1,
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
          "symbol-sort-key": ["case", ["get", "chosen"], 0, ["get", "visited"], 1, ["get", "wished"], 2, 3],
        },
        paint: {
          "text-color": colour("paper"),
          "text-halo-color": colour("sea"),
          "text-halo-width": 1,
          "text-halo-blur": 1,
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
