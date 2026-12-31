import { useEffect, useRef, useState } from "react";
import { gainedSince, POINTS, type Progress, type Reward } from "@/domain/progress";

/** What someone has just earned. */
export type News = {
  id: number;
  rewards: Reward[];
  points: number;
  /** The level that they have reached with it, if it is a new one. */
  level: { level: number; title: string } | null;
};

/** It waits for as long as someone is still at it, and then stays for a while. In milliseconds. */
const PAUSE = 700;
const STAY = 5000;
const STAY_FOR_A_LEVEL = 7000;

/** Tells what is new whenever the atlas has earned something. Pass null for as long as it is not open. */
export function useRewards(progress: Progress | null): News | null {
  const [news, setNews] = useState<News | null>(null);
  /** What has been told already. The atlas as it was when it opened is no news. */
  const told = useRef<Progress | null>(null);

  useEffect(() => {
    if (!progress) return;
    told.current ??= progress;
    if (progress === told.current) return;
    const timer = setTimeout(() => {
      const before = told.current ?? progress;
      const rewards = gainedSince(before, progress);
      told.current = progress;
      if (rewards.length === 0) return;
      const { level, title } = progress;
      setNews((last) => ({
        id: (last?.id ?? 0) + 1,
        rewards,
        points: rewards.reduce((sum, { kind }) => sum + POINTS[kind], 0),
        level: level > before.level ? { level, title } : null,
      }));
    }, PAUSE);
    return () => clearTimeout(timer);
  }, [progress]);

  useEffect(() => {
    if (!news) return;
    const timer = setTimeout(() => setNews((now) => (now === news ? null : now)), news.level ? STAY_FOR_A_LEVEL : STAY);
    return () => clearTimeout(timer);
  }, [news]);

  return news;
}
