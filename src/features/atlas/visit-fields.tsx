import { useId } from "react";
import { LONGEST_NOTE, type Visit } from "@/domain/visit";
import { FieldsEnd, NoteField } from "./note-field";
import { FieldRow, StayFields, type StayInput } from "./stay-fields";
import { TextButton } from "./text-button";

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
    <div className="@xl:order-last col-span-2 grid @2xl:grid-cols-[19rem_minmax(0,1fr)] grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-4">
      <div>
        <StayFields stay={stay} />
        <FieldRow label="Rating" className="mt-2">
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
        {onDelete && <TextButton onClick={onDelete}>Delete visit</TextButton>}
      </FieldsEnd>
    </div>
  );
}
