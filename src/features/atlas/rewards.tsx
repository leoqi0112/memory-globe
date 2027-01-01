import type { CSSProperties, ReactNode } from "react";
import type { Reward } from "@/domain/progress";
import { POINTS } from "@/domain/progress";
import { Icon, type IconName } from "./icon";
import { LevelBadge } from "./level-badge";
import type { News } from "./use-rewards";

/** What each of them is called. The name of a city says enough on its own. */
const KINDS: Record<Reward["kind"], { icon: IconName; colour: string; title?: string }> = {
  city: { icon: "check", colour: "text-visited" },
  country: { icon: "flag", colour: "text-planned", title: "New country" },
  continent: { icon: "globe", colour: "text-go", title: "New continent" },
  trip: { icon: "plane", colour: "text-visited", title: "Trip completed" },
  star: { icon: "medal", colour: "text-wished", title: "Badge" },
};

/** More than this would cover the globe, such as after someone has brought in a whole atlas. */
const MOST = 5;

/** What someone has just earned, above the globe for a moment. On a phone it is flat, because the globe is small there. */
export function Rewards({ news, children }: { news: News | null; children?: ReactNode }) {
  const more = (news?.rewards.length ?? 0) - MOST;
  return (
    <>
      {/* Always present, because screen readers announce a change to a region but not the arrival of a new one. */}
      <div
        role="status"
        className="pointer-events-none z-20 grid justify-items-center gap-2 self-start p-2 pt-0 [grid-area:space] lg:p-5"
      >
        {news && (
          <div
            key={news.id}
            className="window drop-in flex max-w-full flex-wrap items-center gap-x-4 px-3.5 py-2 lg:block lg:px-4 lg:pt-3 lg:pb-3.5"
          >
            {news.level && (
              <p className="mb-1 flex w-full items-center gap-3 lg:mb-2">
                <LevelBadge level={news.level.level} className="size-14 text-xl" />
                <span>
                  <span className="display block text-2xl leading-tight">Level {news.level.level}!</span>
                  <span className="block text-level">{news.level.title}</span>
                </span>
              </p>
            )}
            <p className="display text-go text-xl leading-tight">+{news.points.toLocaleString("en-GB")} XP</p>
            <ul className="flex min-w-0 flex-1 flex-wrap gap-x-3 lg:mt-1 lg:grid lg:gap-0.5">
              {news.rewards.slice(0, MOST).map(({ kind, key, name }) => {
                const { icon, colour, title } = KINDS[kind];
                return (
                  <li key={`${kind} ${key}`} className="flex min-w-0 items-center gap-1.5 text-sm lg:gap-2">
                    <Icon name={icon} className={`size-4.5 ${colour}`} />
                    <span className="wrap-anywhere min-w-0 flex-1">
                      {title && <span className="max-lg:sr-only">{title}: </span>}
                      {name}
                    </span>
                    <span className="pl-3 text-muted tabular-nums max-lg:hidden">+{POINTS[kind]}</span>
                  </li>
                );
              })}
              {more > 0 && <li className="text-muted text-sm">and {more} more</li>}
            </ul>
          </div>
        )}
        {children}
      </div>
      {news && <Confetti key={news.id} isLarge={news.level !== null} />}
    </>
  );
}

const COLOURS = ["visited", "wished", "planned", "go", "level", "paper"];
/** The angle at which the seeds of a sunflower follow one another, so that no two pieces fly the same way. */
const TURN = 2.399963;

/**
 * It bursts from the middle of the free space, because that is where the city is that someone has just marked. It flies
 * between the globe and the windows, so that it covers no text.
 */
function Confetti({ isLarge }: { isLarge: boolean }) {
  const count = isLarge ? 56 : 30;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none -z-10 grid place-items-center [grid-area:space] *:[grid-area:1/1]"
    >
      {Array.from({ length: count }, (_, i) => {
        const [angle, reach] = [i * TURN, (isLarge ? 5 : 4) + (isLarge ? 9 : 6) * Math.sqrt((i + 1) / count)];
        const style = {
          "--x": `${(reach * Math.cos(angle)).toFixed(2)}rem`,
          "--y": `${(reach * Math.sin(angle) - 2).toFixed(2)}rem`,
          "--turn": `${(i % 2 ? 1 : -1) * (240 + (i % 5) * 90)}deg`,
          "--wait": `${(i % 4) * 30}ms`,
          background: `var(--color-${COLOURS[i % COLOURS.length]})`,
        };
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a piece is nothing but its number
            key={i}
            style={style as CSSProperties}
            className={`confetti ${["size-2.5 rounded-full", "h-3.5 w-2 rounded-xs", "size-3 rounded-sm"][i % 3]}`}
          />
        );
      })}
    </div>
  );
}
