import { type ReactNode, type Ref, useId } from "react";
import type { DateFields, Problem } from "@/domain/dates";
import { LONGEST_NOTE, type Visit } from "@/domain/visit";
import { useAtlas } from "./atlas-store";
import { TextButton } from "./text-button";

export type Dates = Record<Problem["at"], DateFields>;

/** Just a line below, which lights up with the focus. The letters are large enough to keep iPhones from zooming in. */
const FIELD =
  "min-w-0 appearance-none rounded-none border-line border-b bg-transparent text-base text-paper outline-none transition-colors placeholder:text-faint focus:border-paper aria-invalid:border-notice";
const MONTHS = Array.from({ length: 12 }, (_, month) =>
  new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(Date.UTC(2024, month)),
);
const RATINGS = [null, 1, 2, 3, 4, 5];

type Props = {
  ref: Ref<HTMLDivElement>;
  visit: Visit;
  dates: Dates;
  problem: Problem | null;
  onDates: (dates: Dates) => void;
  /** Called when the focus leaves the dates, which is the time to say what is wrong with them. */
  onLeaveDates: () => void;
  onChange: (visit: Visit) => void;
  onDelete: () => void;
};

export function VisitFields({ ref, visit, dates, problem, onDates, onLeaveDates, onChange, onDelete }: Props) {
  const isKept = useAtlas(({ storage, isUnsaved }) => storage === "saved" && !isUnsaved);
  const isFull = visit.note.length >= LONGEST_NOTE;
  const hint = useId();
  const name = useId();

  return (
    <div
      ref={ref}
      className="@xl:order-last col-span-2 grid @2xl:grid-cols-[19rem_minmax(0,1fr)] grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-4"
    >
      <div>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: it only notices when the focus leaves the fields inside */}
        <div onBlur={({ currentTarget, relatedTarget }) => !currentTarget.contains(relatedTarget) && onLeaveDates()}>
          {(["from", "until"] as const).map((at) => (
            <DateRow
              key={at}
              at={at}
              value={dates[at]}
              isWrong={problem?.at === at}
              hint={hint}
              onChange={(value) => onDates({ ...dates, [at]: value })}
            />
          ))}
        </div>
        {/* What is wrong takes the place of the hint, so that nothing moves while someone goes on to the next field. */}
        <p
          id={hint}
          role="status"
          className={`mt-2 text-[0.8125rem] leading-5 ${problem ? "border-notice border-l-2 pl-3" : "text-faint"}`}
        >
          {problem?.problem ?? "The year alone is enough."}
        </p>
        <Row label="Rating" className="mt-2">
          <div className="flex min-w-[min(12rem,100%)] flex-1">
            {RATINGS.map((rating) => (
              <label
                key={rating}
                className="relative grid h-11 min-w-0 flex-auto cursor-pointer place-items-center border-line border-b px-1 text-base text-muted tabular-nums transition-colors hover:text-paper has-checked:border-paper has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-paper lg:h-9"
              >
                <input
                  type="radio"
                  name={name}
                  checked={visit.rating === rating}
                  onChange={() => onChange({ ...visit, rating })}
                  className="sr-only"
                />
                {rating ?? <span className="text-[0.8125rem]">None</span>}
              </label>
            ))}
          </div>
        </Row>
      </div>
      <label className="flex flex-col">
        <span className="text-[0.8125rem] text-muted">Note</span>
        <textarea
          value={visit.note}
          onChange={({ target }) => onChange({ ...visit, note: target.value })}
          maxLength={LONGEST_NOTE}
          rows={4}
          placeholder="What do you want to remember?"
          className={`${FIELD} field-sizing-content mt-1 min-h-[4lh] w-full grow resize-none pb-2 font-serif text-lg! leading-normal lg:text-xl!`}
        />
      </label>
      <div className="col-span-full flex flex-wrap items-center justify-between gap-x-6">
        {/* The browser cuts off what does not fit, without a word. */}
        <p
          role="status"
          className={`text-[0.8125rem] leading-5 ${isFull ? "border-notice border-l-2 pl-3" : "text-faint"}`}
        >
          {isFull
            ? `A note can hold ${LONGEST_NOTE.toLocaleString("en-GB")} characters, and this one is full.`
            : isKept && "Saved as you type"}
        </p>
        <TextButton onClick={onDelete}>Delete visit</TextButton>
      </div>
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
    <Row label={at === "from" ? "From" : "Until"} data-dates={at}>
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
    </Row>
  );
}

function Row({ label, className = "", children, ...rest }: { label: string; className?: string; children: ReactNode }) {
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
