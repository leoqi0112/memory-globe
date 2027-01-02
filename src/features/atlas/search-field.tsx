import type { KeyboardEvent, RefObject } from "react";
import { Icon } from "./icon";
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
      className="group absolute top-0 -right-0.5 block w-11 data-open:inset-0 data-open:my-auto data-open:h-11 data-open:w-auto lg:static lg:mt-3! lg:w-auto"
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
          <Icon
            name="search"
            className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted"
          />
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
            className={`h-11 w-full appearance-none rounded-xl border border-line bg-ink pl-10 text-base text-paper transition-[border-color] placeholder:text-muted lg:text-[0.9375rem] lg:outline-none lg:focus:border-muted [&::-webkit-search-cancel-button]:hidden ${isOpen ? "pr-3 outline-none focus:border-muted lg:pr-11" : "max-lg:cursor-pointer max-lg:border-transparent max-lg:bg-transparent max-lg:px-0 max-lg:text-transparent max-lg:placeholder:text-transparent"}`}
          />
          {typed && (
            <button
              type="button"
              aria-label="Clear the search"
              onClick={() => {
                search.type("");
                ref.current?.focus();
              }}
              className="absolute top-0 right-0 grid size-11 cursor-pointer place-items-center rounded-xl text-muted transition-colors hover:text-paper focus-visible:-outline-offset-4 max-lg:hidden"
            >
              <Icon name="close" />
            </button>
          )}
        </div>
        {isOpen && (
          <button
            type="button"
            onClick={onCancel}
            className="-mr-1 h-11 cursor-pointer rounded-xl px-3 font-medium text-[0.9375rem] text-paper focus-visible:-outline-offset-2 lg:hidden"
          >
            Cancel
          </button>
        )}
      </form>
    </search>
  );
}
