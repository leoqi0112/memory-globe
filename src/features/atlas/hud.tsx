import { type Progress, startOf } from "@/domain/progress";
import { Gauge } from "./gauge";
import { LevelBadge } from "./level-badge";

/** The name of the game, and how far someone has come in it. Before the atlas is open, nobody knows that. */
export function Hud({ progress }: { progress: Progress | null }) {
  const { level, title, since, needed, points } = progress ?? {
    ...{ level: null, title: "", since: 0, needed: startOf(2), points: 0 },
  };
  const number = (value: number) => value.toLocaleString("en-GB");
  return (
    <div className="flex items-center gap-3">
      <LevelBadge level={level} className="size-14 text-[1.375rem] lg:size-16 lg:text-2xl" />
      <div className="min-w-0 flex-1">
        <h1 className="display text-xl leading-tight max-lg:pr-12 lg:text-[1.375rem]">Memory Globe</h1>
        <p className="mt-0.5 mb-1 flex min-h-4 items-baseline justify-between gap-3 text-[0.8125rem] leading-tight max-lg:pr-12">
          {level !== null && (
            <>
              <span className="font-extrabold text-level">
                <span className="sr-only">Level {level}, </span>
                {title}
              </span>
              <span className="text-muted tabular-nums">{number(points)} XP</span>
            </>
          )}
        </p>
        <Gauge
          value={since}
          most={needed}
          label="Way to the next level"
          text={`${number(since)} of ${number(needed)} XP`}
          className="h-2.5 bg-go"
        />
      </div>
    </div>
  );
}
