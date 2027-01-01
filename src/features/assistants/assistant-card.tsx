import type { ReactNode } from "react";
import type { ProblemKind } from "@/ai/assistant";
import type { Author } from "@/domain/plan";
import type { NameOf, Trip } from "@/domain/trip";
import { Gauge } from "../atlas/gauge";
import { Icon, type IconName } from "../atlas/icon";
import { ArchitectFields } from "./architect-fields";
import { type Job, type Step, useJobs } from "./jobs";

/** The two assistants. Each has the colour of the trips that it works on. */
export const ASSISTANTS: Record<Job["kind"], { name: string; icon: IconName; colour: string; about: string }> = {
  plan: {
    ...{ name: "Trip Architect", icon: "signpost", colour: "bg-planned" },
    about: "Shares out the days between your stops, and fills them with things to do.",
  },
  story: {
    ...{ name: "Trip Historian", icon: "story", colour: "bg-visited" },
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
        <div role="alert" className="border-notice border-l-4 pl-3 leading-relaxed">
          <p>{PROBLEMS[step.problem]}</p>
          {step.explanation && <p className="wrap-anywhere mt-2 text-muted text-sm">“{step.explanation}”</p>}
        </div>
      </Card>
    );

  return (
    <Card kind={kind} title={name} by={author}>
      <p className="text-pretty text-muted leading-relaxed">{canBegin ? about : NOTHING_TO_TELL}</p>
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
  const { icon, colour } = ASSISTANTS[kind];
  return (
    <section
      aria-label={ASSISTANTS[kind].name}
      data-part="assistant"
      // So that it can take over the focus from a button that has gone with the step before.
      tabIndex={-1}
      // The keys on it are lighter than the card itself.
      className="grid gap-4 rounded-2xl bg-raised p-3.5 shadow-[0_3px_0_#14151a] outline-none [--face:var(--color-line)]"
    >
      <h3 className="display flex items-center gap-2.5 text-lg leading-tight">
        <span className={`grid size-9 shrink-0 place-items-center rounded-[0.625rem] text-ink ${colour}`}>
          <Icon name={icon} className={isBusy ? "size-5.5 motion-safe:animate-bounce" : "size-5.5"} />
        </span>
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
    className={`shrink-0 rounded-full px-2 py-0.5 font-extrabold font-sans text-[0.8125rem] leading-normal ${by === "claude" ? "bg-line text-paper" : "bg-notice text-ink"}`}
  >
    {by === "claude" ? "Claude" : "Sample"}
  </span>
);

function Progress({ step: { done, of }, kind }: { step: Extract<Step, { at: "working" }>; kind: Job["kind"] }) {
  const [part, colour] = kind === "plan" ? ["Day", "bg-planned"] : ["Chapter", "bg-visited"];
  // At first it reads and thinks, and nobody can say for how long.
  const text = done === 0 ? "Claude is thinking it through" : `${part} ${done} of ${of}`;
  return (
    <div className="grid gap-2">
      <p className="tabular-nums">{text}</p>
      <Gauge value={done} most={Math.max(of, 1)} label="Progress" text={text} className={`h-2.5 ${colour}`} />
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
    <p className="min-h-10 text-pretty rounded-xl bg-ink px-3 py-2.5 text-[0.8125rem] text-muted leading-relaxed">
      {author && (
        <strong className="text-paper">{author === "claude" ? "Claude does this. " : "You get a sample. "}</strong>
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
