import type { KeyboardEvent, RefObject } from "react";
import type { Search } from "./use-search";

type Props = {
  ref: RefObject<HTMLInputElement | null>;
  search: Search;
  onEnter: () => void;
  onDown: () => void;
  onCancel: () => void;
};

/** On a phone only its icon can be seen, beside the title, until someone taps it. Then it covers the title. */
export function SearchField({ ref, search, onEnter, onDown, onCancel }: Props) {
  const { isOpen, typed } = search;

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Someone who is composing a word, as in Japanese, uses this key for that.
    if (event.key !== "ArrowDown" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    onDown();
  }

  return (
    <search
      data-open={isOpen || undefined}
      onBlur={({ currentTarget, relatedTarget }) => {
        if (typed === "" && !currentTarget.contains(relatedTarget)) search.close();
      }}
      className="pointer-events-auto absolute top-3 right-5 block w-11 data-open:left-5 data-open:w-auto lg:static lg:mt-3 lg:w-auto"
    >
      <form
        // The browser knows best which Enter key ends a word that is being composed, and which one ends the search.
        onSubmit={(event) => {
          event.preventDefault();
          onEnter();
        }}
        className="flex items-center gap-1"
      >
        <div className="relative min-w-0 flex-1">
          <svg
            viewBox="0 0 16 16"
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 fill-none stroke-ink"
            strokeWidth="2.25"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="6.75" cy="6.75" r="5" />
            <path d="m10.5 10.5 4 4" />
          </svg>
          <input
            ref={ref}
            type="search"
            aria-label="Find a city"
            placeholder="Find a city"
            value={typed}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="search"
            onFocus={search.load}
            // Not when it gets the focus, or someone who moves on with the Tab key could not reach the list below it.
            onClick={search.open}
            onChange={({ target }) => search.type(target.value)}
            onKeyDown={onKeyDown}
            className={`h-11 w-full appearance-none rounded-full border-2 border-ink bg-paper pl-10 text-base text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2 [&::-webkit-search-cancel-button]:hidden ${isOpen ? "pr-10" : "max-lg:cursor-pointer max-lg:pr-0 max-lg:placeholder:text-transparent"}`}
          />
          {typed && (
            <button
              type="button"
              aria-label="Clear the search"
              onClick={() => {
                search.type("");
                ref.current?.focus();
              }}
              className="absolute top-0 right-0 grid size-11 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-ink focus-visible:-outline-offset-4 max-lg:hidden"
            >
              <svg
                viewBox="0 0 16 16"
                className="size-3 fill-none stroke-ink"
                strokeWidth="2.75"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="m2.5 2.5 11 11m0-11-11 11" />
              </svg>
            </button>
          )}
        </div>
        {isOpen && (
          <button
            type="button"
            onClick={onCancel}
            className="h-11 cursor-pointer rounded-full px-3 font-bold text-[0.9375rem] focus-visible:outline-2 focus-visible:outline-ink lg:hidden"
          >
            Cancel
          </button>
        )}
      </form>
    </search>
  );
}
