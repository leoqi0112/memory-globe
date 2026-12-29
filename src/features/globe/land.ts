import type { MultiLineString, MultiPoint, MultiPolygon, Position } from "geojson";
import packed from "./land.json";

/** In degrees. Even up close, circles that are this far apart still overlap. */
const SHOAL_SPACING = 0.1;

/**
 * Land and the large lakes, unpacked from what scripts/pack-land.mjs wrote. A piece of land is either green or under
 * `ice`. Its coast is a `beach` if there is enough land behind it for a strip of sand, a `cliff` if there is as much
 * ice, and otherwise that of an `islet`. `shoals` are points along the islets, because MapLibre draws spikes where a
 * line bends that is wider than the island inside it.
 */
export function readLand() {
  const pieces = packed.land.map((rings) => rings.map(unpack));
  const lakes = packed.lakes.map((rings) => rings.map(unpack));
  const ice = pieces.filter(isIcy);
  const land = pieces.filter((piece) => !isIcy(piece));

  const areas = (coordinates: Position[][][]): MultiPolygon => ({ type: "MultiPolygon", coordinates });
  const lines = (coordinates: Position[][]): MultiLineString => ({ type: "MultiLineString", coordinates });
  const points = (coordinates: Position[]): MultiPoint => ({ type: "MultiPoint", coordinates });
  const coastOf = (some: Position[][][]) => some.flat().flatMap(withoutCuts);
  const islet = coastOf(pieces.filter((piece) => !isLarge(piece)));
  return {
    land: areas(land),
    ice: areas(ice),
    lakes: areas(lakes),
    beach: lines(coastOf(land.filter(isLarge))),
    cliff: lines(coastOf(ice.filter(isLarge))),
    islet: lines(islet),
    shoals: points(islet.flatMap((line) => pointsAlong(line, SHOAL_SPACING))),
    shores: lines(lakes.flat()),
  };
}

/** At least a degree from north to south, about 110 kilometres. */
function isLarge([outline = []]: Position[][]): boolean {
  const latitudes = outline.map(([, lat = 0]) => lat);
  return Math.max(...latitudes) - Math.min(...latitudes) > 1;
}

/** Antarctica, the islands of the high Arctic, and Greenland, the one piece of land between these two meridians. */
function isIcy([outline = []]: Position[][]): boolean {
  const isAll = (test: (lng: number, lat: number) => boolean) => outline.every(([lng = 0, lat = 0]) => test(lng, lat));
  const isGreenland = isAll((lng) => lng > -74 && lng < -11) && outline.some(([, lat = 0]) => lat > 80);
  return isAll((_, lat) => lat < -60) || isAll((_, lat) => lat > 74) || isGreenland;
}

function unpack(steps: number[]): Position[] {
  const ring: Position[] = [];
  let [lng, lat] = [0, 0];
  for (let i = 0; i < steps.length; i += 2) {
    lng += steps[i] ?? 0;
    lat += steps[i + 1] ?? 0;
    ring.push([lng / 100, lat / 100]);
  }
  return ring;
}

/** The outline without the straight cuts along the date line and the South Pole, which are not coast. */
export function withoutCuts(ring: Position[]): Position[][] {
  const lines: Position[][] = [];
  let line: Position[] = [];
  for (const [i, point] of ring.entries()) {
    const before = ring[i - 1];
    if (before && isCut(before, point)) {
      lines.push(line);
      line = [];
    }
    line.push(point);
  }
  lines.push(line);
  return lines.filter(({ length }) => length > 1);
}

function isCut([lngA = 0, latA = 0]: Position, [lngB = 0, latB = 0]: Position): boolean {
  return (Math.abs(lngA) === 180 && lngA === lngB) || (latA <= -89 && latB <= -89);
}

/** The start of a line, and then a point every so many degrees along it. */
export function pointsAlong(line: Position[], spacing: number): Position[] {
  const found = line.slice(0, 1);
  let next = spacing;
  for (const [i, [lngB = 0, latB = 0]] of line.entries()) {
    const [lngA = 0, latA = 0] = line[i - 1] ?? [lngB, latB];
    // A degree of longitude is shorter the further it lies from the equator.
    const length = Math.hypot((lngB - lngA) * Math.cos((latA * Math.PI) / 180), latB - latA);
    for (; next <= length; next += spacing)
      found.push([lngA + ((lngB - lngA) * next) / length, latA + ((latB - latA) * next) / length]);
    next -= length;
  }
  return found;
}

/** Meridians and parallels, one every so many degrees. The meridians stop short of the poles, where they would crowd. */
export function gridOf(step: number): MultiLineString {
  const lines: Position[][] = [];
  for (let lng = -180; lng < 180; lng += step)
    lines.push([
      [lng, -90 + step],
      [lng, 90 - step],
    ]);
  for (let lat = -90 + step; lat < 90; lat += step)
    lines.push([
      [-180, lat],
      [0, lat],
      [180, lat],
    ]);
  return { type: "MultiLineString", coordinates: lines };
}
