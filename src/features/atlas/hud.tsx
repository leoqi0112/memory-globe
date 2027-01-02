import { type Progress, startOf } from "@/domain/progress";
import { Ring } from "./ring";

/** The name of the app, and how far someone has come in it. Before the atlas is open, nobody knows that. */
export function Hud({ progress }: { progress: Progress | null }) {
  const { level, title, since, needed, points } = progress ?? {
    ...{ level: null, title: "", since: 0, needed: startOf(2), points: 0 },
  };
  const number = (value: number) => value.toLocaleString("en-GB");
  return (
    <div className="flex items-center gap-3.5">
      <Ring
        value={since}
        most={needed}
        label="Way to the next level"
        text={`${number(since)} of ${number(needed)} XP`}
        className="size-11"
      >
        <span aria-hidden="true" className="display text-[0.9375rem] tabular-nums leading-none">
          {level}
        </span>
      </Ring>
      <div className="min-w-0 flex-1 max-lg:pr-12">
        <h1 className="display text-[1.1875rem] leading-tight">Memory Globe</h1>
        <p className="mt-0.5 flex min-h-5 gap-x-3 text-[0.8125rem] text-muted leading-5">
          {level !== null && (
            <>
              <span>
                <span className="sr-only">Level {level}, </span>
                {title}
              </span>
              <span className="text-faint tabular-nums">{number(points)} XP</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
