import type { KeyboardEvent, RefObject } from "react";
import type { Search } from "./use-search";

type Props = {
  ref: RefObject<HTMLInputElement | null>;
  search: Search;
  /** What the search is for at the moment. */
  label: string;
  onEnter: () => void;
  onDown: () => void;
  onCancel: () => void;
};

/** On a phone only its icon can be seen, beside the title, until someone taps it. Then it covers the title. */
export function SearchField({ ref, search, label, onEnter, onDown, onCancel }: Props) {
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
      className="group pointer-events-auto absolute top-3 right-1.5 block w-11 data-open:right-5 data-open:left-5 data-open:w-auto lg:static lg:-mr-3 lg:-ml-3 lg:mt-3 lg:w-auto"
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
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 fill-none stroke-muted group-data-open:left-0 lg:left-3 lg:group-data-open:left-3"
            strokeWidth="1.25"
            aria-hidden="true"
          >
            <circle cx="6.75" cy="6.75" r="5" />
            <path d="m10.5 10.5 4 4" />
          </svg>
          <input
            ref={ref}
            type="search"
            aria-label={label}
            placeholder={label}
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
            className={`h-11 w-full appearance-none rounded-none border-line border-b bg-transparent text-base text-paper transition-colors placeholder:text-muted lg:pl-10 lg:outline-none lg:focus:border-paper [&::-webkit-search-cancel-button]:hidden ${isOpen ? "pl-7 outline-none focus:border-paper lg:pr-10" : "max-lg:cursor-pointer max-lg:border-transparent max-lg:pl-11 max-lg:placeholder:text-transparent max-lg:focus-visible:outline-2 max-lg:focus-visible:outline-paper"}`}
          />
          {typed && (
            <button
              type="button"
              aria-label="Clear the search"
              onClick={() => {
                search.type("");
                ref.current?.focus();
              }}
              className="absolute top-0 right-0 grid size-11 cursor-pointer place-items-center text-muted transition-colors hover:text-paper focus-visible:outline-2 focus-visible:outline-paper focus-visible:-outline-offset-4 max-lg:hidden"
            >
              <svg viewBox="0 0 16 16" className="size-3 fill-none stroke-current" strokeWidth="1.5" aria-hidden="true">
                <path d="m2.5 2.5 11 11m0-11-11 11" />
              </svg>
            </button>
          )}
        </div>
        {isOpen && (
          <button
            type="button"
            onClick={onCancel}
            className="-mr-3 h-11 cursor-pointer px-3 text-[0.9375rem] text-muted focus-visible:outline-2 focus-visible:outline-paper focus-visible:-outline-offset-2 lg:hidden"
          >
            Cancel
          </button>
        )}
      </form>
    </search>
  );
}
