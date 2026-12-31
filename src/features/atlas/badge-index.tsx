import type { Badge } from "@/domain/progress";
import { Gauge } from "./gauge";
import { Medal } from "./medal";
import { Stars } from "./stars";

/** All badges, those as well that nobody has earned yet, and how far it is to the next star of each. */
export function BadgeIndex({ badges }: { badges: Badge[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2.5 px-3">
      {badges.map(({ id, name, unit, count, stars, goal }) => {
        const isComplete = count >= goal && stars === 3;
        const state = `${count.toLocaleString("en-GB")}${isComplete ? "" : ` of ${goal.toLocaleString("en-GB")}`} ${unit}`;
        return (
          <li
            key={id}
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-raised p-3 text-center shadow-[0_3px_0_#14151a]"
          >
            <Medal badge={id} isEarned={stars > 0} className="size-16" />
            <h2 className="display text-[0.9375rem] leading-tight">{name}</h2>
            <Stars count={stars} of={3} />
            <span className="sr-only">{stars} of 3 stars</span>
            <div className="mt-auto w-full pt-1">
              <p className="mb-1.5 text-pretty text-muted text-xs leading-tight">{state}</p>
              <Gauge value={count} most={goal} label={name} text={state} className="h-1.5 bg-wished" />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
