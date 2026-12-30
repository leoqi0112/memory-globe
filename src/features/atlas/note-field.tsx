import type { ReactNode } from "react";
import { useAtlas } from "./atlas-store";

/** Just a line below, which lights up with the focus. The letters are large enough to keep iPhones from zooming in. */
export const FIELD =
  "min-w-0 appearance-none rounded-none border-line border-b bg-transparent text-base text-paper outline-none transition-colors placeholder:text-faint focus:border-paper aria-invalid:border-notice";

type NoteFieldProps = {
  label: string;
  placeholder: string;
  value: string;
  longest: number;
  onChange: (value: string) => void;
};

/** It grows with what someone writes. */
export function NoteField({ label, placeholder, value, longest, onChange }: NoteFieldProps) {
  return (
    <label className="flex flex-col">
      <span className="text-[0.8125rem] text-muted">{label}</span>
      <textarea
        value={value}
        onChange={({ target }) => onChange(target.value)}
        maxLength={longest}
        rows={4}
        placeholder={placeholder}
        className={`${FIELD} field-sizing-content mt-1 min-h-[4lh] w-full grow resize-none pb-2 font-serif text-lg! leading-normal lg:text-xl!`}
      />
    </label>
  );
}

/** Below all fields: whether what someone has written is safe, and what else can be done with it. */
export function FieldsEnd({ note, longest, children }: { note: string; longest: number; children: ReactNode }) {
  const isKept = useAtlas(({ storage, isUnsaved }) => storage === "saved" && !isUnsaved);
  // The browser cuts off what does not fit, without a word.
  const isFull = note.length >= longest;
  return (
    <div className="col-span-full flex flex-wrap items-center justify-between gap-x-6">
      <p
        role="status"
        className={`text-[0.8125rem] leading-5 ${isFull ? "border-notice border-l-2 pl-3" : "text-faint"}`}
      >
        {isFull
          ? `A note can hold ${longest.toLocaleString("en-GB")} characters, and this one is full.`
          : isKept && "Saved as you type"}
      </p>
      {children}
    </div>
  );
}
