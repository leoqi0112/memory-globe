import type { Ref } from "react";
import type { CityEntry } from "@/domain/atlas";
import type { Trip } from "@/domain/trip";
import { CityPlate } from "./city-plate";

type Props = { ref: Ref<HTMLElement>; entry: CityEntry; trips: Trip[]; onClose: () => void };

/** The chosen city: beside the globe on a wide screen, below it on a phone. */
export function CityPanel({ ref, entry, trips, onClose }: Props) {
  return (
    <section
      ref={ref}
      aria-label="Selected city"
      // Focusable because it can scroll, which must also work from the keyboard.
      // biome-ignore lint/a11y/noNoninteractiveTabindex: see above
      tabIndex={0}
      className="relative overflow-y-auto overscroll-contain border-line border-t bg-ink px-5 py-5 transition duration-500 ease-out [grid-area:sheet] focus-visible:outline-2 focus-visible:outline-paper focus-visible:-outline-offset-2 motion-reduce:transition-none lg:w-[clamp(20rem,30vw,27rem)] lg:border-t-0 lg:border-l lg:bg-ink/85 lg:px-9 lg:py-9 lg:backdrop-blur-lg lg:[grid-area:panel] starting:translate-y-6 starting:opacity-0 lg:starting:translate-x-6 lg:starting:translate-y-0"
    >
      <div className="sticky top-0 z-10 h-0">
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute -top-2 -right-3 grid size-11 cursor-pointer place-items-center rounded-full bg-ink text-muted transition-colors hover:text-paper focus-visible:outline-2 focus-visible:outline-paper lg:-top-3 lg:-right-4 lg:bg-transparent"
        >
          <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.25" aria-hidden="true">
            <path d="m2.5 2.5 11 11m0-11-11 11" />
          </svg>
        </button>
      </div>
      <CityPlate entry={entry} trips={trips} />
    </section>
  );
}
