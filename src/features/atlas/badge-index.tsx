import type { Badge } from "@/domain/progress";
import { BADGE_ICONS, Icon } from "./icon";
import { Ring } from "./ring";
import { Stars } from "./stars";

/** All badges, those as well that nobody has earned yet, and how far it is to the next star of each. */
export function BadgeIndex({ badges }: { badges: Badge[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-x-2 gap-y-6 px-4 py-2">
      {badges.map(({ id, name, unit, count, stars, goal }) => {
        const isComplete = count >= goal && stars === 3;
        const state = `${count.toLocaleString("en-GB")}${isComplete ? "" : ` of ${goal.toLocaleString("en-GB")}`} ${unit}`;
        return (
          <li key={id} className="flex flex-col items-center text-center">
            <Ring value={count} most={goal} label={name} text={state} className="size-16">
              {/* It stays grey until someone has earned its first star. */}
              <Icon name={BADGE_ICONS[id]} className={`size-6 ${stars > 0 ? "" : "text-faint"}`} />
            </Ring>
            <h2 className="mt-2.5 font-medium text-sm leading-tight">{name}</h2>
            <p className="mt-1 mb-1.5 text-pretty text-faint text-xs leading-tight">{state}</p>
            <div className="mt-auto">
              <Stars count={stars} of={3} className="size-3" />
              <span className="sr-only">{stars} of 3 stars</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
