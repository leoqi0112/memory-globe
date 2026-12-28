"use client";

import { useEffect, useMemo } from "react";
import { CURATED_CITIES } from "@/data/cities";
import { type Atlas, buildIndex, type CityEntry, countWithoutCity, shareOfSamples } from "@/domain/atlas";
import { type AtlasState, useAtlas } from "./atlas-store";
import { CityIndex } from "./city-index";
import { CityPlate } from "./city-plate";

export function AtlasShell() {
  const { storage, atlas, unreadable, selectedId, open, select } = useAtlas();
  const entries = useMemo(() => buildIndex(CURATED_CITIES, atlas), [atlas]);
  const selected = entries.find(({ city }) => city.id === selectedId);

  useEffect(() => {
    void open();
  }, [open]);

  return (
    <main className="grid h-dvh grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-[28rem_minmax(0,1fr)] lg:grid-rows-1">
      <div className="fade-end scroll-pt-1 overflow-y-auto overscroll-contain lg:pt-10 lg:pl-9">
        <header className="px-5 pt-6 pb-5 lg:px-3 lg:pt-0 lg:pb-7">
          <h1 className="font-serif text-[1.375rem] leading-tight">Memory Globe</h1>
          <p className="mt-1.5 min-h-5 text-[0.8125rem] text-muted leading-5" role="status">
            {storage === "opening" && "Opening your atlas"}
            {(storage === "saved" || storage === "temporary") && summarise(entries, atlas)}
          </p>
          <noscript>
            <p className="mt-3 text-[0.8125rem] leading-5">
              Memory Globe needs JavaScript. Without it, only this list appears.
            </p>
          </noscript>
          <Notice storage={storage} missing={unreadable + countWithoutCity(atlas, entries)} />
        </header>
        <CityIndex entries={entries} selectedId={selectedId} onSelect={select} />
      </div>

      {/* Always present, because screen readers announce a change to a region but not the arrival of a new one. */}
      <p role="status" className="sr-only">
        {selected?.city.name}
      </p>

      <section
        key={selectedId}
        aria-label="Selected city"
        // Focusable because it can scroll, which must also work from the keyboard.
        // biome-ignore lint/a11y/noNoninteractiveTabindex: see above
        tabIndex={0}
        className="flex max-h-[46dvh] flex-col overflow-y-auto overscroll-contain border-line border-t px-5 py-5 focus-visible:outline-2 focus-visible:outline-paper focus-visible:-outline-offset-2 lg:max-h-none lg:border-0 lg:px-24 lg:py-14"
      >
        <div className="lg:mt-auto">
          {selected ? (
            <CityPlate entry={selected} trips={atlas.trips} />
          ) : (
            <p className="font-serif text-lg text-muted lg:text-2xl">Choose a city.</p>
          )}
        </div>
      </section>
    </main>
  );
}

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
    <p key={message} role="alert" className="mt-3 border-notice border-l-2 pl-3 text-[0.8125rem] text-paper leading-5">
      {message}
    </p>
  ));
}
