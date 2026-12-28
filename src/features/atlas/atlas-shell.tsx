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
      {/* Keeps the text readable when the globe is so close that it passes underneath. */}
      <div className="pointer-events-none -z-10 -mb-10 bg-linear-to-b from-ink via-60% via-ink/85 to-transparent [grid-area:header] lg:-mr-24 lg:mb-0 lg:bg-linear-to-r lg:from-ink lg:via-75% lg:via-ink/95 lg:[grid-area:1/1/-1/2] max-lg:[@media(orientation:landscape)_and_(height<32rem)]:bg-ink" />

      <header className="pointer-events-none px-5 pt-5 pb-4 [grid-area:header] lg:px-9 lg:pt-9 lg:pb-6">
        <h1 className="font-serif text-[1.375rem] leading-tight">Memory Globe</h1>
        <p className="mt-1.5 min-h-5 text-[0.8125rem] text-muted leading-5" role="status">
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
        className={`flex max-h-full min-h-0 flex-col self-start bg-ink [grid-area:sheet] lg:bg-transparent lg:pl-6 ${selected ? "max-lg:hidden" : ""}`}
      >
        <div className="fade-end scroll-pt-1 overflow-y-auto overscroll-contain">
          <CityIndex entries={entries} selectedId={selection?.cityId ?? null} onSelect={select} />
        </div>
      </div>

      {/* Always present, because screen readers announce a change to a region but not the arrival of a new one. */}
      <p role="status" className="sr-only">
        {selected?.city.name}
      </p>

      {selected && <CityPanel ref={panel} entry={selected} trips={atlas.trips} onClose={deselect} />}

      <Globe entries={entries} selection={selection} onSelect={select} />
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
