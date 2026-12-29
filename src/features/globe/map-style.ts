import type { FilterSpecification, StyleSpecification } from "maplibre-gl";
import { cloudsOver } from "./clouds";
import { gridOf, readLand } from "./land";

/** Where small clouds float: far from every coast, so that they hide nothing. */
const OPEN_SEA: [lng: number, lat: number][] = [
  [-44, 32],
  [-24, -17],
  [-134, 24],
  [-112, -14],
  [164, 26],
  [-150, -44],
  [75, -20],
  [92, -44],
];

/** Everything that is drawn on the globe, from the sea up to the names. `colour` looks up one of the app's colours. */
export function mapStyle(colour: (name: string) => string): StyleSpecification {
  const shapes = { ...readLand(), grid: gridOf(15) };
  const only = (...parts: string[]): { source: string; filter: FilterSpecification } => ({
    source: "shapes",
    filter: ["in", ["get", "part"], ["literal", parts]],
  });
  return {
    version: 8,
    projection: { type: "globe" },
    sources: {
      // All in one, because MapLibre cuts the globe into tiles again whenever the next layer has a different source.
      shapes: {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [
            ...Object.entries(shapes).map(([part, geometry]) => ({
              type: "Feature" as const,
              properties: { part },
              geometry,
            })),
            ...cloudsOver(OPEN_SEA).features,
          ],
        },
        // How many pixels around a tile are drawn with it. Half of the widest line has to fit in.
        buffer: 32,
      },
      cities: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    },
    layers: [
      { id: "sea", type: "background", paint: { "background-color": colour("sea") } },
      {
        id: "shallows",
        type: "line",
        ...only("beach", "cliff"),
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": colour("shallows"),
          "line-width": ["interpolate", ["exponential", 1.6], ["zoom"], 1, 7, 6, 34],
        },
      },
      {
        id: "shoals",
        type: "circle",
        ...only("shoals"),
        paint: {
          "circle-color": colour("shallows"),
          // As far out from the coast as the shallows reach.
          "circle-radius": ["interpolate", ["exponential", 1.6], ["zoom"], 1, 3.5, 6, 17],
          "circle-pitch-alignment": "map",
        },
      },
      { id: "land", type: "fill", ...only("land"), paint: { "fill-color": colour("land") } },
      {
        id: "beaches",
        type: "line",
        ...only("beach"),
        layout: { "line-join": "round" },
        paint: {
          "line-color": colour("beach"),
          "line-width": ["interpolate", ["exponential", 1.3], ["zoom"], 1, 1.5, 6, 9],
          "line-offset": ["interpolate", ["exponential", 1.3], ["zoom"], 1, 0.75, 6, 4.5],
        },
      },
      { id: "ice", type: "fill", ...only("ice"), paint: { "fill-color": colour("ice") } },
      { id: "lakes", type: "fill", ...only("lakes"), paint: { "fill-color": colour("shallows") } },
      { id: "shores", type: "line", ...only("shores"), paint: { "line-color": colour("ink"), "line-width": 0.6 } },
      {
        id: "grid",
        type: "line",
        ...only("grid"),
        paint: { "line-color": colour("paper"), "line-width": 1, "line-opacity": 0.3 },
      },
      {
        id: "coast",
        type: "line",
        ...only("beach", "cliff", "islet"),
        layout: { "line-join": "round" },
        paint: {
          "line-color": colour("ink"),
          "line-width": ["interpolate", ["linear"], ["zoom"], 1, 0.6, 4, 1.75],
        },
      },
      {
        id: "clouds",
        type: "fill",
        ...only("shadow", "body", "shade"),
        paint: {
          // Otherwise the edges of all heaps are drawn last, and those further back show through the ones in front.
          "fill-antialias": false,
          "fill-color": [
            "match",
            ["get", "part"],
            "shadow",
            colour("sea-shade"),
            "shade",
            colour("cloud-shade"),
            colour("cloud"),
          ],
        },
      },

      // The same marks as in the list: a dot for visited, a star for the wishlist, both together, a flag, or a speck.
      {
        id: "specks",
        type: "circle",
        source: "cities",
        filter: ["!", ["any", ["get", "visited"], ["get", "wished"], ["get", "planned"]]],
        paint: {
          "circle-radius": 2.5,
          "circle-color": colour("paper"),
          "circle-stroke-color": colour("ink"),
          "circle-stroke-width": 1.5,
        },
      },
      {
        id: "burst",
        type: "symbol",
        source: "cities",
        filter: ["get", "chosen"],
        layout: { "icon-image": "burst", "icon-allow-overlap": true, "icon-ignore-placement": true },
      },
      {
        id: "flags",
        type: "symbol",
        source: "cities",
        filter: ["all", ["get", "planned"], ["!", ["any", ["get", "visited"], ["get", "wished"]]]],
        layout: { "icon-image": "flag", "icon-allow-overlap": true, "icon-ignore-placement": true },
      },
      {
        id: "stars",
        type: "symbol",
        source: "cities",
        filter: ["get", "wished"],
        layout: {
          "icon-image": "star",
          "icon-size": ["case", ["get", "visited"], 1.35, 1],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
        },
      },
      {
        id: "rims",
        type: "circle",
        source: "cities",
        filter: ["all", ["get", "visited"], ["!", ["get", "wished"]]],
        paint: { "circle-radius": 9, "circle-color": colour("paper") },
      },
      {
        id: "dots",
        type: "circle",
        source: "cities",
        filter: ["get", "visited"],
        paint: {
          "circle-radius": ["case", ["get", "wished"], 3.5, 5.75],
          "circle-color": colour("visited"),
          "circle-stroke-color": colour("ink"),
          "circle-stroke-width": ["case", ["get", "wished"], 0, 1.25],
        },
      },
      {
        id: "names",
        type: "symbol",
        source: "cities",
        layout: {
          "text-field": ["get", "name"],
          // No typeface is called "Extra Bold": MapLibre reads the weight out of the first name and moves on to the next.
          "text-font": ["Extra Bold", "MPlus Rounded"],
          "text-size": 14,
          // To the right of the dot if there is room, or else on another side. A name that fits nowhere is left out.
          "text-variable-anchor": ["left", "right", "top", "bottom"],
          "text-radial-offset": ["case", ["get", "chosen"], 1.9, 0.9],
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
          "text-color": colour("ink"),
          "text-halo-color": colour("paper"),
          "text-halo-width": 2,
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
