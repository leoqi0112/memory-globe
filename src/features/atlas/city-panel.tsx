import { type ComponentProps, type Ref, useState } from "react";
import { useAtlas } from "./atlas-store";
import { CityPlate } from "./city-plate";
import { UnsavedNotice } from "./unsaved-notice";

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
  const isUnsaved = useAtlas((state) => state.isUnsaved);

  return (
    <section
      ref={ref}
      aria-label="Selected city"
      // Focusable because it can scroll, which must also work from the keyboard.
      // biome-ignore lint/a11y/noNoninteractiveTabindex: see above
      tabIndex={0}
      data-large={isLarge || undefined}
      onScroll={({ currentTarget }) => currentTarget.scrollTop > 24 && setLargeFor(selection)}
      // On a phone it is always as tall as the list, so that neither the globe nor a button moves away from under a finger
      // when something is added. The margin makes up for the height, because the globe follows the rows of the page.
      className={`relative h-[46dvh] scroll-py-14 self-end overflow-y-auto above-globe overscroll-contain border-line border-t px-5 py-5 transition-[height,margin,translate,opacity] duration-500 ease-out [grid-area:sheet] focus-visible:border-paper focus-visible:outline-hidden data-large:-mt-[calc(54dvh-6rem)] data-large:h-[calc(100dvh-6rem)] motion-reduce:transition-none lg:mt-0! lg:h-auto! lg:w-[clamp(20rem,30vw,27rem)] lg:self-stretch lg:border-t-0 lg:border-l lg:px-9 lg:py-9 lg:[grid-area:panel] sideways:mr-px sideways:mt-0! sideways:h-auto! sideways:self-stretch starting:translate-y-6 starting:opacity-0 lg:starting:translate-x-6 lg:starting:translate-y-0 ${isCovered ? "max-lg:invisible" : ""}`}
    >
      {/* Text that is scrolled out of sight fades below the buttons. At first this lies behind the name. */}
      <div className="pointer-events-none sticky -top-5 -mx-5 -mt-5 -mb-6 h-11 bg-linear-to-b from-40% from-ink lg:-top-9 lg:-mx-9 lg:-mt-9 lg:-mb-7 lg:h-16" />
      <div className="sticky top-0 z-10 h-0">
        <button
          type="button"
          aria-label="Full height"
          aria-pressed={isLarge}
          onClick={() => setLargeFor(isLarge ? null : selection)}
          className="absolute -top-5 left-1/2 flex h-7 w-20 -translate-x-1/2 cursor-pointer justify-center pt-2 focus-visible:outline-2 focus-visible:outline-paper focus-visible:-outline-offset-2 lg:hidden sideways:hidden"
        >
          <span className="h-0.5 w-9 rounded-full bg-faint" />
        </button>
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
      <CityPlate {...plate} />
      {isUnsaved && (
        <div className="above-globe sticky -bottom-5 z-10 -mx-5 -mb-5 px-5 pt-3 pb-4 lg:-bottom-9 lg:-mx-9 lg:-mb-9 lg:px-9 lg:pb-7">
          <UnsavedNotice />
        </div>
      )}
    </section>
  );
}
