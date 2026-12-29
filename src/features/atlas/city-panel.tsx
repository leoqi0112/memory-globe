import { type ComponentProps, type Ref, useState } from "react";
import { DOSSIERS } from "@/data/dossiers";
import { CityPlate } from "./city-plate";

type Props = ComponentProps<typeof CityPlate> & {
  ref: Ref<HTMLElement>;
  /** Whatever was chosen last, to tell one choice from the next. */
  selection: object;
  /** Whether the search lies on top of it, as it does on a phone. */
  isCovered: boolean;
  onClose: () => void;
};

/** The chosen city: beside the globe on a wide screen, below it on a phone, where it can also cover the globe. */
export function CityPanel({ ref, selection, isCovered, onClose, ...plate }: Props) {
  const [largeFor, setLargeFor] = useState<object | null>(null);
  const isLarge = largeFor === selection;
  const canBeLarge = DOSSIERS.has(plate.entry.city.id);

  return (
    <section
      ref={ref}
      aria-label="Selected city"
      // Focusable because it can scroll, which must also work from the keyboard.
      // biome-ignore lint/a11y/noNoninteractiveTabindex: see above
      tabIndex={0}
      data-large={(canBeLarge && isLarge) || undefined}
      onScroll={({ currentTarget }) => currentTarget.scrollTop > 24 && setLargeFor(selection)}
      className={`relative -mx-[3px] max-h-[46dvh] self-end overflow-y-auto overscroll-contain rounded-t-3xl border-2 border-ink border-b-0 bg-paper px-5 py-5 transition-[max-height,translate,opacity] duration-500 ease-pop [grid-area:sheet] focus-visible:outline-2 focus-visible:outline-ink focus-visible:-outline-offset-4 data-large:max-h-[calc(100dvh-6rem)] motion-reduce:transition-none lg:m-6 lg:ml-0 lg:max-h-[calc(100%-3rem)]! lg:w-[clamp(20rem,28vw,25rem)] lg:self-start lg:rounded-3xl lg:border-2 lg:p-6 lg:[grid-area:panel] sideways:ml-0 sideways:mr-0.5 sideways:max-h-none! sideways:self-stretch sideways:rounded-none sideways:border-0 starting:translate-y-6 starting:opacity-0 lg:starting:translate-x-6 lg:starting:translate-y-0 ${isCovered ? "max-lg:invisible" : ""}`}
    >
      {/* Text that is scrolled out of sight fades below the buttons. At first this lies behind the sky with the name. */}
      <div className="pointer-events-none sticky -top-5 -mx-5 -mt-5 -mb-6 h-11 bg-linear-to-b from-40% from-paper lg:-top-6 lg:-mx-6 lg:-mt-6 lg:-mb-5" />
      <div className="sticky top-0 z-10 h-0">
        {canBeLarge && (
          <button
            type="button"
            aria-label="Full height"
            aria-pressed={isLarge}
            onClick={() => setLargeFor(isLarge ? null : selection)}
            className="absolute -top-5 left-1/2 flex h-7 w-20 -translate-x-1/2 cursor-pointer justify-center rounded-full pt-1.5 focus-visible:outline-2 focus-visible:outline-ink focus-visible:-outline-offset-2 lg:hidden sideways:hidden"
          >
            <span className="h-1.5 w-10 rounded-full bg-ink" />
          </button>
        )}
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
      <CityPlate {...plate} />
    </section>
  );
}
