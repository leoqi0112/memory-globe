import type { ReactNode } from "react";
import type { ProblemKind } from "@/ai/assistant";
import type { Author } from "@/domain/plan";
import type { NameOf, Trip } from "@/domain/trip";
import { Gauge } from "../atlas/gauge";
import { Icon, type IconName } from "../atlas/icon";
import { ArchitectFields } from "./architect-fields";
import { type Job, type Step, useJobs } from "./jobs";

/** The two assistants: one for the trips to come, and one for those that were made. */
export const ASSISTANTS: Record<Job["kind"], { name: string; icon: IconName; about: string }> = {
  plan: {
    ...{ name: "Trip Architect", icon: "route" },
    about: "Shares out the days between your stops, and fills them with things to do.",
  },
  story: {
    ...{ name: "Trip Historian", icon: "story" },
    about: "Turns your dates, stars and notes into a story that you can read, copy and save.",
  },
};

type Props = { trip: Trip; job: Job; canBegin: boolean; nameOf: NameOf };

/** An assistant before there is a result: what someone would like, how far it is, or what went wrong. */
export function AssistantCard({ trip, job, canBegin, nameOf }: Props) {
  const { author, wish } = useJobs();
  const { kind, step } = job;
  const { name, about } = ASSISTANTS[kind];
  const [first] = trip.stops;

  if (step.at === "working")
    return (
      <Card kind={kind} title={name} by={author} isBusy>
        {author === "claude" ? <Progress step={step} kind={kind} /> : <p>Putting it together</p>}
      </Card>
    );

  if (step.at === "failed")
    return (
      <Card kind={kind} title={name} by={author}>
        <div role="alert" className="border-notice border-l-2 pl-3 text-[0.9375rem] leading-relaxed">
          <p>{PROBLEMS[step.problem]}</p>
          {step.explanation && <p className="wrap-anywhere mt-2 text-muted text-sm">“{step.explanation}”</p>}
        </div>
      </Card>
    );

  return (
    <Card kind={kind} title={name} by={author}>
      <p className="text-pretty text-[0.9375rem] text-muted leading-relaxed">{canBegin ? about : NOTHING_TO_TELL}</p>
      {kind === "plan" && (
        <ArchitectFields
          trip={trip}
          firstStop={(first && nameOf(first.cityId)) ?? "The first one"}
          wishes={job.wishes}
          onChange={(wishes) => wish(trip.id, wishes)}
        />
      )}
      {canBegin && <Terms author={author} kind={kind} />}
    </Card>
  );
}

const NOTHING_TO_TELL =
  "There is nothing to tell from yet. Write a few words about one of the stops, or in the notes of the trip.";

type CardProps = {
  kind: Job["kind"];
  title: string;
  /** Who does the work, unless the card says so elsewhere or nobody knows yet. */
  by?: Author | null;
  isBusy?: boolean;
  children: ReactNode;
};

export function Card({ kind, title, by = null, isBusy = false, children }: CardProps) {
  return (
    <section
      aria-label={ASSISTANTS[kind].name}
      data-part="assistant"
      // So that it can take over the focus from a button that has gone with the step before.
      tabIndex={-1}
      className="card grid gap-4 p-4 outline-none"
    >
      <h3 className="display flex items-start gap-2.5 text-[1.0625rem] leading-snug">
        <Icon
          name={ASSISTANTS[kind].icon}
          className={`mt-0.5 size-5 text-route ${isBusy ? "motion-safe:animate-pulse" : ""}`}
        />
        <span className="wrap-anywhere flex-1 text-balance">{title}</span>
        {by && <AuthorTag by={by} />}
      </h3>
      {children}
    </section>
  );
}

/** Nobody should take a sample for the work of an AI, or the other way round. */
export const AuthorTag = ({ by }: { by: Author }) => (
  <span
    className={`shrink-0 rounded-full border px-2 font-medium text-xs leading-5 tracking-normal ${by === "claude" ? "border-line text-muted" : "border-notice/50 text-notice"}`}
  >
    {by === "claude" ? "Claude" : "Sample"}
  </span>
);

function Progress({ step: { done, of }, kind }: { step: Extract<Step, { at: "working" }>; kind: Job["kind"] }) {
  // At first it reads and thinks, and nobody can say for how long.
  const text = done === 0 ? "Claude is thinking it through" : `${kind === "plan" ? "Day" : "Chapter"} ${done} of ${of}`;
  return (
    <div className="grid gap-2.5">
      <p className="text-[0.9375rem] tabular-nums">{text}</p>
      <Gauge value={done} most={Math.max(of, 1)} label="Progress" text={text} />
      <p className="mt-1 text-pretty text-[0.8125rem] text-muted leading-relaxed">
        This can take a few minutes. You can look around meanwhile.
      </p>
    </div>
  );
}

/** Who does the work, and what they get to know for it. It is there before anyone asks for it. */
function Terms({ author, kind }: { author: Author | null; kind: Job["kind"] }) {
  const text = author && (author === "claude" ? `${SENT[kind]} ${PAID}` : `${SAMPLE[kind]} ${HOW_TO_ASK}`);
  return (
    <p className="min-h-10 text-pretty border-line border-t pt-3.5 text-[0.8125rem] text-faint leading-relaxed">
      {author && (
        <strong className="font-medium text-muted">
          {author === "claude" ? "Claude does this. " : "You get a sample. "}
        </strong>
      )}
      {text}
    </p>
  );
}

const SENT: Record<Job["kind"], string> = {
  plan: "It gets the stops, the first day, these wishes and the notes of the trip, and nothing else from your atlas.",
  story: "It gets the name, dates, stops, stars and notes of this trip, and nothing else from your atlas.",
};

const PAID = "The account that you have given the app pays for it.";

const SAMPLE: Record<Job["kind"], string> = {
  plan: "The app puts it together from its own list of places, without AI, so it does not read your notes.",
  story: "The app strings your own words together, without AI.",
};

const HOW_TO_ASK =
  process.env.HAS_SERVER === "yes"
    ? "To have Claude do it, give the app access as its README describes."
    : "Only the app on your own computer can ask Claude.";

const PROBLEMS: Record<ProblemKind, string> = {
  "sign-in": "Claude did not let the app in. Check the key or the sign-in, as the README describes.",
  credit: "The account that pays for Claude has no credit left, or has reached its limit.",
  busy: "Claude has too much to do at the moment. Try again in a few minutes.",
  offline: "The connection to Claude failed. Check whether you are online.",
  slow: "Claude took longer than ten minutes, so the app has stopped waiting.",
  declined: "Claude did not want to answer this. Other words in the notes may help.",
  unusable: "Claude's answer was not complete, so the app has thrown it away.",
  stopped: "The app's own server does not answer. Is it still running?",
  unknown: "Something unexpected went wrong.",
};
