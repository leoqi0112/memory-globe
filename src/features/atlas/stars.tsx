import { Icon } from "./icon";

/** With colours that someone has chosen for their whole system, such as black on white, it is only paler than the others. */
const MISSING = "text-line forced-colors:text-inherit forced-colors:opacity-25";

type Props = { count: number; of: number; className?: string };

/** So many white stars, and grey ones for the rest. What they mean has to be said beside them. */
export function Stars({ count, of, className = "size-4" }: Props) {
  return (
    // The colour is set here, because such a choice changes that of a text but not that of a drawing.
    <span className="flex gap-0.5 text-paper" aria-hidden="true">
      {Array.from({ length: of }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a star is nothing but its place
        <Icon key={i} name="star" className={`${className} ${i < count ? "" : MISSING}`} />
      ))}
    </span>
  );
}
