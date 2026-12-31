import { type ReactNode, type Ref, useState } from "react";
import { useAtlas } from "./atlas-store";
import { Icon } from "./icon";
import { UnsavedNotice } from "./unsaved-notice";

type Props = {
  ref: Ref<HTMLElement>;
  label: string;
  /** Whatever was chosen last, to tell one choice from the next. */
  selection: object;
  /** Whether the search lies on top of it, as it does on a phone. */
  isCovered: boolean;
  onClose: () => void;
  children: ReactNode;
};

/** The chosen city or trip: beside the globe on a wide screen, below it on a phone, where it can also cover the globe. */
export function Panel({ ref, label, selection, isCovered, onClose, children }: Props) {
  const [largeFor, setLargeFor] = useState<object | null>(null);
  const isLarge = largeFor === selection;
  const isUnsaved = useAtlas((state) => state.isUnsaved);

  return (
    <section
      ref={ref}
      aria-label={label}
      // Focusable because it can scroll, which must also work from the keyboard.
      // biome-ignore lint/a11y/noNoninteractiveTabindex: see above
      tabIndex={0}
      data-large={isLarge || undefined}
      onScroll={({ currentTarget }) => currentTarget.scrollTop > 24 && setLargeFor(selection)}
      // On a phone it is always as tall as the list, so that neither the globe nor a button moves away from under a finger
      // when something is added. The margin makes up for the height, because the globe follows the rows of the page.
      className={`sheet relative h-[48dvh] scroll-pt-16 scroll-pb-14 self-end overflow-y-auto overscroll-contain transition-[height,margin,translate,opacity] duration-500 ease-out [grid-area:sheet] focus-visible:border-paper focus-visible:outline-hidden data-large:-mt-[calc(52dvh-7rem)] data-large:h-[calc(100dvh-7rem)] motion-reduce:transition-none lg:mt-4! lg:mr-4 lg:h-auto! lg:max-h-[calc(100%-2.25rem)] lg:w-[clamp(20rem,29vw,26rem)] lg:self-start lg:[grid-area:panel] sideways:mx-2 sideways:mt-0! sideways:mb-3 sideways:h-auto! sideways:self-stretch starting:translate-y-6 starting:opacity-0 lg:starting:translate-x-6 lg:starting:translate-y-0 ${isCovered ? "max-lg:invisible" : ""}`}
    >
      <div className="sticky top-0 z-10 h-0">
        <button
          type="button"
          aria-label="Full height"
          aria-pressed={isLarge}
          onClick={() => setLargeFor(isLarge ? null : selection)}
          className="absolute top-0 left-1/2 flex h-7 w-20 -translate-x-1/2 cursor-pointer justify-center rounded-b-xl pt-2 focus-visible:-outline-offset-4 lg:hidden sideways:hidden"
        >
          <span className="h-1.5 w-11 rounded-full bg-paper shadow-[0_0_0_2px_rgb(12_12_13/0.5)]" />
        </button>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="key absolute top-3 right-3 grid size-11 place-items-center rounded-full! lg:size-10"
        >
          <Icon name="close" />
        </button>
      </div>
      {children}
      {isUnsaved && (
        <div className="sheet sticky bottom-0 z-10 px-4 pt-3 pb-4 lg:rounded-none! lg:border-0! lg:border-t-2!">
          <UnsavedNotice />
        </div>
      )}
    </section>
  );
}
