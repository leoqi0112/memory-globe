import { useEffect, useState } from "react";
import type { Year } from "@/domain/timeline";
import { type Scene, scenesOf } from "./scenes";

type Playing = {
  scenes: Scene[];
  /** The number of the scene that is on the globe. */
  at: number;
  /** "over": it stays at the last scene, because that is as far as someone wanted to go. */
  state: "running" | "paused" | "over";
  /** Whether it goes through all years, and then shows everything together. */
  isAll: boolean;
};

export type Replay = ReturnType<typeof useReplay>;

/** How long a scene lasts for whoever prefers less movement, because nothing flies there and no line is drawn. */
const STILL = 2500;

/** Lets the globe go through the years. It pauses for as long as something else lies in front. */
export function useReplay(isInterrupted: boolean) {
  const [playing, setPlaying] = useState<Playing | null>(null);
  const scene = playing?.scenes[playing.at] ?? null;
  const state = playing?.state ?? null;

  useEffect(() => {
    if (isInterrupted) setPlaying((now) => (now?.state === "running" ? { ...now, state: "paused" } : now));
  }, [isInterrupted]);

  useEffect(() => {
    if (!scene || state !== "running") return;
    const isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setPlaying((now) => now && next(now)), isCalm ? STILL : scene.time);
    return () => clearTimeout(timer);
  }, [scene, state]);

  const play = (years: Year[], isAll: boolean) =>
    setPlaying({ scenes: years.flatMap(scenesOf), at: 0, state: "running", isAll });

  return {
    scene,
    state,
    playAll: (years: Year[]) => play(years, true),
    playOne: (year: Year) => play([year], false),
    pause: () => setPlaying((now) => now && { ...now, state: "paused" }),
    carryOn: () => setPlaying((now) => now && { ...now, state: "running" }),
    stop: () => setPlaying(null),
  };
}

function next(playing: Playing): Playing | null {
  const at = playing.at + 1;
  if (at < playing.scenes.length) return { ...playing, at };
  return playing.isAll ? null : { ...playing, state: "over" };
}
