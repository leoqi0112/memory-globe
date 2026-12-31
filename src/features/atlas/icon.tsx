import type { BadgeId } from "@/domain/progress";
import { PLANE } from "../globe/marks";

/** Lines on a field of 24 by 24. Those in the second list are filled as well. */
const LINES = {
  city: "M4 20.5V10L9 7.5V20.5M9 20.5V4h6.5v16.5M15.5 10.5H20v10M2.5 20.5h19",
  clock: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 1 0 0-17ZM12 7.5V12l3 2.5",
  medal: "M12 3a6 6 0 1 0 0 12 6 6 0 1 0 0-12ZM8.5 14.5 7 21.5l5-2.5 5 2.5-1.5-7",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 1 0 0-13ZM15.5 15.5l5 5",
  close: "M6 6l12 12M18 6 6 18",
  plus: "M12 5v14M5 12h14",
  check: "m5 12.5 4.5 4.5L19 7.5",
  pencil: "M4.5 19.5 5.5 15 16 4.5 19.5 8 9 18.5Z",
  bin: "M4.5 7h15M9.5 7V4h5v3M7 7l1 13.5h8L17 7",
  undo: "M8.5 5 4.5 9l4 4M4.5 9h9a5.5 5.5 0 0 1 0 11H9",
  pin: "M12 21.5S5 15 5 9.8a7 7 0 0 1 14 0C19 15 12 21.5 12 21.5ZM12 7.5a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 1 0 0-4.6Z",
  bed: "M3 19.5V5.5M3 16h18v3.5M21 16v-2.5a4 4 0 0 0-4-4H10V16M6.5 9.7a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 1 0 0-2.8Z",
  meal: "M5 3.5V8a3 3 0 0 0 6 0V3.5M8 3.5v17M18.5 20.5v-6H15V9c0-3 1.5-5 3.5-5.5Z",
  book: "M5 18.5V6a2.5 2.5 0 0 1 2.5-2.5H19V16H7.5A2.5 2.5 0 0 0 5 18.5 2.5 2.5 0 0 0 7.5 21H19v-5",
  film: "M4 9.5h16V20H4ZM4 9.5 3.5 6 18.5 3.5 19 7ZM9 5l2 3.5M13.5 4.3l2 3.5",
  out: "M7 17 17 7M9 7h8v8",
  up: "m6 14.5 6-6 6 6",
  down: "m6 9.5 6 6 6-6",
  save: "M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4.5 20h15",
  load: "M12 15.5V4.5M7.5 9 12 4.5 16.5 9M4.5 20h15",
  flag: "M6 21.5V3.5M6 4.5h12l-3 4 3 4H6",
  globe: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 1 0 0-17ZM3.5 12h17M12 3.5c-5 5-5 12 0 17M12 3.5c5 5 5 12 0 17",
  map: "M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5L3.5 20ZM9 4v13.5M15 6.5V20",
  compass: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 1 0 0-17ZM12 16.5V8M8.5 13l3.5 3.5 3.5-3.5",
  repeat: "M4.5 11V9.5a3 3 0 0 1 3-3H19M16 3.5l3 3-3 3M19.5 13v1.5a3 3 0 0 1-3 3H5M8 20.5l-3-3 3-3",
  cloud: "M7.5 19a4.5 4.5 0 0 1-.5-9 5.5 5.5 0 0 1 10.5-.5A4.8 4.8 0 0 1 17 19Z",
  road: "M8 4 4 20M16 4l4 16M12 4v2.5M12 10.5v3M12 17.5V20",
} as const;

const FILLED = {
  star: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.05 5.9L12 16.9 6.75 19.7l1.05-5.9L3.5 9.7l5.9-.8Z",
  play: "M8.5 5.5v13L19 12Z",
  pause: "M7.5 6v12h2V6ZM14.5 6v12h2V6Z",
} as const;

export type IconName = keyof typeof LINES | keyof typeof FILLED | "plane";

type Props = { name: IconName; className?: string };

/** A small drawing in the colour of the text around it, thick enough to go with the letters. */
export function Icon({ name, className = "size-5" }: Props) {
  const isFilled = name in FILLED;
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 stroke-current ${isFilled || name === "plane" ? "fill-current" : "fill-none"} ${className}`}
      strokeWidth="2.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "plane" ? (
        <path d={PLANE} strokeWidth="1" transform="translate(14.4 9.6) rotate(45)" />
      ) : (
        <path d={isFilled ? FILLED[name as keyof typeof FILLED] : LINES[name as keyof typeof LINES]} />
      )}
    </svg>
  );
}

/** What stands on each badge. */
export const BADGE_ICONS: Record<BadgeId, IconName> = {
  ...{ cities: "city", countries: "flag", continents: "globe", trips: "plane", distance: "road", years: "clock" },
  ...{ notes: "pencil", ratings: "star", returns: "repeat", south: "compass", wishes: "cloud", plans: "map" },
};
