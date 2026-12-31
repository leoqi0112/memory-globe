import { readFileSync } from "node:fs";
import { type Place, vectorOf } from "@/features/globe/sphere";
import { cameraHeight, outlineOf, type Viewpoint } from "@/features/globe/view";

/** A window without anything in front of the globe. */
export const WINDOW = { width: 1440, height: 900 };

/** What the camera sees in it from above a place, on a globe with a radius of this many pixels. */
export const viewOf = (centre: Place, size: number, x = WINDOW.width / 2): Viewpoint => ({
  ...{ x, y: WINDOW.height / 2, size, radius: outlineOf(size, WINDOW.height) },
  ...{ camera: vectorOf(centre), height: cameraHeight(size, WINDOW.height), room: WINDOW.height },
});

const css = readFileSync("app/globals.css", "utf8");
/** The colours of the lines on the globe, for visits and for plans. Nothing else there may look like a piece of a line. */
export const OF_TRIPS = ["visited", "planned"].map((name) =>
  Number.parseInt(new RegExp(`--color-${name}: #([0-9a-f]{6});`).exec(css)?.[1] ?? "", 16),
);
