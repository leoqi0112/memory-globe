import type { BadgeId } from "@/domain/progress";
import { BADGE_ICONS, Icon } from "./icon";

const COLOURS: Record<BadgeId, "visited" | "wished" | "planned" | "go" | "level"> = {
  ...{
    cities: "visited",
    countries: "planned",
    continents: "go",
    trips: "wished",
    distance: "level",
    years: "visited",
  },
  ...{ notes: "planned", ratings: "wished", returns: "go", south: "visited", wishes: "level", plans: "planned" },
} as const;

/** Twelve teeth around a disc. */
const EDGE = `M${Array.from({ length: 24 }, (_, i) => {
  const [angle, reach] = [(i * Math.PI) / 12, i % 2 === 0 ? 11.5 : 10.1];
  return `${(reach * Math.sin(angle)).toFixed(2)} ${(-reach * Math.cos(angle)).toFixed(2)}`;
}).join("L")}Z`;

/** What someone gets for a badge. It stays grey until they have earned its first star. */
export function Medal({ badge, isEarned, className }: { badge: BadgeId; isEarned: boolean; className: string }) {
  const [face, edge] = isEarned ? [COLOURS[badge], `${COLOURS[badge]}-edge`] : ["line", "ink"];
  return (
    <span className={`relative grid shrink-0 place-items-center ${className}`}>
      <svg viewBox="-13 -13 26 28" className="absolute inset-0 size-full" strokeLinejoin="round" aria-hidden="true">
        <path d={EDGE} transform="translate(0 1.8)" strokeWidth="2" fill={`var(--color-${edge})`} />
        <path d={EDGE} stroke={`var(--color-${face})`} strokeWidth="2" fill={`var(--color-${face})`} />
        {isEarned && <circle r="8.2" className="fill-none stroke-paper" strokeWidth="1.1" strokeOpacity="0.55" />}
      </svg>
      <Icon
        name={BADGE_ICONS[badge]}
        className={`relative -top-[3%] size-[42%] ${isEarned ? "text-ink" : "text-faint"}`}
      />
    </span>
  );
}
