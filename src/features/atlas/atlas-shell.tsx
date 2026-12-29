"use client";

import { useEffect, useMemo, useRef } from "react";
import { CURATED_CITIES } from "@/data/cities";
import { type Atlas, buildIndex, type CityEntry, countWithoutCity, shareOfSamples } from "@/domain/atlas";
import { Globe } from "../globe/globe";
import { type AtlasState, useAtlas } from "./atlas-store";
import { CityIndex, rowId } from "./city-index";
import { CityPanel } from "./city-panel";

export function AtlasShell() {
  const { storage, atlas, unreadable, selection, open, select, deselect } = useAtlas();
  const entries = useMemo(() => buildIndex(CURATED_CITIES, atlas), [atlas]);
  const selected = entries.find(({ city }) => city.id === selection?.cityId);
  const panel = useRef<HTMLElement>(null);
  const lastId = useRef(selection?.cityId);

  useEffect(() => {
    void open();
  }, [open]);

  // Opening a city can hide the row that had the focus, and closing it removes the button that did.
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
    const focused = document.activeElement;
    const isLost = focused === document.body || focused?.getClientRects().length === 0;
    if (isLost && selection) panel.current?.focus({ preventScroll: true });
    if (isLost && !selection && lastId.current) document.getElementById(rowId(lastId.current))?.focus();
    lastId.current = selection?.cityId;
  }, [selection]);

  return (
    <main
      onKeyDown={({ key }) => key === "Escape" && deselect()}
      // Clipped rather than hidden, so that not even moving the focus can push the page out of place.
      className="atlas-layout relative isolate h-dvh overflow-clip"
    >
      {/* On a phone the globe can come so close that it passes underneath the title. The haze keeps that readable. */}
      <div className="pointer-events-none -z-10 -mb-10 bg-linear-to-b from-sky via-60% via-sky/85 to-transparent [grid-area:header] lg:hidden sideways:[grid-area:1/1/-1/2] sideways:mb-0 sideways:border-ink sideways:border-r-2 sideways:bg-none sideways:bg-paper" />

      {/* One card on a wide screen. On a phone the title lies above the globe and the list below it. */}
      <div className="contents lg:m-6 lg:mr-0 lg:flex lg:max-h-[calc(100%-3rem)] lg:flex-col lg:self-start lg:overflow-clip lg:rounded-3xl lg:border-2 lg:border-ink lg:bg-paper lg:[grid-area:1/1/-1/2]">
        <header className="pointer-events-none px-5 pt-5 pb-4 [grid-area:header] lg:px-5 lg:pt-5 lg:pb-3">
          <h1 className="font-extrabold text-[1.625rem] leading-tight tracking-[-0.01em]">Memory Globe</h1>
          <p className="mt-1 min-h-5 text-[0.8125rem] leading-5" role="status">
            {storage === "opening" && "Opening your atlas"}
            {(storage === "saved" || storage === "temporary") && summarise(entries, atlas)}
          </p>
          <noscript>
            <style>{"header [role=status] { display: none }"}</style>
            <p className="mt-3 text-[0.8125rem] leading-5">
              Memory Globe needs JavaScript. Without it, only this list appears.
            </p>
          </noscript>
          <Notice storage={storage} missing={unreadable + countWithoutCity(atlas, entries)} />
        </header>

        <div
          data-part="list"
          className={`-mx-[3px] flex max-h-full min-h-0 flex-col self-start rounded-t-3xl border-2 border-ink border-b-0 bg-paper [grid-area:sheet] lg:mx-0 lg:self-stretch lg:rounded-none lg:border-0 sideways:ml-0 sideways:mr-0.5 sideways:rounded-none sideways:border-0 ${selected ? "max-lg:hidden" : ""}`}
        >
          <div className="fade-end overflow-y-auto overscroll-contain px-2 pt-2 lg:pt-0">
            <CityIndex entries={entries} selectedId={selection?.cityId ?? null} onSelect={select} />
          </div>
        </div>
      </div>

      {/* Always present, because screen readers announce a change to a region but not the arrival of a new one. */}
      <p role="status" className="sr-only">
        {selected?.city.name}
      </p>

      {selected && <CityPanel ref={panel} entry={selected} trips={atlas.trips} onClose={deselect} />}

      <Globe entries={entries} trips={atlas.trips} selection={selection} onSelect={select} />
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
    <p
      key={message}
      role="alert"
      className="mt-3 rounded-xl border-2 border-notice bg-paper px-3 py-2 text-[0.8125rem] leading-5"
    >
      {message}
    </p>
  ));
}
