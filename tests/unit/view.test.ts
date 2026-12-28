import { describe, expect, it } from "vitest";
import { facesCamera, outlineOf, radiusForOutline, radiusForZoom, zoomForRadius } from "@/features/globe/view";

describe("the size of the globe", () => {
  it("is the same for the same radius at every latitude, although the zoom is not", () => {
    // At zoom 0 the equator is one tile of 512 pixels long.
    expect(radiusForZoom(0, 0)).toBeCloseTo(512 / (2 * Math.PI));
    expect(zoomForRadius(500, 60)).toBeCloseTo(zoomForRadius(500, 0) - 1);
    for (const lat of [-85, 0, 41]) expect(radiusForZoom(zoomForRadius(500, lat), lat)).toBeCloseTo(500);
  });

  it("looks smaller than it is, because its outline lies behind its middle", () => {
    expect(outlineOf(400, 900)).toBeLessThan(400);
    // Seen from the camera, 1350 pixels in front of the globe, the outline is where the line of sight touches it.
    const angle = Math.asin(400 / (400 + 1350));
    expect(outlineOf(400, 900)).toBeCloseTo(1350 * Math.tan(angle));
    expect(radiusForOutline(outlineOf(400, 900), 900)).toBeCloseTo(400);
  });
});

describe("which side of the globe a place is on", () => {
  const paris = { lng: 2.35, lat: 48.86 };

  it("knows the middle from the far side", () => {
    expect(facesCamera(paris, paris, 1080, 900)).toBe(true);
    expect(facesCamera({ lng: -177.65, lat: -48.86 }, paris, 1080, 900)).toBe(false);
  });

  it("draws the line where the globe curves out of sight, short of a quarter of the way round", () => {
    const equator = { lng: 0, lat: 0 };
    const horizon = (Math.acos(544 / (544 + 1350)) * 180) / Math.PI;
    expect(horizon).toBeCloseTo(73.3, 1);
    expect(facesCamera({ lng: horizon - 0.1, lat: 0 }, equator, 544, 900)).toBe(true);
    expect(facesCamera({ lng: horizon + 0.1, lat: 0 }, equator, 544, 900)).toBe(false);
    expect(facesCamera({ lng: 0, lat: -horizon - 0.1 }, equator, 544, 900)).toBe(false);
  });

  it("is not confused by the date line", () => {
    expect(facesCamera({ lng: -179, lat: 0 }, { lng: 179, lat: 0 }, 544, 900)).toBe(true);
  });
});
