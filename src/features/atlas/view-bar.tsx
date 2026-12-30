import type { View } from "./picture";

const VIEWS: { view: View; label: string }[] = [
  { view: "cities", label: "Cities" },
  { view: "trips", label: "Trips" },
  { view: "timeline", label: "Timeline" },
];

type Props = { view: View; onView: (view: View) => void };

/** Changes what the list is about, and with it what the globe shows as a whole. */
export function ViewBar({ view: current, onView }: Props) {
  return (
    <nav aria-label="Views" className="flex shrink-0 gap-x-6 border-line border-t px-5 lg:border-t-0 lg:px-3 lg:pt-2">
      {VIEWS.map(({ view, label }) => (
        <button
          key={view}
          type="button"
          aria-current={view === current ? "true" : undefined}
          onClick={() => onView(view)}
          className="h-11 cursor-pointer font-serif text-[1.1875rem] text-faint transition-colors hover:text-paper focus-visible:outline-2 focus-visible:outline-paper focus-visible:-outline-offset-2 aria-[current]:text-paper forced-colors:aria-[current]:underline"
        >
          {label}
        </button>
      ))}
    </nav>
  );
}
