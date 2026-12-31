import { useId } from "react";
import { LONGEST_NOTE, type Visit } from "@/domain/visit";
import { Button } from "./button";
import { Icon } from "./icon";
import { FieldsEnd, NoteField } from "./note-field";
import { FieldRow, StayFields, type StayInput } from "./stay-fields";

const RATINGS = [null, 1, 2, 3, 4, 5];

type Props = {
  visit: Visit;
  stay: StayInput;
  onChange: (visit: Visit) => void;
  /** Null when there is nothing to delete. */
  onDelete: (() => void) | null;
};

export function VisitFields({ visit, stay, onChange, onDelete }: Props) {
  const name = useId();
  return (
    <div className="@xl:order-last col-span-2 grid @2xl:grid-cols-[19rem_minmax(0,1fr)] grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-4">
      <div>
        <StayFields stay={stay} />
        <FieldRow label="Rating" className="mt-3">
          <div className="flex min-w-[min(12rem,100%)] flex-1 items-center">
            {RATINGS.map((rating) => (
              <label
                key={rating}
                className={`relative grid h-11 min-w-0 flex-auto cursor-pointer place-items-center rounded-lg px-0.5 transition-[color,scale] hover:scale-110 has-focus-visible:outline-3 has-focus-visible:outline-paper motion-reduce:transition-none lg:h-10 ${rating !== null && rating <= (visit.rating ?? 0) ? "text-wished" : "text-line hover:text-faint"}`}
              >
                <input
                  type="radio"
                  name={name}
                  checked={visit.rating === rating}
                  onChange={() => onChange({ ...visit, rating })}
                  className="sr-only"
                />
                {rating === null ? (
                  <span
                    className={`text-[0.8125rem] ${visit.rating === null ? "font-extrabold text-paper" : "text-muted"}`}
                  >
                    None
                  </span>
                ) : (
                  <>
                    <Icon name="star" className="size-7" />
                    <span className="sr-only">{rating}</span>
                  </>
                )}
              </label>
            ))}
          </div>
        </FieldRow>
      </div>
      <NoteField
        label="Note"
        placeholder="What do you want to remember?"
        value={visit.note}
        longest={LONGEST_NOTE}
        onChange={(note) => onChange({ ...visit, note })}
      />
      <FieldsEnd note={visit.note} longest={LONGEST_NOTE}>
        {onDelete && (
          <Button icon="bin" onClick={onDelete} className="[--depth:2px] [--face:var(--color-line)]">
            Delete visit
          </Button>
        )}
      </FieldsEnd>
    </div>
  );
}
