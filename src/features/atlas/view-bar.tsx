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
    <nav aria-label="Views" className="m-4 mb-0 flex shrink-0 rounded-xl bg-ink p-1 lg:mt-3">
      {VIEWS.map(({ view, label, icon }) => (
        <button
          key={view}
          type="button"
          aria-current={view === current ? "true" : undefined}
          onClick={() => onView(view)}
          className="flex h-10 min-w-0 flex-auto cursor-pointer items-center justify-center gap-1.5 rounded-lg px-1.5 font-medium text-[0.8125rem] text-muted transition-colors hover:text-paper aria-[current]:bg-raised aria-[current]:text-paper lg:h-8.5 forced-colors:aria-[current]:underline"
        >
          <Icon name={icon} className="@max-[22.5rem]:hidden size-4" />
          {label}
        </button>
      ))}
    </nav>
  );
}
