import { type ReactNode, type RefObject, useId, useRef, useState } from "react";
import { type DateFields, type Problem, readStay, type Stay, toFields } from "@/domain/dates";
import { FIELD } from "./note-field";

type Dates = Record<Problem["at"], DateFields>;

const MONTHS = Array.from({ length: 12 }, (_, month) =>
  new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(Date.UTC(2024, month)),
);

/** The dates of a visit or a trip while someone fills them in. */
export type StayInput = {
  fields: RefObject<HTMLDivElement | null>;
  dates: Dates;
  /** What is wrong with them, once it is time to say so. */
  problem: Problem | null;
  fillIn: (dates: Dates) => void;
  tell: () => void;
  /** Whether they make sense, so that the fields can go. If not, it says why. */
  check: () => boolean;
  /** Gives up whatever makes no sense. */
  forget: () => void;
};

/** Passes on whatever is complete at once, and keeps the rest until it is. No date can be later than `latest`. */
export function useStay(stay: Stay, onStay: (stay: Stay) => void, latest?: string): StayInput {
  const fields = useRef<HTMLDivElement>(null);
  /** Dates that someone has begun to fill in and that make no sense yet. */
  const [unfinished, setUnfinished] = useState<Dates | null>(null);
  const [isTold, setTold] = useState(false);
  const dates = unfinished ?? { from: toFields(stay.start), until: toFields(stay.end) };
  const read = readStay(dates.from, dates.until, latest);
  const problem = unfinished && "problem" in read ? read : null;

  return {
    ...{ fields, dates },
    problem: isTold ? problem : null,
    fillIn(next) {
      const nextStay = readStay(next.from, next.until, latest);
      const isUnfinished = "problem" in nextStay;
      setUnfinished(isUnfinished ? next : null);
      if (isUnfinished) return;
      setTold(false);
      onStay(nextStay);
    },
    tell: () => setTold(true),
    check() {
      setTold(problem !== null);
      if (problem) fields.current?.querySelector<HTMLElement>(`[data-dates=${problem.at}] input`)?.focus();
      return problem === null;
    },
    forget() {
      setUnfinished(null);
      setTold(false);
    },
  };
}

/** `remark` is something that is odd about the dates, but not wrong. */
export function StayFields({ stay, remark }: { stay: StayInput; remark?: string | false }) {
  const { fields, dates, problem, fillIn, tell } = stay;
  const hint = useId();
  const notice = problem?.problem ?? remark;

  return (
    <div>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it only notices when the focus leaves the fields inside */}
      <div ref={fields} onBlur={({ currentTarget, relatedTarget }) => !currentTarget.contains(relatedTarget) && tell()}>
        {(["from", "until"] as const).map((at) => (
          <DateRow
            key={at}
            at={at}
            value={dates[at]}
            isWrong={problem?.at === at}
            hint={hint}
            onChange={(value) => fillIn({ ...dates, [at]: value })}
          />
        ))}
      </div>
      {/* What is wrong takes the place of the hint, so that nothing moves while someone goes on to the next field. */}
      <p
        id={hint}
        role="status"
        className={`mt-2 text-[0.8125rem] leading-5 ${notice ? "border-notice border-l-2 pl-3" : "text-faint"}`}
      >
        {notice || "The year alone is enough."}
      </p>
    </div>
  );
}

type DateRowProps = {
  at: Problem["at"];
  value: DateFields;
  isWrong: boolean;
  /** The element that says what is wrong. */
  hint: string;
  onChange: (value: DateFields) => void;
};

function DateRow({ at, value, isWrong, hint, onChange }: DateRowProps) {
  const field = (part: keyof DateFields) => ({
    value: value[part],
    "aria-invalid": isWrong,
    "aria-describedby": isWrong ? hint : undefined,
    onChange: ({ target }: { target: { value: string } }) =>
      onChange({ ...value, [part]: target.value.replace(/\D/g, "") }),
  });
  const typed = { type: "text", inputMode: "numeric", autoComplete: "off" } as const;
  return (
    <FieldRow label={at === "from" ? "From" : "Until"} data-dates={at}>
      <input
        {...typed}
        {...field("day")}
        aria-label="Day"
        placeholder="Day"
        maxLength={2}
        className={`${FIELD} h-11 w-9 tabular-nums lg:h-9`}
      />
      <div className="relative flex min-w-24 flex-1">
        <select
          {...field("month")}
          aria-label="Month"
          className={`${FIELD} h-11 flex-1 cursor-pointer pr-4 lg:h-9 ${value.month ? "" : "text-faint!"}`}
        >
          <option value="">Month</option>
          {MONTHS.map((month, index) => (
            <option key={month} value={String(index + 1).padStart(2, "0")}>
              {month}
            </option>
          ))}
        </select>
        <svg
          viewBox="0 0 10 6"
          className="pointer-events-none absolute top-1/2 right-0 h-1.5 w-2.5 -translate-y-1/2 fill-none stroke-muted"
          strokeWidth="1.25"
          aria-hidden="true"
        >
          <path d="m.75.75 4.25 4.25 4.25-4.25" />
        </svg>
      </div>
      <input
        {...typed}
        {...field("year")}
        aria-label="Year"
        placeholder="Year"
        maxLength={4}
        className={`${FIELD} h-11 w-12 tabular-nums lg:h-9`}
      />
    </FieldRow>
  );
}

type FieldRowProps = { label: string; className?: string; "data-dates"?: string; children: ReactNode };

/** Fields that belong together, with their name in front of them. */
export function FieldRow({ label, className = "", children, ...rest }: FieldRowProps) {
  return (
    <fieldset {...rest} className={`flex min-w-0 flex-wrap items-center gap-x-2 @xs:gap-x-3 ${className}`}>
      <legend className="sr-only">{label}</legend>
      <span aria-hidden="true" className="w-10 shrink-0 text-[0.8125rem] text-muted">
        {label}
      </span>
      {children}
    </fieldset>
  );
}
