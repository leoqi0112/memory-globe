import type { MultiLineString, MultiPolygon, Position } from "geojson";
import packed from "./land.json";

/** Land and the large lakes, unpacked from what scripts/pack-land.mjs wrote. */
export function readLand(): {
  land: MultiPolygon;
  lakes: MultiPolygon;
  coast: MultiLineString;
  shores: MultiLineString;
} {
  const land = packed.land.map((rings) => rings.map(unpack));
  const lakes = packed.lakes.map((rings) => rings.map(unpack));
  return {
    land: { type: "MultiPolygon", coordinates: land },
    lakes: { type: "MultiPolygon", coordinates: lakes },
    coast: { type: "MultiLineString", coordinates: land.flat().flatMap(withoutCuts) },
    shores: { type: "MultiLineString", coordinates: lakes.flat() },
  };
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
