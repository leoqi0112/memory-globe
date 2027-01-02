import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { withoutPlan } from "@/ai/architect";
import type { CityEntry } from "@/domain/atlas";
import { formatDateRange } from "@/domain/dates";
import type { CityId } from "@/domain/ids";
import type { NameOf, Trip } from "@/domain/trip";
import { canBegin } from "../assistants/assistant-bar";
import { ASSISTANTS, AssistantCard } from "../assistants/assistant-card";
import { type Job, useJobs } from "../assistants/jobs";
import { PlanCard } from "../assistants/plan-card";
import { StoryCard } from "../assistants/story-card";
import { chosenTrip, useAtlas } from "./atlas-store";
import { Button } from "./button";
import { RouteMark } from "./route-mark";
import { useStay } from "./stay-fields";
import { TripFields } from "./trip-fields";
import { TripRoute } from "./trip-route";

type Props = {
  /** With the new plan or story in it, for as long as someone thinks about keeping that. */
  trip: Trip;
  job: Job | undefined;
  isEditing: boolean;
  entries: CityEntry[];
  nameOf: NameOf;
  /** Opens the search for the next city. */
  onFind: () => void;
  onDelete: () => void;
  onRead: (city: CityId) => void;
};

/** The selected trip: where it leads and when, to read or to change. */
export function TripPlate({ trip, job, isEditing, entries, nameOf, onFind, onDelete, onRead }: Props) {
  const { storage, editTrip, saveTrip } = useAtlas();
  // Nobody knows how long a trip lasts before it is over, so its dates may lie in the future.
  const stay = useStay(trip, (dates) => saveTrip({ ...trip, ...dates }), "9999");
  const isPlanned = trip.status === "planned";
  const dates = trip.start && formatDateRange(trip.start, trip.end);
  const canChange = storage === "saved" || storage === "temporary";
  const root = useFocusKept(job?.step.at);

  function onKeyDown(event: KeyboardEvent) {
    // While someone composes a word, as in Japanese, the key belongs to that.
    if (event.key !== "Escape" || !isEditing || event.nativeEvent.isComposing) return;
    // Only out of the fields, not out of the trip.
    event.stopPropagation();
    stay.forget();
    editTrip(false);
  }

  return (
    <article ref={root} onKeyDown={onKeyDown} className="@container">
      <header className="px-4 pt-7 lg:px-5 lg:pt-5">
        <h2 className="display wrap-anywhere pr-14 text-balance text-[clamp(1.25rem,min(7cqi,11dvh),1.875rem)] leading-[1.15]">
          {trip.name}
        </h2>
        <p className="mt-2 flex items-center gap-2.5 text-muted text-sm">
          <RouteMark isPlanned={isPlanned} />
          {isPlanned ? `Planned${dates ? ` for ${dates}` : ""}` : `Completed${dates ? `, ${dates}` : ""}`}
        </p>
      </header>
      <div className="grid gap-4 p-4 lg:p-5">
        {canChange && !job && (
          <div className="flex flex-wrap gap-2">
            {/* One and the same button for both, so that it keeps the focus. */}
            <Button
              icon={isEditing ? "check" : "pencil"}
              isMain={isEditing}
              onClick={() => (isEditing ? stay.check() && editTrip(false) : editTrip(true))}
            >
              {isEditing ? "Done" : "Edit"}
            </Button>
            {!isEditing && trip.stops.some(({ cityId }) => nameOf(cityId)) && <AssistantKey trip={trip} />}
          </div>
        )}
        {isEditing ? (
          <TripFields trip={trip} stay={stay} nameOf={nameOf} onFind={onFind} onDelete={onDelete} />
        ) : (
          <>
            {job && job.step.at !== "done" ? (
              <AssistantCard {...{ trip, job, nameOf }} canBegin={canBegin(job, trip, entries)} />
            ) : (
              <Results trip={trip} entries={entries} canChange={canChange && !job} />
            )}
            <TripRoute trip={trip} entries={entries} onRead={onRead} />
            {trip.notes.trim() && (
              <p className="wrap-anywhere card whitespace-pre-line text-pretty p-3.5 text-[0.9375rem] leading-relaxed">
                {trip.notes}
              </p>
            )}
          </>
        )}
      </div>
    </article>
  );
}

/** Calls the assistant for this kind of trip: the one that plans, or the one that tells. */
function AssistantKey({ trip }: { trip: Trip }) {
  const begin = useJobs((state) => state.begin);
  const isPlanned = trip.status === "planned";
  const hasResult = isPlanned ? trip.plan : trip.story;
  const [first, again] = isPlanned ? ["Plan the days", "Plan again"] : ["Write the story", "Write it again"];
  return (
    <Button
      data-part="assistant-key"
      icon={ASSISTANTS[isPlanned ? "plan" : "story"].icon}
      isMain={!hasResult}
      onClick={() => begin(trip)}
    >
      {hasResult ? again : first}
    </Button>
  );
}

/** What the assistants have made of this trip. */
function Results({ trip, entries, canChange }: { trip: Trip; entries: CityEntry[]; canChange: boolean }) {
  const saveTrip = useAtlas((state) => state.saveTrip);
  /** What has just been removed. It can come back for as long as nothing else has changed since. */
  const [removed, setRemoved] = useState<{ what: Job["kind"]; before: Trip; after: Trip | null } | null>(null);
  const undo = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const { plan, story, status } = trip;

  function remove(what: Job["kind"], without: Trip) {
    flushSync(() => {
      saveTrip(without);
      setRemoved({ what, before: trip, after: chosenTrip(useAtlas.getState()) });
    });
    // The button that had the focus is gone.
    undo.current?.focus();
  }

  function takeBack(before: Trip) {
    flushSync(() => {
      saveTrip(before);
      setRemoved(null);
    });
    root.current?.querySelector<HTMLElement>("[data-part=assistant]")?.focus({ preventScroll: true });
  }

  const removal = (what: Job["kind"], without: Trip) =>
    canChange && (
      <Button icon="bin" onClick={() => remove(what, without)} className="justify-self-start">
        Remove
      </Button>
    );

  return (
    <div ref={root} className="contents">
      {status === "completed" && story && (
        <StoryCard trip={trip} story={story} entries={entries}>
          {removal("story", { ...trip, story: null })}
        </StoryCard>
      )}
      {status === "planned" && plan && (
        <PlanCard trip={trip} plan={plan}>
          {removal("plan", withoutPlan(trip))}
        </PlanCard>
      )}
      {/* Always present, because screen readers announce a change to a region but not the arrival of a new one. */}
      <div role="status" className="empty:sr-only">
        {removed?.after === trip && (
          <p className="flex items-center gap-4 text-[0.8125rem] text-muted">
            The {removed.what} is gone.
            <Button ref={undo} icon="undo" onClick={() => takeBack(removed.before)} className="text-paper">
              Undo
            </Button>
          </p>
        )}
      </div>
    </div>
  );
}

/** Each step of an assistant takes away the button that led to it. The focus then goes on to what has come instead. */
function useFocusKept(step: string | undefined) {
  const root = useRef<HTMLElement>(null);
  const last = useRef(step);
  useEffect(() => {
    if (step === last.current) return;
    last.current = step;
    if (document.activeElement !== document.body) return;
    const next = step ? "[data-part=assistant]" : "[data-part=assistant-key]";
    root.current?.querySelector<HTMLElement>(next)?.focus({ preventScroll: true });
  }, [step]);
  return root;
}
