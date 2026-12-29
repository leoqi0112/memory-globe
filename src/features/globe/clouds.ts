import type { FeatureCollection, Polygon } from "geojson";
import clouds from "./clouds.json";

/** How many degrees one unit of the drawing is on the globe. */
const SCALE = 0.13;
/** Where its shadow falls, as seen from the cloud. */
const SHADOW = [9, -13] as const;

/** A small cloud over each of these places, with its shadow on the sea below. */
export function cloudsOver(places: [lng: number, lat: number][]): FeatureCollection<Polygon> {
  const lay = (
    part: "shadow" | "body" | "shade",
    ring: number[][],
    [lng, lat]: [number, number],
    [right, up] = [0, 0],
  ) => {
    const coordinates = ring.map(([x = 0, y = 0]) => {
      const north = lat + (y + up) * SCALE;
      // A degree of longitude is shorter the further it lies from the equator.
      return [lng + ((x + right) * SCALE) / Math.cos((north * Math.PI) / 180), north];
    });
    return {
      type: "Feature" as const,
      properties: { part },
      geometry: { type: "Polygon" as const, coordinates: [coordinates] },
    };
  };
  return {
    type: "FeatureCollection",
    features: places.flatMap((place) => [
      ...clouds.small.map(({ body }) => lay("shadow", body, place, [...SHADOW])),
      ...clouds.small.flatMap(({ body, shade }) => [lay("body", body, place), lay("shade", shade, place)]),
    ]),
  };
}
