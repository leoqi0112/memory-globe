import { type ReactNode, useId, useState } from "react";
import type { PlanWishes } from "@/ai/architect";
import { daysLater, formatDateRange } from "@/domain/dates";
import { INTERESTS, type Interest, LONGEST_PLAN, PACES, type Pace } from "@/domain/plan";
import type { Trip } from "@/domain/trip";
import { Icon, type IconName } from "../atlas/icon";
import { FIELD, LABEL } from "../atlas/note-field";

type Props = {
  trip: Trip;
  /** What the first stop is called, which stays the first in any case. */
  firstStop: string;
  wishes: PlanWishes;
  onChange: (wishes: PlanWishes) => void;
};

/** What the plan of a trip should be like. */
export function ArchitectFields({ trip, firstStop, wishes, onChange }: Props) {
  const { days, pace, interests, mayReorder } = wishes;
  const wish = (change: Partial<PlanWishes>) => onChange({ ...wishes, ...change });
  const least = trip.stops.length;
  const last = trip.start && daysLater(trip.start, days - 1);
  const toggled = (interest: Interest) =>
    interests.includes(interest) ? interests.filter((other) => other !== interest) : [...interests, interest];

  return (
    <div className="grid gap-4">
      <Group
        title="Duration"
        remark={
          trip.start && last
            ? formatDateRange(trip.start, last)
            : `At least ${least === 1 ? "one day" : `${least} days, one for each stop`}`
        }
      >
        <Days value={days} least={least} onChange={(next) => wish({ days: next })} />
      </Group>
      <Group title="Pace" remark={PACE[pace].remark}>
        <Paces value={pace} onChange={(next) => wish({ pace: next })} />
      </Group>
      <Group
        title="Interests"
        remark={interests.length === 0 ? "None means a bit of everything" : "The plan leans towards these"}
      >
        <div className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-2">
          {INTERESTS.map((interest) => (
            <Toggle
              key={interest}
              icon={INTEREST[interest].icon}
              isOn={interests.includes(interest)}
              onClick={() => wish({ interests: toggled(interest) })}
              className="flex-col gap-1 px-1 py-2 text-[0.8125rem]"
            >
              {INTEREST[interest].name}
            </Toggle>
          ))}
        </div>
      </Group>
      {/* With two stops, there is no other order that begins with the first. */}
      {least > 2 && (
        <Toggle
          icon={mayReorder ? "check" : "repeat"}
          isOn={mayReorder}
          onClick={() => wish({ mayReorder: !mayReorder })}
          className="gap-2.5 px-3.5 py-2 text-left text-sm"
        >
          <span className="flex-1">
            The order may change
            <span className="block font-semibold text-[0.8125rem] opacity-80">{firstStop} stays the first stop</span>
          </span>
        </Toggle>
      )}
    </div>
  );
}

const PACE: Record<Pace, { name: string; remark: string }> = {
  slow: { name: "Slow", remark: "Two things a day" },
  steady: { name: "Steady", remark: "Three things a day" },
  full: { name: "Full", remark: "Four things a day" },
};

const INTEREST: Record<Interest, { name: string; icon: IconName }> = {
  food: { name: "Food", icon: "meal" },
  history: { name: "History", icon: "temple" },
  art: { name: "Art", icon: "palette" },
  buildings: { name: "Buildings", icon: "city" },
  nature: { name: "Nature", icon: "tree" },
  markets: { name: "Markets", icon: "basket" },
  nights: { name: "Nights", icon: "music" },
  stories: { name: "Stories", icon: "book" },
};

/** Some of what someone would like, with a line below it that says what that means. */
function Group({ title, remark, children }: { title: string; remark: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className={LABEL}>{title}</legend>
      <div className="mt-1.5">{children}</div>
      <p className="mt-2 min-h-5 text-[0.8125rem] text-faint leading-5">{remark}</p>
    </fieldset>
  );
}

function Days({ value, least, onChange }: { value: number; least: number; onChange: (days: number) => void }) {
  /** What someone is typing, which need not be a number that is possible yet. */
  const [typed, setTyped] = useState<string | null>(null);
  const inRange = (days: number) => Math.min(Math.max(Math.round(days), least), LONGEST_PLAN);
  const step = (by: number) => {
    setTyped(null);
    onChange(inRange(value + by));
  };
  return (
    <div className="flex items-stretch gap-2">
      <Step label="One day less" icon="minus" isOff={value <= least} onClick={() => step(-1)} />
      <label
        className={`${FIELD} display flex h-12 flex-1 items-center justify-center gap-2 text-xl focus-within:border-paper`}
      >
        <input
          type="number"
          aria-label="Days"
          min={least}
          max={LONGEST_PLAN}
          value={typed ?? value}
          onChange={({ target }) => {
            setTyped(target.value);
            if (inRange(target.valueAsNumber) === target.valueAsNumber) onChange(target.valueAsNumber);
          }}
          // Whoever has typed too many days gets as many as there can be.
          onBlur={() => {
            setTyped(null);
            if (typed && Number.isInteger(Number(typed))) onChange(inRange(Number(typed)));
          }}
          className="w-[2.5ch] appearance-none bg-transparent text-right tabular-nums outline-none [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        <span aria-hidden="true">{value === 1 ? "day" : "days"}</span>
      </label>
      <Step label="One day more" icon="plus" isOff={value >= LONGEST_PLAN} onClick={() => step(1)} />
    </div>
  );
}

type StepProps = { label: string; icon: IconName; isOff: boolean; onClick: () => void };

/** At the end of what is possible it can still be reached, or it would lose the focus there. */
const Step = ({ label, icon, isOff, onClick }: StepProps) => (
  <button
    type="button"
    aria-label={label}
    aria-disabled={isOff}
    onClick={onClick}
    className="key grid w-14 place-items-center aria-disabled:cursor-default aria-disabled:text-line aria-disabled:hover:filter-none"
  >
    <Icon name={icon} />
  </button>
);

/** Whatever is chosen has the colour of a trip that is planned. */
const CHOSEN = "[--edge:var(--color-planned-edge)] [--face:var(--color-planned)] text-ink";

function Paces({ value, onChange }: { value: Pace; onChange: (pace: Pace) => void }) {
  const group = useId();
  return (
    <div className="flex flex-wrap gap-2">
      {PACES.map((pace) => (
        <label
          key={pace}
          className={`key relative flex h-12 flex-1 items-center justify-center px-3 font-extrabold text-sm has-focus-visible:outline-3 has-focus-visible:outline-paper has-focus-visible:outline-offset-2 forced-colors:has-checked:border-[Highlight] ${pace === value ? CHOSEN : ""}`}
        >
          <input
            type="radio"
            name={group}
            checked={pace === value}
            onChange={() => onChange(pace)}
            className="sr-only"
          />
          {PACE[pace].name}
        </label>
      ))}
    </div>
  );
}

type ToggleProps = { icon: IconName; isOn: boolean; onClick: () => void; className: string; children: ReactNode };

const Toggle = ({ icon, isOn, onClick, className, children }: ToggleProps) => (
  <button
    type="button"
    aria-pressed={isOn}
    onClick={onClick}
    className={`key flex min-w-0 items-center justify-center font-extrabold leading-tight forced-colors:aria-pressed:border-[Highlight] ${isOn ? CHOSEN : ""} ${className}`}
  >
    <Icon name={icon} />
    {children}
  </button>
);
