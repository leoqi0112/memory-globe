"use client";

import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { CURATED_CITIES } from "@/data/cities";
import {
  type Atlas,
  allCities,
  buildIndex,
  type CityEntry,
  countWithoutCity,
  entryOf,
  type Filter,
  isUnused,
  passes,
  shareOfSamples,
} from "@/domain/atlas";
import type { City } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import { progressOf, worthOf } from "@/domain/progress";
import { timelineOf } from "@/domain/timeline";
import type { Trip } from "@/domain/trip";
import { AssistantBar } from "../assistants/assistant-bar";
import { JobNews } from "../assistants/job-news";
import { useJobs } from "../assistants/jobs";
import type { Aim } from "../globe/create-globe";
import { Globe } from "../globe/globe";
import { type AtlasState, chosenTrip, nameIn, type Selection, useAtlas } from "./atlas-store";
import { BadgeIndex } from "./badge-index";
import { CityIndex } from "./city-index";
import { CityPlate } from "./city-plate";
import { Colophon } from "./colophon";
import { FilterBar } from "./filter-bar";
import { Hud } from "./hud";
import { Panel } from "./panel";
import { pictureOf, type View } from "./picture";
import { Rewards } from "./rewards";
import { rowId } from "./rows";
import { SearchField } from "./search-field";
import { SearchResults } from "./search-results";
import { TokenPaints } from "./status-mark";
import { TripIndex } from "./trip-index";
import { TripPlate } from "./trip-plate";
import { UnsavedNotice } from "./unsaved-notice";
import { useReplay } from "./use-replay";
import { useRewards } from "./use-rewards";
import { useSearch } from "./use-search";
import { useStorage } from "./use-storage";
import { ViewBar } from "./view-bar";
import { YearIndex } from "./year-index";

export function AtlasShell() {
  const { storage, atlas, unreadable, isUnsaved, selection, pick, pickTrip, deselect, ...actions } = useAtlas();
  useStorage();
  const [filter, setFilter] = useState<Filter | null>(null);
  const [asked, setAsked] = useState<{ view: View; during: Selection | null }>({ view: "cities", during: null });
  // While someone puts a trip together, the list offers the cities for it, unless they ask for something else then.
  const isEditing = selection?.isEditing === true;
  const view = isEditing && asked.during !== selection ? "cities" : asked.view;
  const entries = useMemo(() => buildIndex(CURATED_CITIES, atlas), [atlas]);
  // On its own, because the search and the globe have to start afresh whenever it changes.
  const cities = useMemo(() => allCities(CURATED_CITIES, atlas.cities), [atlas.cities]);
  const listed = useMemo(() => entries.filter((entry) => passes(entry, filter)), [entries, filter]);
  const nameOf = useMemo(() => nameIn(atlas), [atlas]);
  const timeline = useMemo(() => timelineOf(entries, atlas.trips), [entries, atlas.trips]);
  const isOpen = storage === "saved" || storage === "temporary";
  const progress = useMemo(() => progressOf(entries, atlas.trips), [entries, atlas.trips]);
  const news = useRewards(isOpen ? progress : null);
  const search = useSearch(cities);
  const replay = useReplay(selection !== null);
  // Someone can delete everything that happened in a year while its replay waits.
  const scene = timeline.years.some(({ year }) => year === replay.scene?.year) ? replay.scene : null;

  // The search also finds cities that are not in the atlas.
  const own = entries.find(({ city }) => city.id === selection?.city?.id);
  const selected = useMemo(
    () => own ?? (selection?.city ? entryOf(selection.city, atlas) : null),
    [own, selection, atlas],
  );
  const chosen = chosenTrip({ selection, atlas });
  const job = useJobs(({ jobs }) => chosen && jobs[chosen.id]) ?? undefined;
  // What an assistant has just made is shown as if it was part of the trip already, also on the globe.
  const trip = useMemo(() => (chosen && job?.step.at === "done" ? job.step.finish(chosen) : chosen), [chosen, job]);
  const trips = useMemo(
    () => (trip === chosen ? atlas.trips : atlas.trips.map((one) => (one === chosen && trip ? trip : one))),
    [atlas.trips, chosen, trip],
  );

  const { marks, shown } = useMemo(() => {
    const past = scene && timeline.years.filter(({ year }) => year <= scene.year);
    return pictureOf({ ...{ view, filter, entries, isEditing, trip, past, trips }, city: selected });
  }, [view, filter, entries, trips, selected, trip, isEditing, timeline, scene]);

  /** The city where the day is spent that someone has just opened in the plan. It counts until they turn elsewhere. */
  const [read, setRead] = useState<{ city: CityId; in: Trip; during: Selection } | null>(null);
  const readCity = read?.in === trip && read?.during === selection ? read?.city : null;

  // The stops that the camera has to show: all of them, or for someone who puts a trip together, the one they have just
  // added. As text, because that stays the same while they write about it.
  const ahead = trip?.stops
    .slice(isEditing ? -1 : 0)
    .map(({ cityId }) => cityId)
    .join(" ");
  const aim = useMemo((): Aim => {
    if (selection?.city) return { city: selection.city };
    if (!selection) return scene?.aim ?? null;
    const stops = ahead?.split(" ").flatMap((id) => cities.find((city) => city.id === id) ?? []) ?? [];
    const [stop] = stops;
    if (!stop) return null;
    if (selection.isEditing) return { inSight: stop };
    const place = stops.find(({ id }) => id === readCity);
    return place ? { city: place } : { cities: stops, trips: [selection.trip.id], isFar: false };
  }, [selection, ahead, cities, scene, readCity]);

  const field = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const openId = selection?.city?.id ?? selection?.trip?.id;
  const lastId = useRef(openId);

  // Opening a city or a trip can hide the row that had the focus, and closing it removes the button that did.
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
    const focused = document.activeElement;
    const isLost = focused === document.body || focused?.getClientRects().length === 0;
    if (isLost && selection) panel.current?.focus({ preventScroll: true });
    if (isLost && !selection && lastId.current)
      (document.getElementById(rowId(lastId.current)) ?? tabStop(list.current))?.focus();
    lastId.current = selection?.city?.id ?? selection?.trip?.id;
  }, [selection]);

  // What an assistant has to say next begins at the top as well.
  const step = job?.step.at;
  const lastStep = useRef(step);
  useEffect(() => {
    if (lastStep.current === step) return;
    lastStep.current = step;
    panel.current?.scrollTo(0, 0);
    // In a low window, the name of the trip takes up all the room.
    const card = panel.current?.querySelector<HTMLElement>("[data-part=assistant]");
    if (card && panel.current && card.offsetTop > panel.current.clientHeight / 2) card.scrollIntoView();
  }, [step]);

  // The notice about unsaved changes takes its buttons with it.
  const wasUnsaved = useRef(isUnsaved);
  useEffect(() => {
    if (wasUnsaved.current && !isUnsaved && document.activeElement === document.body)
      (panel.current ?? tabStop(list.current))?.focus({ preventScroll: true });
    wasUnsaved.current = isUnsaved;
  }, [isUnsaved]);

  function show(next: View) {
    setAsked({ view: next, during: selection });
    replay.stop();
  }

  function choose(city: City) {
    pick(city);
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
    else if (isEditing) actions.editTrip(false);
    else if (selection) deselect();
    else replay.stop();
  }

  function changeTo(entry: CityEntry) {
    const { city } = entry;
    if (!isOpen) return null;
    if (!own) return { isIn: false, make: () => actions.addCity(city) };
    const isCurated = CURATED_CITIES.some(({ id }) => id === city.id);
    return isCurated || !isUnused(entry) ? null : { isIn: true, make: () => actions.removeCity(city.id) };
  }

  /** The results lie on top of the list, and on a phone so does the empty search. */
  const covered = search.typed !== "" ? "invisible" : search.isOpen ? "max-lg:invisible" : "";

  return (
    <main
      onKeyDown={onKeyDown}
      // Clipped rather than hidden, so that not even moving the focus can push the page out of place.
      className="atlas-layout relative isolate h-dvh overflow-clip"
    >
      <TokenPaints />
      {/* One column on a wide screen. On a phone the score lies above the globe and the list below it. */}
      <div className="contents lg:flex lg:max-h-full lg:flex-col lg:gap-4 lg:self-start lg:p-4 lg:pb-5 lg:[grid-area:1/1/-1/2]">
        <header className="window m-2 mb-3 p-3 [grid-area:header] lg:m-0 lg:p-4 sideways:mr-2">
          <div className="relative">
            <div className={search.isOpen ? "max-lg:invisible" : ""}>
              <Hud progress={isOpen ? progress : null} />
              {/* In a window that is hardly taller than a few rows, the list needs the room more. */}
              <p className="mt-2 min-h-4 text-[0.8125rem] text-muted leading-tight squat:sr-only" role="status">
                {storage === "opening" && "Opening your atlas"}
                {isOpen && summarise(entries, atlas)}
              </p>
            </div>
            <SearchField
              ref={field}
              search={search}
              label={isEditing ? "Find a city to add" : "Find a city"}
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
          </div>
          <noscript>
            <style>
              {
                "header [role=status], header [role=progressbar], search, nav, fieldset { display: none } [data-part=list] { visibility: visible !important }"
              }
            </style>
            <p className="mt-3 text-[0.8125rem] leading-snug">
              Memory Globe needs JavaScript. Without it, only this list appears.
            </p>
          </noscript>
          <Notice
            storage={storage}
            missing={Object.values(unreadable).flat().length + countWithoutCity(atlas, entries)}
          />
          {isUnsaved && !selection && (
            <div className="mt-3">
              <UnsavedNotice />
            </div>
          )}
        </header>

        {/* The results of a search lie on top of the list, which keeps its place. On a phone they cover the globe too. */}
        <div className="contents lg:grid lg:min-h-0 lg:grid-rows-[minmax(0,1fr)]">
          <div
            data-part="list"
            // It is held back because cities that someone has added would push their way in among those already there.
            // On a phone it keeps its height, or a filter would move its own button from under the finger, and the globe.
            className={`sheet @container flex max-h-full min-h-[48dvh] flex-col self-start overflow-clip [grid-area:sheet] lg:min-h-0 lg:self-stretch lg:[grid-area:1/1] sideways:mx-2 sideways:mb-3 sideways:max-h-[calc(100%-0.75rem)] sideways:min-h-0 squat:overflow-y-auto ${selection ? "max-lg:hidden" : ""} ${storage === "opening" ? "hold-back" : covered}`}
          >
            {storage !== "newer" && <ViewBar view={view} onView={show} />}
            {storage !== "newer" && view === "cities" && <FilterBar filter={filter} onFilter={setFilter} />}
            <div
              key={view}
              ref={list}
              // Every other list has a row that can be focused, so that it can be scrolled from the keyboard as well.
              {...(view === "badges" && { role: "group", tabIndex: 0, "aria-label": "Badges" })}
              className="fade-ends overflow-y-auto overscroll-contain focus-visible:-outline-offset-4 squat:overflow-visible"
            >
              {view === "cities" && (
                <>
                  <CityIndex
                    entries={listed}
                    selectedId={selection?.city?.id ?? null}
                    onSelect={pick}
                    onLeave={() => field.current?.focus()}
                  />
                  {listed.length === 0 && filter && (
                    <p className="px-4 py-2 text-[0.9375rem] text-muted leading-relaxed">{NOTHING[filter]}</p>
                  )}
                  <Colophon />
                </>
              )}
              {view === "trips" && (
                <TripIndex
                  trips={atlas.trips}
                  entries={entries}
                  nameOf={nameOf}
                  selectedId={trip?.id ?? null}
                  onLeave={() => field.current?.focus()}
                />
              )}
              {view === "timeline" && (
                <YearIndex {...timeline} replay={replay} onStart={deselect} onLeave={() => field.current?.focus()} />
              )}
              {view === "badges" && <BadgeIndex badges={progress.badges} />}
            </div>
          </div>

          {search.isOpen && (
            <div
              data-part="results"
              className={`sheet z-10 flex min-h-0 flex-col overflow-clip [grid-column:1/-1] [grid-row:2/-1] lg:self-start lg:[grid-area:1/1] lg:max-h-full sideways:mx-2 sideways:mb-3 sideways:[grid-area:sheet] ${search.typed === "" ? "lg:hidden" : ""}`}
            >
              {/* The padding lets the last row be moved above the keyboard of a phone. */}
              <div className="fade-ends overflow-y-auto overscroll-contain max-lg:pb-[50dvh]">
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
        {selection?.trip?.name}
        {job?.step.at === "done" && `, the ${job.kind} is ready`}
        {!selection && scene?.year}
      </p>

      {selection && (
        <Panel
          ref={panel}
          label={selection.trip ? "Selected trip" : "Selected city"}
          selection={job?.step.at === "done" ? job.step : selection}
          isCovered={search.isOpen}
          onClose={deselect}
          foot={trip && job && <AssistantBar {...{ trip, job, entries, nameOf }} />}
        >
          {selected && (
            <CityPlate
              entry={selected}
              trips={trips}
              change={changeTo(selected)}
              worth={worthOf(selected.city, progress)}
            />
          )}
          {trip && (
            <TripPlate
              key={trip.id}
              {...{ trip, job, isEditing, entries, nameOf }}
              onRead={(city) => setRead({ city, in: trip, during: selection })}
              onFind={() => {
                search.open();
                field.current?.focus();
              }}
              onDelete={() => {
                // There it can be brought back.
                show("trips");
                actions.deleteTrip(trip);
              }}
            />
          )}
        </Panel>
      )}

      <Globe {...{ marks, cities, trips, shown, aim }} onSelect={pick} onSelectTrip={pickTrip} />
      <Rewards news={news}>
        <JobNews trips={atlas.trips} openId={selection?.trip?.id} onOpen={actions.selectTrip} />
      </Rewards>
      {scene && !selection && (
        // The years of the timeline, as large as the number of a level. For screen readers they are above.
        <p
          key={scene.year}
          aria-hidden="true"
          style={{ textShadow: OUTLINE }}
          className="display drop-in pointer-events-none self-end px-5 pb-3 text-[clamp(3rem,min(8vw,16dvh),7rem)] tabular-nums leading-none [grid-area:space] lg:px-8 lg:pb-6"
        >
          {scene.year}
        </p>
      )}
    </main>
  );
}

/** Black shadows all around large letters, because the edge that a browser can draw has spikes at their corners. */
const OUTLINE = Array.from({ length: 24 }, (_, i) => {
  const [x, y] = [Math.cos, Math.sin].map((part) => (0.07 * part((i * Math.PI) / 12)).toFixed(3));
  return `${x}em ${y}em var(--color-ink)`;
}).join();

/** Whether list, globe and panel stand side by side. The same limit as in the stylesheet. */
const isWide = () => matchMedia("(width >= 64rem)").matches;

/** The row at which the Tab key enters the list, or the list itself where it has none. */
const tabStop = (list: HTMLElement | null) =>
  list?.tabIndex === 0 ? list : list?.querySelector<HTMLElement>("[tabindex='0']");

const NOTHING: Record<Filter, string> = {
  visited: "No city visited yet.",
  wishlist: "Nothing on the wishlist yet.",
  planned: "No trip planned yet.",
};

const SAMPLE_NOTE = { none: "", some: ", some samples", all: ", all samples" };

function summarise(entries: CityEntry[], atlas: Atlas): string {
  const visited = entries.filter(({ visits }) => visits.length > 0).length;
  const wished = entries.filter((entry) => entry.wished).length;
  if (visited + wished === 0) return "No cities visited or on the wishlist yet";
  return `${visited} visited, ${wished} on the wishlist${SAMPLE_NOTE[shareOfSamples(atlas)]}`;
}

function Notice({ storage, missing }: { storage: AtlasState["storage"]; missing: number }) {
  const messages = [
    storage === "temporary" &&
      "This browser's storage could not be opened, so nothing you do here will be saved. You can export it, below the list. Anything saved earlier has not been changed.",
    storage === "newer" &&
      "This atlas was saved by a newer version of Memory Globe. It has not been changed. Open it with that version.",
    missing > 0 && `${missing} saved ${missing === 1 ? "entry" : "entries"} could not be shown. Nothing was deleted.`,
  ].filter((message) => message !== false);

  return messages.map((message) => (
    <p key={message} role="alert" className="mt-3 border-notice border-l-4 pl-3 text-[0.8125rem] leading-snug">
      {message}
    </p>
  ));
}
