import type { ReactNode } from "react";
import { useAtlas } from "./atlas-store";

/** The line around it lights up with the focus. On a phone the letters are large enough to keep iPhones from zooming in. */
export const FIELD =
  "min-w-0 appearance-none rounded-xl border border-line bg-ink px-2.5 text-base text-paper outline-none transition-colors placeholder:text-faint focus:border-muted aria-invalid:border-notice lg:text-[0.9375rem]";
/** The name of a field. */
export const LABEL = "font-medium text-[0.8125rem] text-muted";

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
      <span className={LABEL}>{label}</span>
      <textarea
        value={value}
        onChange={({ target }) => onChange(target.value)}
        maxLength={longest}
        rows={4}
        placeholder={placeholder}
        className={`${FIELD} field-sizing-content mt-1.5 min-h-[calc(4lh+1.25rem)] w-full grow resize-none px-3 py-2 leading-relaxed`}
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
    <div className="col-span-full flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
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
