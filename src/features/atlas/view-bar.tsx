import { Icon, type IconName } from "./icon";
import type { View } from "./picture";

const VIEWS: { view: View; label: string; icon: IconName }[] = [
  { view: "cities", label: "Cities", icon: "city" },
  { view: "trips", label: "Trips", icon: "plane" },
  { view: "timeline", label: "Timeline", icon: "clock" },
  { view: "badges", label: "Badges", icon: "medal" },
];

type Props = { view: View; onView: (view: View) => void };

/** Changes what the list is about, and with it what the globe shows as a whole. */
export function ViewBar({ view: current, onView }: Props) {
  return (
    <nav aria-label="Views" className="m-3 mb-0 flex shrink-0 gap-1 rounded-2xl bg-ink p-1">
      {VIEWS.map(({ view, label, icon }) => (
        <button
          key={view}
          type="button"
          aria-current={view === current ? "true" : undefined}
          onClick={() => onView(view)}
          className="flex h-11 min-w-0 flex-auto cursor-pointer items-center justify-center gap-1.5 rounded-xl px-1.5 font-extrabold text-[0.8125rem] text-muted transition-colors hover:text-paper aria-[current]:bg-paper aria-[current]:text-ink lg:h-10 forced-colors:aria-[current]:underline"
        >
          <Icon name={icon} className="@max-[22.5rem]:hidden size-4.5" />
          {label}
        </button>
      ))}
    </nav>
  );
}
