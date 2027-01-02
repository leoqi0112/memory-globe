import type { City } from "@/domain/city";
import { daysLater, formatDate, type PartialDate } from "@/domain/dates";
import { placeMapLink } from "@/domain/links";
import type { Day, Time } from "@/domain/plan";
import { Icon, type IconName } from "../atlas/icon";
import { LINK, OutsideLink } from "../atlas/outside-link";

const HOURS: Record<Time, { icon: IconName; name: string }> = {
  morning: { icon: "sunrise", name: "Morning" },
  afternoon: { icon: "sun", name: "Afternoon" },
  evening: { icon: "moon", name: "Evening" },
};

type Props = {
  city: City;
  days: Day[];
  /** How many days of the trip come before these. */
  before: number;
  /** The first day of the trip, as far as it is known. */
  start: PartialDate | null;
  /** Called when someone begins to read about one of the days, so that the globe can show where it is spent. */
  onRead: () => void;
};

/** The days at one stop. Each is a row that opens. */
export function PlanDays({ city, days, before, start, onRead }: Props) {
  return (
    <ol className="grid w-full gap-1.5" aria-label={`Days in ${city.name}`}>
      {days.map(({ title, activities }, i) => {
        const number = before + i + 1;
        const date = start && daysLater(start, number - 1);
        return (
          <li key={number}>
            <details onToggle={({ currentTarget }) => currentTarget.open && onRead()} className="group/day card">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2.5 rounded-[0.8125rem] px-3 py-2 transition-colors hover:bg-raised/65 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap gap-x-2 text-[0.8125rem] text-faint tabular-nums leading-tight">
                    <span className="text-muted">Day {number}</span>
                    {date && <span>{formatDate(date)}</span>}
                  </span>
                  <span className="wrap-anywhere mt-0.5 block text-pretty font-medium text-[0.9375rem] leading-snug">
                    {title}
                  </span>
                </span>
                <Icon name="down" className="size-4.5 text-muted transition-transform group-open/day:rotate-180" />
              </summary>
              <ul className="grid gap-3 px-3 pt-1.5 pb-3.5">
                {activities.map(({ time, text, place }, j) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a day never changes, it can only be replaced as a whole
                  <li key={j} className="flex gap-2.5">
                    <Icon name={HOURS[time].icon} className="mt-0.5 size-4.5 text-faint" />
                    <div className="min-w-0">
                      <p className="wrap-anywhere text-pretty text-[0.9375rem] leading-relaxed">
                        <span className="sr-only">{HOURS[time].name}: </span>
                        {text}
                      </p>
                      {place && (
                        <OutsideLink
                          href={placeMapLink(place, city)}
                          className={`${LINK} mt-0.5 inline-flex items-start gap-1 text-[0.8125rem] text-muted leading-snug hover:text-paper`}
                        >
                          <Icon name="pin" className="size-4" />
                          <span className="wrap-anywhere">{place}</span>
                        </OutsideLink>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        );
      })}
    </ol>
  );
}
