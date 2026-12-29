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
      className="relative -mx-[3px] overflow-y-auto overscroll-contain rounded-t-3xl border-2 border-ink border-b-0 bg-paper px-5 py-5 transition duration-500 ease-pop [grid-area:sheet] focus-visible:outline-2 focus-visible:outline-ink focus-visible:-outline-offset-4 motion-reduce:transition-none lg:m-6 lg:ml-0 lg:max-h-[calc(100%-3rem)] lg:w-[clamp(20rem,28vw,25rem)] lg:self-start lg:rounded-3xl lg:border-2 lg:p-6 lg:[grid-area:panel] sideways:ml-0 sideways:mr-0.5 sideways:rounded-none sideways:border-0 starting:translate-y-6 starting:opacity-0 lg:starting:translate-x-6 lg:starting:translate-y-0"
    >
      <div className="sticky top-0 z-10 h-0">
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute -top-2 -right-2 grid size-11 cursor-pointer place-items-center rounded-full bg-paper transition-colors hover:bg-raised focus-visible:outline-2 focus-visible:outline-ink lg:-top-3 lg:-right-3"
        >
          <svg
            viewBox="0 0 16 16"
            className="size-4 fill-none stroke-current"
            strokeWidth="2.25"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="m2.5 2.5 11 11m0-11-11 11" />
          </svg>
        </button>
      </div>
      <CityPlate entry={entry} trips={trips} />
    </section>
  );
}
