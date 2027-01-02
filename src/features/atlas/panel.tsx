import { type ReactNode, type Ref, type UIEvent, useRef, useState } from "react";
import { useAtlas } from "./atlas-store";
import { Icon } from "./icon";
import { UnsavedNotice } from "./unsaved-notice";

type Props = {
  ref: Ref<HTMLElement>;
  label: string;
  /** Whatever was chosen last or has just been made, to tell it from what comes next. */
  selection: object;
  /** Whether the search lies on top of it, as it does on a phone. */
  isCovered: boolean;
  onClose: () => void;
  /** What can be done next. It stays in sight at the lower edge. */
  foot: ReactNode;
  children: ReactNode;
};

/** The chosen city or trip: beside the globe on a wide screen, below it on a phone, where it can also cover the globe. */
export function Panel({ ref, label, selection, isCovered, onClose, foot, children }: Props) {
  const [size, setSize] = useState({ of: selection, isLarge: false });
  // Whatever is new begins small, so that the globe can be seen beside it.
  if (size.of !== selection) setSize({ of: selection, isLarge: false });
  const { isLarge } = size;
  const setLarge = (next: boolean) => next !== isLarge && setSize({ of: selection, isLarge: next });
  const isUnsaved = useAtlas((state) => state.isUnsaved);
  const lastTop = useRef(0);

  function onScroll({ currentTarget: { scrollTop } }: UIEvent) {
    // Whoever reads on gets more of it. Whoever has just made it small and still glides upwards does not.
    if (scrollTop > Math.max(24, lastTop.current)) setLarge(true);
    lastTop.current = scrollTop;
  }

  return (
    <section
      ref={ref}
      aria-label={label}
      // Focusable because it can scroll, which must also work from the keyboard.
      // biome-ignore lint/a11y/noNoninteractiveTabindex: see above
      tabIndex={0}
      data-large={isLarge || undefined}
      onScroll={onScroll}
      // On a phone it is always as tall as the list, so that neither the globe nor a button moves away from under a finger
      // when something is added. The margin makes up for the height, because the globe follows the rows of the page.
      // Whoever writes a long note also sees the line below it, which may say that the note is full.
      className={`sheet relative h-[48dvh] scroll-pt-16 self-end overflow-y-auto overscroll-contain transition-[height,margin,translate,opacity] duration-500 ease-out [grid-area:sheet] focus-visible:border-muted focus-visible:outline-hidden data-large:-mt-[calc(52dvh-7rem)] data-large:h-[calc(100dvh-7rem)] lg:mt-4! lg:mr-4 lg:h-auto! lg:max-h-[calc(100%-2.25rem)] lg:w-[clamp(20rem,29vw,26rem)] lg:self-start lg:[grid-area:panel] sideways:mx-2 sideways:mt-0! sideways:mb-3 sideways:h-auto! sideways:self-stretch starting:translate-y-6 starting:opacity-0 lg:starting:translate-x-6 lg:starting:translate-y-0 ${foot || isUnsaved ? "scroll-pb-32" : "scroll-pb-14"} ${isCovered ? "max-lg:invisible" : ""}`}
    >
      <div className="sticky top-0 z-10 h-0">
        {/* Keeps whatever scrolls past away from the grip. */}
        <span className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-linear-to-b from-45% from-panel to-transparent lg:hidden sideways:hidden forced-colors:hidden" />
        <button
          type="button"
          aria-label="Full height"
          aria-pressed={isLarge}
          onClick={() => setLarge(!isLarge)}
          className="absolute top-0 left-1/2 flex h-7 w-20 -translate-x-1/2 cursor-pointer justify-center rounded-b-xl pt-2 focus-visible:-outline-offset-4 lg:hidden sideways:hidden"
        >
          <span className="h-1 w-9 rounded-full bg-faint" />
        </button>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="press absolute top-3 right-3 grid size-11 place-items-center rounded-full! lg:size-9"
        >
          <Icon name="close" />
        </button>
      </div>
      {children}
      {(foot || isUnsaved) && (
        <div className="window sticky bottom-0 z-10 grid gap-3 rounded-none! border-0! border-t! px-4 pt-3 pb-4 sideways:px-2.5 sideways:py-2.5">
          {foot}
          {isUnsaved && <UnsavedNotice />}
        </div>
      )}
    </section>
  );
}
