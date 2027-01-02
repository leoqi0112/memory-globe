import type { ReactNode } from "react";
import type { Reward } from "@/domain/progress";
import { POINTS } from "@/domain/progress";
import { Icon, type IconName } from "./icon";
import type { News } from "./use-rewards";

/** What each of them is called. The name of a city says enough on its own. */
const KINDS: Record<Reward["kind"], { icon: IconName; title?: string }> = {
  city: { icon: "check" },
  country: { icon: "flag", title: "New country" },
  continent: { icon: "globe", title: "New continent" },
  trip: { icon: "plane", title: "Trip completed" },
  star: { icon: "medal", title: "Badge" },
};

/** More than this would cover the globe, such as after someone has brought in a whole atlas. */
const MOST = 5;

/** What someone has just earned, above the globe for a moment. On a phone it is flat, because the globe is small there. */
export function Rewards({ news, children }: { news: News | null; children?: ReactNode }) {
  const more = (news?.rewards.length ?? 0) - MOST;
  return (
    // Always present, because screen readers announce a change to a region but not the arrival of a new one.
    <div
      role="status"
      className="pointer-events-none z-20 grid justify-items-center gap-2 self-start p-2 pt-0 [grid-area:space] lg:p-5"
    >
      {news && (
        <div
          key={news.id}
          className="window settle flex max-w-full flex-wrap items-center gap-x-4 px-3.5 py-2 lg:block lg:min-w-60 lg:px-4 lg:py-3.5"
        >
          {news.level && (
            <p className="mb-1.5 flex w-full items-center gap-3 lg:mb-3">
              <span
                aria-hidden="true"
                className="display grid size-10 place-items-center rounded-full bg-paper text-ink tabular-nums"
              >
                {news.level.level}
              </span>
              <span>
                <span className="display block leading-tight">Level {news.level.level}</span>
                <span className="block text-muted text-sm leading-snug">{news.level.title}</span>
              </span>
            </p>
          )}
          <p className="display tabular-nums leading-tight">+{news.points.toLocaleString("en-GB")} XP</p>
          <ul className="flex min-w-0 flex-1 flex-wrap gap-x-3 text-[0.8125rem] text-muted lg:mt-2 lg:grid lg:gap-1">
            {news.rewards.slice(0, MOST).map(({ kind, key, name }) => {
              const { icon, title } = KINDS[kind];
              return (
                <li key={`${kind} ${key}`} className="flex min-w-0 items-center gap-1.5 lg:gap-2">
                  <Icon name={icon} className="size-4" />
                  <span className="wrap-anywhere min-w-0 flex-1">
                    {title && <span className="max-lg:sr-only">{title}: </span>}
                    <span className="text-paper">{name}</span>
                  </span>
                  <span className="pl-4 tabular-nums max-lg:hidden">+{POINTS[kind]}</span>
                </li>
              );
            })}
            {more > 0 && <li>and {more} more</li>}
          </ul>
        </div>
      )}
      {children}
    </div>
  );
}
