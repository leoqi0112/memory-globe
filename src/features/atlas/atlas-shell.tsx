"use client";

import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { CURATED_CITIES } from "@/data/cities";
import {
  type Atlas,
  buildIndex,
  type CityEntry,
  countWithoutCity,
  entryOf,
  type Filter,
  isUnused,
  passes,
  shareOfSamples,
  tripsShown,
} from "@/domain/atlas";
import type { City } from "@/domain/city";
import { Globe } from "../globe/globe";
import { type AtlasState, useAtlas } from "./atlas-store";
import { CityIndex, rowId } from "./city-index";
import { CityPanel } from "./city-panel";
import { FilterBar } from "./filter-bar";
import { SearchField } from "./search-field";
import { SearchResults } from "./search-results";
import { useSearch } from "./use-search";

export function AtlasShell() {
  const { storage, atlas, unreadable, selection, open, select, deselect, addCity, removeCity } = useAtlas();
  const [filter, setFilter] = useState<Filter | null>(null);
  const entries = useMemo(() => buildIndex(CURATED_CITIES, atlas), [atlas]);
  const cities = useMemo(() => entries.map(({ city }) => city), [entries]);
  const listed = useMemo(() => entries.filter((entry) => passes(entry, filter)), [entries, filter]);
  const search = useSearch(cities);

  // The search also finds cities that are not in the atlas.
  const own = entries.find(({ city }) => city.id === selection?.city.id);
  const selected = useMemo(() => own ?? (selection && entryOf(selection.city, atlas)), [own, selection, atlas]);
  const marked = useMemo(
    () => (selected && !listed.includes(selected) ? [...listed, selected] : listed),
    [listed, selected],
  );
  const shown = useMemo(() => tripsShown(filter), [filter]);

  const field = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const lastId = useRef(selection?.city.id);

  useEffect(() => {
    void open();
  }, [open]);

  // Opening a city can hide the row that had the focus, and closing it removes the button that did.
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
    const focused = document.activeElement;
    const isLost = focused === document.body || focused?.getClientRects().length === 0;
    if (isLost && selection) panel.current?.focus({ preventScroll: true });
    if (isLost && !selection && lastId.current)
      (document.getElementById(rowId(lastId.current)) ?? tabStop(list.current))?.focus();
    lastId.current = selection?.city.id;
  }, [selection]);

  function choose(city: City) {
    select(city);
    search.close();
    // Puts the keyboard of a phone away. On a wide screen, someone may want to look for the next city at once.
    if (!isWide()) field.current?.blur();
  }

  function cancelSearch() {
    // At once, because what the search covered cannot have the focus before it is back.
    flushSync(search.close);
    (panel.current ?? tabStop(list.current))?.focus({ preventScroll: true });
  }

  function onKeyDown({ key, nativeEvent }: KeyboardEvent) {
    // While someone composes a word, as in Japanese, the key belongs to that.
    if (key !== "Escape" || nativeEvent.isComposing) return;
    if (search.typed !== "") {
      search.type("");
      field.current?.focus();
    } else if (search.isOpen && !isWide()) cancelSearch();
    else deselect();
  }

  function changeTo(entry: CityEntry) {
    const { city } = entry;
    if (storage !== "saved" && storage !== "temporary") return null;
    if (!own) return { isIn: false, make: () => addCity(city) };
    const isCurated = CURATED_CITIES.some(({ id }) => id === city.id);
    return isCurated || !isUnused(entry) ? null : { isIn: true, make: () => removeCity(city.id) };
  }

  /** The results lie on top of the list, and on a phone so does the empty search. */
  const covered = search.typed !== "" ? "invisible" : search.isOpen ? "max-lg:invisible" : "";

  return (
    <main
      onKeyDown={onKeyDown}
      // Clipped rather than hidden, so that not even moving the focus can push the page out of place.
      className="atlas-layout relative isolate h-dvh overflow-clip"
    >
      {/* On a phone the globe can come so close that it passes underneath the title. The haze keeps that readable. */}
      <div className="pointer-events-none -z-10 -mb-10 bg-linear-to-b from-sky via-60% via-sky/85 to-transparent [grid-area:header] lg:hidden sideways:[grid-area:1/1/-1/2] sideways:mb-0 sideways:border-ink sideways:border-r-2 sideways:bg-none sideways:bg-paper" />

      {/* One card on a wide screen. On a phone the title lies above the globe and the list below it. */}
      <div className="contents lg:m-6 lg:mr-0 lg:flex lg:max-h-[calc(100%-3rem)] lg:flex-col lg:self-start lg:overflow-clip lg:rounded-3xl lg:border-2 lg:border-ink lg:bg-paper lg:[grid-area:1/1/-1/2]">
        <header className="pointer-events-none relative px-5 pt-5 pb-4 [grid-area:header] lg:px-5 lg:pt-5 lg:pb-3">
          <div className={search.isOpen ? "max-lg:invisible" : ""}>
            <h1 className="font-extrabold text-[1.625rem] leading-tight tracking-[-0.01em]">Memory Globe</h1>
            <p className="mt-1 min-h-5 text-[0.8125rem] leading-5" role="status">
              {storage === "opening" && "Opening your atlas"}
              {(storage === "saved" || storage === "temporary") && summarise(entries, atlas)}
            </p>
          </div>
          <SearchField
            ref={field}
            search={search}
            onEnter={() => {
              const [first] = [...search.found.inAtlas, ...search.found.others];
              if (first) choose(first);
            }}
            onDown={() => {
              const [row] = [results.current, list.current].flatMap((part) => part?.querySelector("button") ?? []);
              row?.focus();
            }}
            onCancel={cancelSearch}
          />
          <noscript>
            <style>
              {
                "header [role=status], search, fieldset { display: none } [data-part=list] { visibility: visible !important }"
              }
            </style>
            <p className="mt-3 text-[0.8125rem] leading-5">
              Memory Globe needs JavaScript. Without it, only this list appears.
            </p>
          </noscript>
          <Notice storage={storage} missing={unreadable + countWithoutCity(atlas, entries)} />
        </header>

        {/* The results of a search lie on top of the list, which keeps its place. On a phone they cover the globe too. */}
        <div className="contents lg:grid lg:min-h-0 lg:grid-rows-[minmax(0,1fr)]">
          <div
            data-part="list"
            // It is held back because cities that someone has added would push their way in among those already there.
            // On a phone it keeps its height, or a filter would move its own button from under the finger, and the globe.
            className={`@container -mx-[3px] flex max-h-full min-h-[46dvh] flex-col self-start rounded-t-3xl border-2 border-ink border-b-0 bg-paper [grid-area:sheet] lg:mx-0 lg:min-h-0 lg:self-stretch lg:rounded-none lg:border-0 lg:[grid-area:1/1] sideways:ml-0 sideways:mr-0.5 sideways:min-h-0 sideways:rounded-none sideways:border-0 ${selected ? "max-lg:hidden" : ""} ${storage === "opening" ? "hold-back" : covered}`}
          >
            {storage !== "newer" && <FilterBar filter={filter} onFilter={setFilter} />}
            <div ref={list} className="fade-end overflow-y-auto overscroll-contain px-2">
              <CityIndex
                entries={listed}
                selectedId={selection?.city.id ?? null}
                onSelect={select}
                onLeave={() => field.current?.focus()}
              />
              {listed.length === 0 && filter && (
                <p className="px-3 py-3 text-[0.9375rem] text-muted leading-relaxed">{NOTHING[filter]}</p>
              )}
            </div>
          </div>

          {search.isOpen && (
            <div
              data-part="results"
              className={`z-10 -mx-[3px] flex min-h-0 flex-col rounded-t-3xl border-2 border-ink border-b-0 bg-paper [grid-column:1/-1] [grid-row:2/-1] lg:mx-0 lg:rounded-none lg:border-0 lg:[grid-area:1/1] sideways:[grid-area:sheet] sideways:ml-0 sideways:mr-0.5 sideways:rounded-none sideways:border-0 ${search.typed === "" ? "lg:hidden" : ""}`}
            >
              {/* The padding lets the last row be moved above the keyboard of a phone. */}
              <div className="fade-end overflow-y-auto overscroll-contain px-2 pt-2 max-lg:pb-[50dvh] lg:pt-0">
                <SearchResults
                  ref={results}
                  search={search}
                  atlas={atlas}
                  onSelect={choose}
                  onLeave={() => field.current?.focus()}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Always present, because screen readers announce a change to a region but not the arrival of a new one. */}
      <p role="status" className="sr-only">
        {selected && (own ? selected.city.name : `${selected.city.name}, not in your atlas yet`)}
      </p>

      {selection && selected && (
        <CityPanel
          ref={panel}
          selection={selection}
          entry={selected}
          trips={atlas.trips}
          change={changeTo(selected)}
          isCovered={search.isOpen}
          onClose={deselect}
        />
      )}

      <Globe
        entries={marked}
        trips={atlas.trips}
        cities={cities}
        shown={shown}
        selection={selection}
        onSelect={select}
      />
    </main>
  );
}

/** Whether list, globe and panel stand side by side. The same limit as in the stylesheet. */
const isWide = () => matchMedia("(width >= 64rem)").matches;

/** The row at which the Tab key enters the list. */
const tabStop = (list: HTMLElement | null) => list?.querySelector<HTMLElement>("[tabindex='0']");

const NOTHING: Record<Filter, string> = {
  visited: "No city visited yet.",
  wishlist: "Nothing on the wishlist yet.",
  planned: "No trip planned yet.",
};

const SAMPLE_NOTE = { none: "", some: ", including sample travels", all: ", all invented samples" };

function summarise(entries: CityEntry[], atlas: Atlas): string {
  const visited = entries.filter(({ visits }) => visits.length > 0).length;
  const wished = entries.filter((entry) => entry.wished).length;
  if (visited + wished === 0) return "No cities visited or on the wishlist yet";
  return `${visited} visited, ${wished} on the wishlist${SAMPLE_NOTE[shareOfSamples(atlas)]}`;
}

function Notice({ storage, missing }: { storage: AtlasState["storage"]; missing: number }) {
  const messages = [
    storage === "temporary" &&
      "This browser's storage could not be opened, so nothing you do here will be saved. Anything saved earlier has not been changed.",
    storage === "newer" &&
      "This atlas was saved by a newer version of Memory Globe. It has not been changed. Open it with that version.",
    missing > 0 && `${missing} saved ${missing === 1 ? "entry" : "entries"} could not be shown. Nothing was deleted.`,
  ].filter((message) => message !== false);

  return messages.map((message) => (
    <p
      key={message}
      role="alert"
      className="mt-3 rounded-xl border-2 border-notice bg-paper px-3 py-2 text-[0.8125rem] leading-5"
    >
      {message}
    </p>
  ));
}
